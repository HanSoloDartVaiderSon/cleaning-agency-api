from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..database import get_db

router = APIRouter(prefix="/tariffs", tags=["tariffs"])


@router.get("/", response_model=list[schemas.TariffResponse])
def list_tariffs(db: Session = Depends(get_db)):
    return crud.list_tariffs(db)