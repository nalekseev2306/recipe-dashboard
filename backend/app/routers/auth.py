from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.queries import users as user_queries
from app.dependencies import get_current_user
from app.models import User
from app.schemas.auth import Token, UserRead, UserRegister
from app.services import auth as auth_service

router = APIRouter(prefix="/auth", tags=["Аутентификация"])


@router.post(
    "/register",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
    summary="Регистрация пользователя",
)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    if user_queries.get_by_email(db, payload.email):
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Пользователь с таким email уже существует",
        )
    return auth_service.create_user(db, payload.email, payload.password)


@router.post("/login", response_model=Token, summary="Вход")
def login(
    form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)
):
    user = auth_service.authenticate(db, form.username, form.password)
    if user is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Неверный email или пароль",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return Token(access_token=auth_service.issue_token(user))


@router.get("/me", response_model=UserRead, summary="Текущий пользователь")
def me(current: User = Depends(get_current_user)):
    return current
