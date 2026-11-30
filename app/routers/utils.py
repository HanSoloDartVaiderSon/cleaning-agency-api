"""Роутер утилит: health-check и прочие сервисные маршруты."""
from fastapi import APIRouter
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.schemas.schemas import HealthOut
from fastapi import Depends

router = APIRouter(tags=["utils"])


@router.get("/health", response_model=HealthOut)
def health(db: Session = Depends(get_db)):
    """Проверка работоспособности сервиса и доступности БД."""
    db.execute(text("SELECT 1"))
    return HealthOut(status="ok", app=settings.APP_NAME)