from datetime import datetime

from pydantic import BaseModel, ConfigDict


# --- Auth ---
class RegisterRequest(BaseModel):
    username: str
    password: str
    full_name: str = "Пользователь"
    role: str = "client"


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str
    full_name: str
    role: str


# --- Tariffs ---
class TariffBase(BaseModel):
    name: str
    per_m2: float
    min_price: float
    description: str = ""
    icon: str = ""


class TariffCreate(TariffBase):
    pass


class TariffResponse(TariffBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


# --- Staff ---
class StaffBase(BaseModel):
    name: str
    role: str = "Клинер"
    rating: float = 5.0
    orders_count: int = 0


class StaffResponse(StaffBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


# --- Orders ---
class OrderCreate(BaseModel):
    tariff_id: int
    area: float


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    tariff: TariffResponse | None = None
    area: float
    price: float
    status: str
    date: datetime


class OrderStatusUpdate(BaseModel):
    status: str


# --- Users ---
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    full_name: str
    role: str
    is_active: bool