from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.books.router import apply_sync_books
from app.modules.books.schemas import SyncBooksRequest, SyncBooksResponse

router = APIRouter(prefix="/sync", tags=["sync"])


@router.post("/books", response_model=SyncBooksResponse)
def sync_books(payload: SyncBooksRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> SyncBooksResponse:
    return apply_sync_books(payload, current_user, db)
