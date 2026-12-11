from typing import TypeVar

from sqlalchemy import func, select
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


def count(db: Session, model: type[ModelT]) -> int:
    return db.scalar(select(func.count()).select_from(model)) or 0


def list_paginated(
    db: Session,
    model: type[ModelT],
    skip: int,
    limit: int,
    options: tuple = (),
) -> list[ModelT]:
    stmt = select(model).order_by(model.id).offset(skip).limit(limit)
    if options:
        stmt = stmt.options(*options)
    return list(db.scalars(stmt).all())
