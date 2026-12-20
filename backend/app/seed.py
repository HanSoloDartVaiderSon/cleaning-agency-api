from sqlalchemy.orm import Session

from . import models
from .config import settings
from .crud import create_user

TARIFFS = [
    {"name": "Стандарт", "per_m2": 90, "min_price": 1500,
     "description": "Влажная уборка, пыль, полы, санузел", "icon": "🧹"},
    {"name": "Генеральная", "per_m2": 150, "min_price": 3000,
     "description": "Глубокая очистка всех поверхностей, техника, стёкла", "icon": "✨"},
    {"name": "После ремонта", "per_m2": 220, "min_price": 5000,
     "description": "Удаление строительной пыли, пятен, финишная полировка", "icon": "🛠️"},
    {"name": "Мойка окон", "per_m2": 120, "min_price": 800,
     "description": "Окна, подоконники, рамы с обеих сторон", "icon": "🪟"},
    {"name": "Поддерживающая", "per_m2": 60, "min_price": 1000,
     "description": "Еженедельная уборка офиса или квартиры", "icon": "🗓️"},
]

STAFF = [
    {"name": "Мария Петрова", "role": "Старший клинер", "rating": 4.9, "orders_count": 214},
    {"name": "Алексей Кузнецов", "role": "Клинер", "rating": 4.7, "orders_count": 168},
    {"name": "Дарья Смирнова", "role": "Клинер", "rating": 5.0, "orders_count": 251},
    {"name": "Сергей Орлов", "role": "Клинер (окна)", "rating": 4.8, "orders_count": 132},
]


def seed_db(db: Session):
    # Администратор
    if not db.query(models.User).filter(models.User.username == settings.ADMIN_USERNAME).first():
        create_user(db, settings.ADMIN_USERNAME, settings.ADMIN_PASSWORD, settings.ADMIN_NAME, "admin")

    # Тарифы
    if db.query(models.Tariff).count() == 0:
        for t in TARIFFS:
            db.add(models.Tariff(**t))
        db.commit()

    # Сотрудники
    if db.query(models.StaffMember).count() == 0:
        for s in STAFF:
            db.add(models.StaffMember(**s))
        db.commit()