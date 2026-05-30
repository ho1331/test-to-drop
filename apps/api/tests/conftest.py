import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("BOOKHUNTER_DATABASE_URL", "sqlite+pysqlite:///:memory:")
os.environ.setdefault("BOOKHUNTER_SECRET_KEY", "test-secret-key-with-enough-length")
os.environ.setdefault("BOOKHUNTER_REFRESH_SECRET_KEY", "test-refresh-secret-key-with-enough-length")
os.environ.setdefault("BOOKHUNTER_RATE_LIMIT_ENABLED", "false")

from app.core.database import Base, engine  # noqa: E402
from app.main import create_app  # noqa: E402


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with TestClient(create_app()) as test_client:
        yield test_client
