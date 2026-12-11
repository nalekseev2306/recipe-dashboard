from sqlalchemy.orm import Session

from app.core.auth import create_access_token, hash_password, verify_password
from app.db.queries import users as user_queries
from app.models import User


def create_user(db: Session, email: str, password: str) -> User:
    user = user_queries.create_user(db, email, hash_password(password))
    db.commit()
    return user


def authenticate(db: Session, email: str, password: str) -> User | None:
    user = user_queries.get_by_email(db, email)
    if user is None or not verify_password(password, user.password_hash):
        return None
    return user


def issue_token(user: User) -> str:
    return create_access_token(user.email)
