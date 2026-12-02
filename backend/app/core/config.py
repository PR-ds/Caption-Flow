import os
from functools import lru_cache
from pathlib import Path
from typing import List

from dotenv import load_dotenv

load_dotenv()


_IS_VERCEL = bool(os.getenv("VERCEL"))
_DEFAULT_DB_URL = "sqlite:////tmp/projectflow.db" if _IS_VERCEL else "sqlite:///./projectflow.db"
_DEFAULT_UPLOAD_DIR = "/tmp/projectflow_uploads" if _IS_VERCEL else "./uploads"
_DEFAULT_CORS = (
    "https://captionflow-lime.vercel.app,"
    "https://captionflow-pr-ds.vercel.app,"
    "https://captionflow-git-main-pr-ds.vercel.app,"
    "http://localhost:3000,http://127.0.0.1:3000"
)


def _normalize_db_url(url: str) -> str:
    if url.startswith("postgres://"):
        return "postgresql://" + url[len("postgres://"):]
    return url


class Settings:
    """Application settings loaded from environment variables."""

    APP_NAME: str = os.getenv("APP_NAME", "Project Flow API")
    API_V1_PREFIX: str = "/api/v1"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")

    DATABASE_URL: str = _normalize_db_url(os.getenv("DATABASE_URL", _DEFAULT_DB_URL))
    APP_SECRET_KEY: str = os.getenv("APP_SECRET_KEY", "projectflow-dev-secret-key-change-me")

    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_ANON_KEY: str = os.getenv("SUPABASE_ANON_KEY", "")
    SUPABASE_JWT_SECRET: str = os.getenv("SUPABASE_JWT_SECRET", "")

    CORS_ORIGINS: List[str] = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", _DEFAULT_CORS).split(",")
        if origin.strip()
    ]

    UPLOAD_DIR: Path = Path(os.getenv("UPLOAD_DIR", _DEFAULT_UPLOAD_DIR)).resolve()
    MAX_UPLOAD_MB: int = int(os.getenv("MAX_UPLOAD_MB", "50"))

    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    SEED_ON_STARTUP: bool = os.getenv("SEED_ON_STARTUP", "true").lower() == "true"


@lru_cache()
def get_settings() -> Settings:
    settings = Settings()
    settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    return settings
