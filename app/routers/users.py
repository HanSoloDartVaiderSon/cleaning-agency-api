"""Роутер пользователей: просмотр и управление пользователями."""
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.crud.crud import get_user_by_email, get_users
from app.database import get_db
from app.dependencies import get_current_user, require_role
from app.models.models import User
from app.schemas.schemas import PasswordChange, UserOut, UserUpdate
from app.security import hash_password, verify_password

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserOut)
def my_profile(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


@router.patch("/me", response_model=UserOut)
def update_profile(data: UserUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if data.email is not None:
        existing = get_user_by_email(db, data.email)
        if existing and existing.id != user.id:
            raise HTTPException(status.HTTP_409_CONFLICT, "Email занят")
        user.email = data.email
    if data.name is not None:
        user.name = data.name
    if data.phone is not None:
        user.phone = data.phone
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.patch("/me/password", response_model=UserOut)
def change_password(data: PasswordChange, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not verify_password(data.old_password, user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Неверный текущий пароль")
    user.password_hash = hash_password(data.new_password)
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.get("", response_model=list[UserOut])
def list_users(
    search: str | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Список активных пользователей с поиском по логину/имени (для назначения заказов)."""
    items, _ = get_users(db, 1, 100, search)
    return [UserOut.model_validate(u) for u in items]