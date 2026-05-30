from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="BOOKHUNTER_", env_file=".env", extra="ignore")

    app_name: str = "BookHunter API"
    environment: str = "development"
    database_url: str = "postgresql+psycopg://bookhunter:bookhunter@localhost:5433/bookhunter"
    secret_key: str = Field(default="change-me-in-production", min_length=16)
    refresh_secret_key: str = Field(default="change-me-too-in-production", min_length=16)
    access_token_minutes: int = 15
    refresh_token_days: int = 30
    rate_limit_enabled: bool = True
    auth_rate_limit_per_minute: int = 10
    metadata_timeout_seconds: float = 5.0
    metadata_max_bytes: int = 1_000_000


@lru_cache
def get_settings() -> Settings:
    return Settings()
