from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import utc_now
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.books.metadata import (
    MetadataFetchError,
    canonicalize_book_url,
    enrich_from_open_library,
    extract_book_metadata,
    fetch_error_message,
    fetch_metadata_html,
    title_from_url_slug,
)
from app.modules.books.models import Book, BookStatus, SyncMutation
from app.modules.books.schemas import (
    BookCreate,
    BookMetadataPreview,
    BookRead,
    BookUpdate,
    CompleteBookRequest,
    LinkCreateRequest,
    PaginatedBooks,
    SyncBooksRequest,
    SyncBooksResponse,
)

router = APIRouter(prefix="/books", tags=["books"])

SORT_COLUMNS = {
    "title": Book.title,
    "author": Book.author,
    "planned_date": Book.planned_date,
    "completed_at": Book.completed_at,
    "created_at": Book.created_at,
}


def _owned_book(db: Session, user_id: str, book_id: str) -> Book:
    book = db.scalar(select(Book).where(Book.id == book_id, Book.user_id == user_id))
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    return book


@router.get("", response_model=PaginatedBooks)
def list_books(
    status_filter: BookStatus | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort: Literal["title", "author", "planned_date", "completed_at", "created_at"] = "created_at",
    order: Literal["asc", "desc"] = "desc",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaginatedBooks:
    filters = [Book.user_id == current_user.id]
    if status_filter:
        filters.append(Book.status == status_filter)
    total = db.scalar(select(func.count()).select_from(Book).where(*filters)) or 0
    sort_column = SORT_COLUMNS[sort]
    direction = asc if order == "asc" else desc
    items = db.scalars(
        select(Book)
        .where(*filters)
        .order_by(direction(sort_column), desc(Book.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return PaginatedBooks(items=list(items), total=total, page=page, page_size=page_size)


@router.post("", response_model=BookRead, status_code=status.HTTP_201_CREATED)
def create_book(payload: BookCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Book:
    book = Book(user_id=current_user.id, **payload.model_dump())
    db.add(book)
    db.commit()
    db.refresh(book)
    return book


def _parse_link_metadata(url: str) -> BookMetadataPreview:
    settings = get_settings()
    canonical_url = canonicalize_book_url(url)
    try:
        html = fetch_metadata_html(
            canonical_url,
            timeout_seconds=settings.metadata_timeout_seconds,
            max_bytes=settings.metadata_max_bytes,
        )
    except MetadataFetchError as exc:
        slug_title = title_from_url_slug(canonical_url)
        if slug_title:
            enriched = enrich_from_open_library(slug_title)
            warning = fetch_error_message(exc)
            if enriched and (enriched.image_url or enriched.author):
                warning = f"{warning} Cover and author were matched from Open Library — please verify."
            return BookMetadataPreview(
                title=(enriched.title if enriched and enriched.title else slug_title),
                author=enriched.author if enriched else None,
                image_url=enriched.image_url if enriched else None,
                source_link=canonical_url,
                partial=True,
                warning=warning,
            )
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=fetch_error_message(exc)) from exc
    metadata = extract_book_metadata(html, canonical_url)
    return BookMetadataPreview(
        title=metadata.title,
        author=metadata.author,
        image_url=metadata.image_url,
        description=metadata.description,
        source_link=canonical_url,
    )


@router.post("/parse-link", response_model=BookMetadataPreview)
def parse_book_link(payload: LinkCreateRequest, current_user: User = Depends(get_current_user)) -> BookMetadataPreview:
    return _parse_link_metadata(str(payload.url))


@router.post("/from-link", response_model=BookRead, status_code=status.HTTP_201_CREATED)
def create_book_from_link(payload: LinkCreateRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Book:
    preview = _parse_link_metadata(str(payload.url))
    if preview.partial and not preview.author:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=preview.warning or "Could not fetch enough metadata from this link",
        )
    book = Book(
        user_id=current_user.id,
        title=preview.title or preview.source_link,
        author=preview.author or "Unknown author",
        image_url=preview.image_url,
        description=preview.description,
        source_link=preview.source_link,
    )
    db.add(book)
    db.commit()
    db.refresh(book)
    return book


@router.patch("/{book_id}", response_model=BookRead)
def update_book(book_id: str, payload: BookUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Book:
    book = _owned_book(db, current_user.id, book_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(book, field, value)
    if book.status == BookStatus.completed and book.completed_at is None:
        book.completed_at = utc_now()
    db.add(book)
    db.commit()
    db.refresh(book)
    return book


@router.post("/{book_id}/complete", response_model=BookRead)
def complete_book(book_id: str, payload: CompleteBookRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Book:
    book = _owned_book(db, current_user.id, book_id)
    book.status = BookStatus.completed
    book.completed_at = payload.completed_at or utc_now()
    db.add(book)
    db.commit()
    db.refresh(book)
    return book


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_book(book_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    book = _owned_book(db, current_user.id, book_id)
    db.delete(book)
    db.commit()


def apply_sync_books(payload: SyncBooksRequest, current_user: User, db: Session) -> SyncBooksResponse:
    applied = 0
    skipped = 0
    touched: list[Book] = []
    synced_mutation_ids: list[str] = []
    id_mappings: list[dict[str, str]] = []
    local_to_server: dict[str, str] = {}
    for mutation in payload.mutations:
        existing = db.scalar(select(SyncMutation).where(SyncMutation.user_id == current_user.id, SyncMutation.client_mutation_id == mutation.client_mutation_id))
        if existing:
            skipped += 1
            synced_mutation_ids.append(mutation.client_mutation_id)
            if existing.resource_local_id and existing.resource_server_id:
                local_to_server[existing.resource_local_id] = existing.resource_server_id
                id_mappings.append(
                    {
                        "local_id": existing.resource_local_id,
                        "server_id": existing.resource_server_id,
                    }
                )
            continue
        resource_local_id = None
        resource_server_id = None
        if mutation.operation == "create" and mutation.book:
            book = Book(user_id=current_user.id, **mutation.book.model_dump())
            db.add(book)
            db.flush()
            touched.append(book)
            if mutation.book_id:
                local_to_server[mutation.book_id] = book.id
                resource_local_id = mutation.book_id
                resource_server_id = book.id
                id_mappings.append({"local_id": mutation.book_id, "server_id": book.id})
        elif mutation.operation == "complete" and mutation.book_id:
            book = _owned_book(db, current_user.id, local_to_server.get(mutation.book_id, mutation.book_id))
            book.status = BookStatus.completed
            book.completed_at = mutation.completed_at or utc_now()
            touched.append(book)
        elif mutation.operation == "delete" and mutation.book_id:
            book = _owned_book(db, current_user.id, local_to_server.get(mutation.book_id, mutation.book_id))
            db.delete(book)
        else:
            skipped += 1
            continue
        db.add(
            SyncMutation(
                user_id=current_user.id,
                client_mutation_id=mutation.client_mutation_id,
                resource_local_id=resource_local_id,
                resource_server_id=resource_server_id,
            )
        )
        applied += 1
        synced_mutation_ids.append(mutation.client_mutation_id)
    db.commit()
    for book in touched:
        db.refresh(book)
    return SyncBooksResponse(
        applied=applied,
        skipped=skipped,
        books=touched,
        synced_mutation_ids=synced_mutation_ids,
        id_mappings=id_mappings,
    )
