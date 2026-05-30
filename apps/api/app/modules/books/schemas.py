from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl

from app.modules.books.models import BookStatus


class BookBase(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    author: str = Field(min_length=1, max_length=300)
    image_url: str | None = Field(default=None, max_length=2048)
    description: str | None = None
    source_link: str | None = Field(default=None, max_length=2048)
    planned_date: date | None = None


class BookCreate(BookBase):
    pass


class BookUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    author: str | None = Field(default=None, min_length=1, max_length=300)
    image_url: str | None = Field(default=None, max_length=2048)
    description: str | None = None
    source_link: str | None = Field(default=None, max_length=2048)
    planned_date: date | None = None
    completed_at: datetime | None = None
    status: BookStatus | None = None


class CompleteBookRequest(BaseModel):
    completed_at: datetime | None = None


class BookRead(BookBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    status: BookStatus
    created_at: datetime
    updated_at: datetime
    completed_at: datetime | None = None


class PaginatedBooks(BaseModel):
    items: list[BookRead]
    total: int
    page: int
    page_size: int


class LinkCreateRequest(BaseModel):
    url: HttpUrl


class BookMetadataPreview(BaseModel):
    title: str | None = None
    author: str | None = None
    image_url: str | None = None
    description: str | None = None
    source_link: str
    partial: bool = False
    warning: str | None = None


class SyncBookMutation(BaseModel):
    client_mutation_id: str = Field(min_length=1, max_length=128)
    operation: Literal["create", "complete", "delete"]
    book: BookCreate | None = None
    book_id: str | None = None
    completed_at: datetime | None = None


class SyncBooksRequest(BaseModel):
    mutations: list[SyncBookMutation]


class SyncIdMapping(BaseModel):
    local_id: str
    server_id: str


class SyncBooksResponse(BaseModel):
    applied: int
    skipped: int
    books: list[BookRead]
    synced_mutation_ids: list[str]
    id_mappings: list[SyncIdMapping]
