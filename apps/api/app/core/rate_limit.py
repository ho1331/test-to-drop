import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status

from app.core.config import get_settings

_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


def auth_rate_limit(request: Request) -> None:
    settings = get_settings()
    if not settings.rate_limit_enabled:
        return
    key = f"{request.client.host if request.client else 'unknown'}:{request.url.path}"
    now = time.monotonic()
    window = _BUCKETS[key]
    while window and now - window[0] > 60:
        window.popleft()
    if len(window) >= settings.auth_rate_limit_per_minute:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many requests")
    window.append(now)
