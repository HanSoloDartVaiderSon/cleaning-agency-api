"""Роутер заказов: создание, список с пагинацией и фильтрами, статусы."""
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.crud.crud import (
    create_order,
    get_order,
    get_orders,
    get_tariff,
    update_order,
)
from app.database import get_db
from app.dependencies import get_current_user
from app.models.models import Order, User
from app.schemas.schemas import (
    OrderCreate,
    OrderOut,
    OrderStatusUpdate,
    OrderUpdate,
    PaginatedOrders,
)

router = APIRouter(prefix="/orders", tags=["orders"])

VALID_STATUSES = {"new", "in_progress", "done", "cancelled"}


def _to_out(o: Order) -> OrderOut:
    return OrderOut(
        id=o.id,
        client_name=o.client_name,
        client_phone=o.client_phone,
        address=o.address,
        tariff_id=o.tariff_id,
        tariff_name=o.tariff.name if o.tariff else None,
        assignee_id=o.assignee_id,
        assignee_name=o.assignee.name if o.assignee else None,
        due_date=o.due_date,
        status=o.status,
        comment=o.comment,
        created_at=o.created_at,
    )


@router.get("", response_model=PaginatedOrders)
def list_orders(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    date: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    items, total = get_orders(db, page, page_size, date, status)
    return PaginatedOrders(
        items=[_to_out(o) for o in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{order_id}", response_model=OrderOut)
def detail_order(order_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    o = get_order(db, order_id)
    if not o:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Заказ не найден")
    return _to_out(o)


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def new_order(data: OrderCreate, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    if not get_tariff(db, data.tariff_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Тариф не найден")
    o = create_order(db, data)
    return _to_out(o)


@router.patch("/{order_id}", response_model=OrderOut)
def edit_order(order_id: int, data: OrderUpdate, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    o = get_order(db, order_id)
    if not o:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Заказ не найден")
    if data.tariff_id and not get_tariff(db, data.tariff_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Тариф не найден")
    o = update_order(db, o, data)
    return _to_out(o)


@router.patch("/{order_id}/status", response_model=OrderOut)
def change_status(
    order_id: int,
    data: OrderStatusUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    o = get_order(db, order_id)
    if not o:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Заказ не найден")
    if data.status not in VALID_STATUSES:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Неверный статус")
    o.status = data.status
    db.commit()
    db.refresh(o)
    return _to_out(o)


@router.delete("/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_order(order_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    o = get_order(db, order_id)
    if not o:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Заказ не найден")
    db.delete(o)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)