from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import User


def get_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email))


def create_user(
    db: Session, email: str, password_hash: str, is_admin: bool = False
) -> User:
    user = User(email=email, password_hash=password_hash, is_admin=is_admin)
    db.add(user)
    db.flush()
    return user
