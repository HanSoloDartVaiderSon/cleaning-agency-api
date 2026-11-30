"""Роутер тарифов: CRUD тарифов на уборку."""
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.models.models import User

from app.crud.crud import create_tariff, get_tariff, get_tariffs, update_tariff
from app.database import get_db
from app.dependencies import require_role
from app.schemas.schemas import TariffCreate, TariffOut, TariffUpdate

router = APIRouter(prefix="/tariffs", tags=["tariffs"])


@router.get("", response_model=list[TariffOut])
def list_tariffs(only_active: bool = False, db: Session = Depends(get_db)):
    """Список тарифов. ?only_active=true — только активные (для клиента)."""
    return get_tariffs(db, only_active)


@router.get("/{tariff_id}", response_model=TariffOut)
def detail_tariff(tariff_id: int, db: Session = Depends(get_db)):
    t = get_tariff(db, tariff_id)
    if not t:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Тариф не найден")
    return t


@router.post("", response_model=TariffOut, status_code=status.HTTP_201_CREATED)
def new_tariff(data: TariffCreate, db: Session = Depends(get_db), _: User = Depends(require_role("admin"))):
    return create_tariff(db, data)


@router.patch("/{tariff_id}", response_model=TariffOut)
def edit_tariff(tariff_id: int, data: TariffUpdate, db: Session = Depends(get_db), _: User = Depends(require_role("admin"))):
    t = get_tariff(db, tariff_id)
    if not t:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Тариф не найден")
    return update_tariff(db, t, data)


@router.delete("/{tariff_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_tariff(tariff_id: int, db: Session = Depends(get_db), _: User = Depends(require_role("admin"))):
    t = get_tariff(db, tariff_id)
    if not t:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Тариф не найден")
    db.delete(t)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)