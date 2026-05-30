from datetime import date, timedelta
from typing import Literal

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.books.models import Book, BookStatus

router = APIRouter(tags=["stats"])


class StatsSummary(BaseModel):
    total_books_read: int
    weekly_books_read: int
    monthly_books_read: int
    yearly_books_read: int
    reading_streak_days: int


class TimelineBucket(BaseModel):
    bucket: str
    count: int


class LeaderboardEntry(BaseModel):
    user_id: str
    user_label: str
    total_books_read: int
    rank: int


def _completed_dates(db: Session, user_id: str) -> list[date]:
    values = db.scalars(select(Book.completed_at).where(Book.user_id == user_id, Book.status == BookStatus.completed, Book.completed_at.is_not(None))).all()
    return sorted(value.date() for value in values if value)


def _unique_dates(values: list[date]) -> list[date]:
    return sorted(set(values))


def _streak(dates: list[date], today: date | None = None) -> int:
    if not dates:
        return 0
    today = today or date.today()
    date_set = set(dates)
    current = today if today in date_set else max(dates)
    count = 0
    while current in date_set:
        count += 1
        current -= timedelta(days=1)
    return count


@router.get("/stats/summary", response_model=StatsSummary)
def summary(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> StatsSummary:
    today = date.today()
    dates = _completed_dates(db, current_user.id)
    streak_dates = _unique_dates(dates)
    return StatsSummary(
        total_books_read=len(dates),
        weekly_books_read=sum(1 for value in dates if value >= today - timedelta(days=7)),
        monthly_books_read=sum(1 for value in dates if value.year == today.year and value.month == today.month),
        yearly_books_read=sum(1 for value in dates if value.year == today.year),
        reading_streak_days=_streak(streak_dates, today),
    )


@router.get("/stats/timeline", response_model=list[TimelineBucket])
def timeline(bucket: Literal["week", "month", "year"] = Query(default="month"), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[TimelineBucket]:
    dates = _completed_dates(db, current_user.id)
    counts: dict[str, int] = {}
    for value in dates:
        if bucket == "year":
            key = f"{value.year}"
        elif bucket == "week":
            iso = value.isocalendar()
            key = f"{iso.year}-W{iso.week:02d}"
        else:
            key = f"{value.year}-{value.month:02d}"
        counts[key] = counts.get(key, 0) + 1
    return [TimelineBucket(bucket=key, count=count) for key, count in sorted(counts.items())]


def _leaderboard(db: Session) -> list[LeaderboardEntry]:
    rows = db.execute(
        select(User.id, User.email, func.count(Book.id).label("total"))
        .join(Book, (Book.user_id == User.id) & (Book.status == BookStatus.completed), isouter=True)
        .group_by(User.id, User.email)
        .order_by(func.count(Book.id).desc(), User.created_at.asc())
    ).all()
    return [
        LeaderboardEntry(
            user_id=row.id,
            user_label=f"Reader {index + 1}",
            total_books_read=row.total,
            rank=index + 1,
        )
        for index, row in enumerate(rows)
    ]


@router.get("/leaderboard", response_model=list[LeaderboardEntry])
def leaderboard(limit: int = Query(default=50, ge=1, le=100), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[LeaderboardEntry]:
    return _leaderboard(db)[:limit]


@router.get("/leaderboard/me", response_model=LeaderboardEntry)
def my_rank(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> LeaderboardEntry:
    for entry in _leaderboard(db):
        if entry.user_id == current_user.id:
            return entry
    return LeaderboardEntry(user_id=current_user.id, user_label="Reader 1", total_books_read=0, rank=1)
