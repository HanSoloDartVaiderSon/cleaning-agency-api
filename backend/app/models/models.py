from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime

from ..database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="client")  # admin | staff | client
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    orders = relationship("Order", foreign_keys="Order.client_id", back_populates="client")


class Tariff(Base):
    __tablename__ = "tariffs"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    per_m2 = Column(Float, nullable=False)
    min_price = Column(Float, nullable=False)
    description = Column(String, default="")
    icon = Column(String, default="")

    orders = relationship("Order", back_populates="tariff")


class StaffMember(Base):
    __tablename__ = "staff"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    role = Column(String, default="Клинер")
    rating = Column(Float, default=5.0)
    orders_count = Column(Integer, default=0)

    orders = relationship("Order", back_populates="staff")


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    tariff_id = Column(Integer, ForeignKey("tariffs.id"), nullable=False)
    area = Column(Float, nullable=False)
    price = Column(Float, nullable=False)
    status = Column(String, default="Ожидает")  # Ожидает | В работе | Завершён | Отменён
    date = Column(DateTime, default=datetime.utcnow)
    staff_id = Column(Integer, ForeignKey("staff.id"), nullable=True)

    client = relationship("User", back_populates="orders")
    tariff = relationship("Tariff", back_populates="orders")
    staff = relationship("StaffMember", back_populates="orders")