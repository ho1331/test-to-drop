from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import auth_rate_limit
from app.core.security import create_token, hash_password, hash_token, utc_now, verify_password, decode_token
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.models import RefreshToken, User
from app.modules.auth.schemas import AuthCredentials, LogoutRequest, RefreshRequest, TokenPair, UserRead

router = APIRouter()


def _is_expired(expires_at) -> bool:
    now = utc_now()
    if expires_at.tzinfo is None:
        now = now.replace(tzinfo=None)
    return expires_at < now


def _issue_tokens(db: Session, user: User, request: Request | None = None) -> TokenPair:
    settings = get_settings()
    access = create_token(user.id, "access", timedelta(minutes=settings.access_token_minutes))
    refresh = create_token(user.id, "refresh", timedelta(days=settings.refresh_token_days))
    record = RefreshToken(
        user_id=user.id,
        token_hash=hash_token(refresh),
        expires_at=utc_now() + timedelta(days=settings.refresh_token_days),
        user_agent=request.headers.get("user-agent") if request else None,
        ip_address=request.client.host if request and request.client else None,
    )
    db.add(record)
    db.commit()
    return TokenPair(access_token=access, refresh_token=refresh)


@router.post("/auth/register", response_model=TokenPair, status_code=status.HTTP_201_CREATED, dependencies=[Depends(auth_rate_limit)])
def register(payload: AuthCredentials, request: Request, db: Session = Depends(get_db)) -> TokenPair:
    existing = db.scalar(select(User).where(User.email == payload.email))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")
    user = User(email=payload.email, password_hash=hash_password(payload.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return _issue_tokens(db, user, request)


@router.post("/auth/login", response_model=TokenPair, dependencies=[Depends(auth_rate_limit)])
def login(payload: AuthCredentials, request: Request, db: Session = Depends(get_db)) -> TokenPair:
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return _issue_tokens(db, user, request)


@router.post("/auth/refresh", response_model=TokenPair, dependencies=[Depends(auth_rate_limit)])
def refresh(payload: RefreshRequest, request: Request, db: Session = Depends(get_db)) -> TokenPair:
    token_payload = decode_token(payload.refresh_token, "refresh")
    token_hash = hash_token(payload.refresh_token)
    record = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    if record is None or record.revoked_at is not None or _is_expired(record.expires_at):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
    user = db.get(User, token_payload["sub"])
    if user is None or user.id != record.user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
    record.revoked_at = utc_now()
    record.last_used_at = utc_now()
    db.add(record)
    db.commit()
    return _issue_tokens(db, user, request)


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(payload: LogoutRequest, db: Session = Depends(get_db)) -> Response:
    record = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(payload.refresh_token)))
    if record and record.revoked_at is None:
        record.revoked_at = utc_now()
        db.add(record)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/users/me", response_model=UserRead)
def me(current_user: User = Depends(get_current_user)) -> User:
    return current_user
