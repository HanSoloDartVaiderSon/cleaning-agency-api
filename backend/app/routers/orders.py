from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..database import get_db
from ..dependencies import get_current_admin, get_current_user
from ..models import User

router = APIRouter(prefix="/orders", tags=["orders"])


@router.get("/", response_model=list[schemas.OrderResponse])
def list_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # админ видит все; клиент — только свои
    client_id = None if user.role == "admin" else user.id
    return crud.list_orders(db, client_id=client_id)


@router.post("/", response_model=schemas.OrderResponse, status_code=201)
def create_order(
    body: schemas.OrderCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = crud.create_order(db, body.tariff_id, body.area, client_id=user.id)
    if not order:
        raise HTTPException(status_code=404, detail="Тариф не найден")
    return order


@router.patch("/{order_id}/status", response_model=schemas.OrderResponse)
def update_status(
    order_id: int,
    body: schemas.OrderStatusUpdate,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    allowed = {"Ожидает", "В работе", "Завершён", "Отменён"}
    if body.status not in allowed:
        raise HTTPException(status_code=400, detail="Недопустимый статус")
    order = crud.update_order_status(db, order_id, body.status)
    if not order:
        raise HTTPException(status_code=404, detail="Заказ не найден")
    return order