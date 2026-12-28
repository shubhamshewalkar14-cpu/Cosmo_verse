from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "CosmoVerse API"
    public_deployment: bool = False
    app_version: str = "1.0.0"
    nasa_api_key: str = "DEMO_KEY"
    gemini_api_key: str = ""
    database_url: str = "sqlite:///./cosmoverse.db"
    secret_key: str = "dev-only-change-in-production"
    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:4173,http://127.0.0.1:4173"
    )
    api_cache_ttl_seconds: int = 900
    rate_limit_per_minute: int = 60
    log_level: str = "INFO"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
