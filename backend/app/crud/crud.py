from sqlalchemy.orm import Session

from .. import models
from ..security import hash_password


def get_user_by_username(db: Session, username: str):
    return db.query(models.User).filter(models.User.username == username).first()


def create_user(db: Session, username: str, password: str, full_name: str, role: str = "client"):
    user = models.User(
        username=username,
        full_name=full_name,
        hashed_password=hash_password(password),
        role=role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def list_tariffs(db: Session):
    return db.query(models.Tariff).all()


def list_staff(db: Session):
    return db.query(models.StaffMember).all()


def create_order(db: Session, tariff_id: int, area: float, client_id: int | None = None):
    tariff = db.query(models.Tariff).filter(models.Tariff.id == tariff_id).first()
    if not tariff:
        return None
    price = max(area * tariff.per_m2, tariff.min_price)
    staff = db.query(models.StaffMember).order_by(models.StaffMember.orders_count).first()
    order = models.Order(
        client_id=client_id,
        tariff_id=tariff_id,
        area=area,
        price=price,
        status="Ожидает",
        staff_id=staff.id if staff else None,
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    return order


def list_orders(db: Session, client_id: int | None = None):
    q = db.query(models.Order)
    if client_id is not None:
        q = q.filter(models.Order.client_id == client_id)
    return q.all()


def update_order_status(db: Session, order_id: int, status: str):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        return None
    order.status = status
    db.commit()
    db.refresh(order)
    return order