from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..database import get_db
from ..dependencies import get_current_admin
from ..models import User

router = APIRouter(prefix="/staff", tags=["staff"])


@router.get("/", response_model=list[schemas.StaffResponse])
def list_staff(admin: User = Depends(get_current_admin), db: Session = Depends(get_db)):
    return crud.list_staff(db)