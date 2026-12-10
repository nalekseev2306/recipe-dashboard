from typing import TypeVar

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.database import Base

ModelT = TypeVar("ModelT", bound=Base)


def get_by_id(db: Session, model: type[ModelT], obj_id: int) -> ModelT | None:
    return db.get(model, obj_id)


def list_all(db: Session, model: type[ModelT]) -> list[ModelT]:
    return list(db.scalars(select(model)).all())


def create(db: Session, model: type[ModelT], data: dict) -> ModelT:
    obj = model(**data)
    db.add(obj)
    db.flush()
    return obj


def update(db: Session, obj: ModelT, data: dict) -> ModelT:
    for field, value in data.items():
        setattr(obj, field, value)
    db.flush()
    return obj


def delete(db: Session, obj: ModelT) -> None:
    db.delete(obj)
    db.flush()
