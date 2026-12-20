from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..database import get_db
from ..security import create_access_token, verify_password
from ..dependencies import get_current_user
from ..models import User

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=schemas.TokenResponse, status_code=201)
def register(body: schemas.RegisterRequest, db: Session = Depends(get_db)):
    if crud.get_user_by_username(db, body.username):
        raise HTTPException(status_code=409, detail="Пользователь уже существует")
    user = crud.create_user(db, body.username, body.password, body.full_name, body.role)
    token = create_access_token({"sub": user.username})
    return schemas.TokenResponse(
        access_token=token, username=user.username, full_name=user.full_name, role=user.role
    )


@router.post("/login", response_model=schemas.TokenResponse)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = crud.get_user_by_username(db, form.username)
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Неверный логин или пароль")
    token = create_access_token({"sub": user.username})
    return schemas.TokenResponse(
        access_token=token, username=user.username, full_name=user.full_name, role=user.role
    )


@router.get("/me", response_model=schemas.UserResponse)
def me(user: User = Depends(get_current_user)):
    return user