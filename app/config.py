"""Конфигурация приложения.

Переменные окружения читаются через pydantic-settings. Валидация ключей
выполняется при старте приложения (аналог Zod-валидации из эталона AlexWebBackend).
"""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Приложение
    APP_NAME: str = "Клининговое агентство API"
    APP_ENV: str = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"
    # Порт подставлен через APPLICATION_PORT в .env
    APPLICATION_PORT: int = 8000
    APPLICATION_URL: str = "http://localhost:8000"
    ALLOWED_ORIGIN: str = "*"

    # База данных (SQLite по умолчанию — работает без Docker)
    DATABASE_URL: str = "sqlite:///./cleaning_agency.db"

    # Безопасность
    SECRET_KEY: str = "dev-secret-change-me-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120        # 2 часа
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Пагинация
    DEFAULT_PAGE: int = 1
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()