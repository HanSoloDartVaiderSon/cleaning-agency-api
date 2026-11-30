"""CRUD-операции для сущностей предметной области."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.models import Order, Tariff, User


# ---------- Пользователи ----------
def get_user_by_login(db: Session, login: str) -> User | None:
    return db.scalar(select(User).where(User.login == login))


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email))


def get_users(db: Session, page: int, page_size: int, search: str | None = None):
    stmt = select(User)
    if search:
        stmt = stmt.where(User.login.ilike(f"%{search}%") | User.name.ilike(f"%{search}%"))
    total = len(db.scalars(stmt).all())
    items = db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).all()
    return items, total


def create_user(db: Session, data, password_hash: str) -> User:
    user = User(
        login=data.login,
        email=data.email,
        name=data.name,
        phone=data.phone,
        role=data.role,
        password_hash=password_hash,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# ---------- Тарифы ----------
def get_tariffs(db: Session, only_active: bool = False):
    stmt = select(Tariff).order_by(Tariff.id)
    if only_active:
        stmt = stmt.where(Tariff.is_active == True)  # noqa: E712
    return db.scalars(stmt).all()


def get_tariff(db: Session, tariff_id: int) -> Tariff | None:
    return db.get(Tariff, tariff_id)


def create_tariff(db: Session, data) -> Tariff:
    t = Tariff(**data.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return t


def update_tariff(db: Session, tariff: Tariff, data) -> Tariff:
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(tariff, k, v)
    db.commit()
    db.refresh(tariff)
    return tariff


# ---------- Заказы ----------
def get_orders(db: Session, page: int, page_size: int, date: str | None = None, status: str | None = None):
    stmt = select(Order)
    if date:
        stmt = stmt.where(Order.due_date == date)
    if status:
        stmt = stmt.where(Order.status == status)
    total = len(db.scalars(stmt).all())
    items = db.scalars(stmt.order_by(Order.due_date).offset((page - 1) * page_size).limit(page_size)).all()
    return items, total


def get_order(db: Session, order_id: int) -> Order | None:
    return db.get(Order, order_id)


def create_order(db: Session, data) -> Order:
    o = Order(**data.model_dump())
    db.add(o)
    db.commit()
    db.refresh(o)
    return o


def update_order(db: Session, order: Order, data) -> Order:
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(order, k, v)
    db.commit()
    db.refresh(order)
    return order