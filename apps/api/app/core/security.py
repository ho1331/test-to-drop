import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Literal

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import HTTPException, status

from app.core.config import get_settings

_password_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return _password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _password_hasher.verify(password_hash, password)
    except VerifyMismatchError:
        return False


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def create_token(user_id: str, token_type: Literal["access", "refresh"], expires_delta: timedelta) -> str:
    settings = get_settings()
    key = settings.secret_key if token_type == "access" else settings.refresh_secret_key
    payload = {
        "sub": user_id,
        "type": token_type,
        "jti": secrets.token_urlsafe(16),
        "exp": utc_now() + expires_delta,
        "iat": utc_now(),
    }
    return jwt.encode(payload, key, algorithm="HS256")


def decode_token(token: str, token_type: Literal["access", "refresh"]) -> dict:
    settings = get_settings()
    key = settings.secret_key if token_type == "access" else settings.refresh_secret_key
    try:
        payload = jwt.decode(token, key, algorithms=["HS256"])
    except jwt.PyJWTError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token") from exc
    if payload.get("type") != token_type or not payload.get("sub"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    return payload


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
