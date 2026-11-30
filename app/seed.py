"""Инициализация базы данных: создание таблиц и посев демо-данных.

Запуск:  python -m app.seed
"""
from app.database import Base, SessionLocal, engine
from app.models import models  # noqa: F401
from app.crud.crud import get_user_by_login
from app.security import hash_password

DEMO_TARIFFS = [
    {"name": "Поддерживающая уборка", "description": "Ежедневная поддержка чистоты", "price_per_unit": 1500, "unit_label": "квартира", "duration_minutes": 90},
    {"name": "Генеральная уборка", "description": "Полная уборка с мытьём окон", "price_per_unit": 3500, "unit_label": "квартира", "duration_minutes": 240},
    {"name": "Уборка после ремонта", "description": "Удаление строительной пыли и грязи", "price_per_unit": 5000, "unit_label": "квартира", "duration_minutes": 360},
    {"name": "Мытьё окон", "description": "Мытьё окон и подоконников", "price_per_unit": 250, "unit_label": "окно", "duration_minutes": 30},
    {"name": "Химчистка мебели", "description": "Химчистка диванов и кресел", "price_per_unit": 1200, "unit_label": "предмет", "duration_minutes": 60},
]


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Тарифы (только если пусто)
        if db.query(models.Tariff).count() == 0:
            for t in DEMO_TARIFFS:
                db.add(models.Tariff(**t))
            db.commit()
            print(f"Добавлено тарифов: {len(DEMO_TARIFFS)}")

        # Админ по умолчанию
        if not get_user_by_login(db, "admin"):
            db.add(models.User(
                login="admin",
                email="admin@cleaning.example.com",
                name="Администратор",
                phone="+7 900 000-00-00",
                role="admin",
                password_hash=hash_password("admin123"),
            ))
            db.commit()
            print("Создан администратор: admin / admin123")
    finally:
        db.close()
    print("База данных готова.")


if __name__ == "__main__":
    seed()