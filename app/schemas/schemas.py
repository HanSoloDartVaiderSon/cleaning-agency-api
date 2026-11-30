"""Pydantic-схемы (DTO) для запросов и ответов API."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# ---------- Аутентификация ----------
class UserCreate(BaseModel):
    login: str = Field(min_length=3, max_length=50)
    email: EmailStr
    name: str = Field(min_length=1, max_length=100)
    phone: str = Field(min_length=5, max_length=40)
    password: str = Field(min_length=8, max_length=200)
    role: Literal["operator", "cleaner", "admin"] = "operator"


class UserLogin(BaseModel):
    login: str
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    login: str
    email: EmailStr
    name: str
    phone: str
    role: str
    is_active: bool
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class RefreshResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- Изменение профиля ----------
class UserUpdate(BaseModel):
    name: str | None = None
    phone: str | None = None
    email: EmailStr | None = None


class PasswordChange(BaseModel):
    old_password: str
    new_password: str = Field(min_length=8, max_length=200)


# ---------- Тарифы ----------
class TariffBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str = ""
    price_per_unit: float = Field(gt=0)
    unit_label: str = "комната"
    duration_minutes: int = Field(default=60, gt=0)


class TariffCreate(TariffBase):
    pass


class TariffUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    price_per_unit: float | None = Field(default=None, gt=0)
    unit_label: str | None = None
    duration_minutes: int | None = Field(default=None, gt=0)
    is_active: bool | None = None


class TariffOut(TariffBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    created_at: datetime


# ---------- Заказы ----------
OrderStatus = Literal["new", "in_progress", "done", "cancelled"]


class OrderCreate(BaseModel):
    client_name: str = Field(min_length=1, max_length=255)
    client_phone: str = Field(min_length=5, max_length=40)
    address: str = Field(min_length=1, max_length=500)
    tariff_id: int
    assignee_id: int | None = None
    due_date: str = Field(description="Дата в формате YYYY-MM-DD")
    comment: str = ""


class OrderUpdate(BaseModel):
    client_name: str | None = None
    client_phone: str | None = None
    address: str | None = None
    tariff_id: int | None = None
    assignee_id: int | None = None
    due_date: str | None = None
    comment: str | None = None


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    client_name: str
    client_phone: str
    address: str
    tariff_id: int
    tariff_name: str | None = None
    assignee_id: int | None = None
    assignee_name: str | None = None
    due_date: str
    status: str
    comment: str
    created_at: datetime


class PaginatedOrders(BaseModel):
    items: list[OrderOut]
    total: int
    page: int
    page_size: int


# ---------- Утилиты ----------
class HealthOut(BaseModel):
    status: str
    app: str
    version: str = "1.0.0"