import os
from functools import lru_cache
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables / .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    APP_NAME: str = "SpareLink API"
    APP_ENV: str = "development"
    PORT: int = 8080

    # Supabase PostgreSQL connection strings (never hardcode real credentials)
    DATABASE_URL: str
    DIRECT_DATABASE_URL: str | None = None
    DB_USE_NULL_POOL: bool = True

    # FastAPI JWT Authentication
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # CORS
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,https://sparelink-frontend-rosy.vercel.app"

    # Local image upload directory (replaceable with external storage later)
    UPLOAD_DIR: str = "uploads"
    PUBLIC_BASE_URL: str = "http://localhost:8080"

    # Supabase Storage (required on Vercel/serverless; optional for local dev & Render)
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_STORAGE_BUCKET: str = "part-images"

    @staticmethod
    def _normalize_pg_url(url: str) -> str:
        """Ensure SQLAlchemy uses the psycopg2 driver for postgres:// or postgresql:// URIs."""
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg2://", 1)
        if url.startswith("postgresql://"):
            return url.replace("postgresql://", "postgresql+psycopg2://", 1)
        return url

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def validate_database_url(cls, value: str) -> str:
        if not value or not str(value).strip():
            raise ValueError("DATABASE_URL must be set in the environment.")
        return cls._normalize_pg_url(str(value).strip())

    @field_validator("DIRECT_DATABASE_URL", mode="before")
    @classmethod
    def validate_direct_database_url(cls, value: str | None) -> str | None:
        if value is None or not str(value).strip():
            return None
        return cls._normalize_pg_url(str(value).strip())

    @property
    def alembic_database_url(self) -> str:
        """Prefer DIRECT_DATABASE_URL (session mode) for Alembic DDL migrations."""
        return self.DIRECT_DATABASE_URL or self.DATABASE_URL

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def is_serverless_env(self) -> bool:
        """Return True when running on Vercel or in a serverless APP_ENV."""
        if os.getenv("VERCEL"):
            return True
        return self.APP_ENV.strip().lower() in {"vercel", "serverless", "vercel-production"}

    @property
    def has_supabase_storage(self) -> bool:
        return bool(self.SUPABASE_URL.strip() and self.SUPABASE_SERVICE_ROLE_KEY.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
