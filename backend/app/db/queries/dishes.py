from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.queries import base
from app.models import Dish


def _opts():
    return (
        selectinload(Dish.dish_type),
        selectinload(Dish.country),
        selectinload(Dish.season),
    )


def get_by_id(db: Session, dish_id: int) -> Dish | None:
    return db.scalar(select(Dish).options(*_opts()).where(Dish.id == dish_id))


def get_with_recipes(db: Session, dish_id: int) -> Dish | None:
    return db.scalar(
        select(Dish)
        .options(*_opts(), selectinload(Dish.recipes))
        .where(Dish.id == dish_id)
    )


def list_paginated(db: Session, skip: int, limit: int) -> tuple[list[Dish], int]:
    total = base.count(db, Dish)
    items = base.list_paginated(db, Dish, skip, limit, options=_opts())
    return items, total
