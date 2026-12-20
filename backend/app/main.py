from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models
from .config import settings
from .database import Base, SessionLocal, engine
from .routers import auth, orders, staff, tariffs, users
from .seed import seed_db

Base.metadata.create_all(bind=engine)

# Наполнение демо-данными при старте
db = SessionLocal()
try:
    seed_db(db)
finally:
    db.close()

app = FastAPI(
    title="Клининг Сервис API",
    description="Мобильное приложение клинингового агентства: тарифы, заказы, сотрудники, отчёты.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS.split(",") if settings.CORS_ORIGINS != "*" else ["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(tariffs.router)
app.include_router(orders.router)
app.include_router(staff.router)
app.include_router(users.router)


@app.get("/", tags=["root"])
def root():
    return {"message": "Клининг Сервис API работает", "docs": "/docs"}