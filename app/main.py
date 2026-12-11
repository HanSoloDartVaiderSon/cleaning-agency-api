"""Точка входа приложения FastAPI.

Инициализирует БД (создаёт таблицы), настраивает Swagger/OpenAPI и
подключает роутеры. Порт и URL берутся из конфигурации (.env).
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.config import settings
from app.database import Base, engine
from app.models import models  # noqa: F401 — регистрация моделей
from app.routers import auth, orders, tariffs, users, utils


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Автосоздание таблиц при старте (для разработки на SQLite).
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description=(
        "REST API для мобильного приложения клинингового агентства: "
        "тарифы, заказы, клиенты, исполнители и статусы. Проект МДК.05.02."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.ALLOWED_ORIGIN] if settings.ALLOWED_ORIGIN != "*" else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(utils.router, prefix=settings.API_V1_PREFIX)
app.include_router(auth.router, prefix=f"{settings.API_V1_PREFIX}/auth")
app.include_router(tariffs.router, prefix=settings.API_V1_PREFIX)
app.include_router(orders.router, prefix=settings.API_V1_PREFIX)
app.include_router(users.router, prefix=settings.API_V1_PREFIX)

# Мобильный клиент (демо-страница) — доступен на /client
_CLIENT_DIR = Path(__file__).resolve().parent.parent / "client"
if _CLIENT_DIR.exists():
    app.mount("/client", StaticFiles(directory=str(_CLIENT_DIR), html=True), name="client")

@app.get("/client/", include_in_schema=False)
def client_index():
    from fastapi.responses import FileResponse
    return FileResponse(str(_CLIENT_DIR / "index.html"))


@app.get("/", include_in_schema=False)
def root():
    from fastapi.responses import RedirectResponse
    # При открытии сервера сразу показываем мобильное приложение (удобно для демонстрации)
    return RedirectResponse(url="/client/")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=settings.APPLICATION_PORT,
        reload=settings.APP_ENV == "development",
    )