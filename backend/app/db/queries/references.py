from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.database import Base
from app.db.queries import base

ModelT = type[Base]


def get_by_name(db: Session, model: ModelT, name: str) -> Base | None:
    return db.scalar(select(model).where(model.name == name))


def list_refs(db: Session, model: ModelT) -> list[Base]:
    return base.list_all(db, model)


def create_ref(db: Session, model: ModelT, name: str) -> Base:
    return base.create(db, model, {"name": name})


def update_ref(db: Session, obj: Base, name: str) -> Base:
    return base.update(db, obj, {"name": name})


def delete_ref(db: Session, obj: Base) -> None:
    base.delete(db, obj)


def list_paginated(
    db: Session, model: ModelT, skip: int, limit: int, options: tuple = ()
) -> tuple[list[Base], int]:
    total = base.count(db, model)
    items = base.list_paginated(db, model, skip, limit, options=options)
    return items, total
