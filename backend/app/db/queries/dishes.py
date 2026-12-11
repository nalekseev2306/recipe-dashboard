from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.queries import base
from app.models import Dish


def list_dishes(db: Session) -> list[Dish]:
    stmt = (
        select(Dish)
        .options(
            selectinload(Dish.dish_type),
            selectinload(Dish.country),
            selectinload(Dish.season),
        )
        .order_by(Dish.name)
    )
    return list(db.scalars(stmt).all())


def get_dish(db: Session, dish_id: int) -> Dish | None:
    stmt = (
        select(Dish)
        .where(Dish.id == dish_id)
        .options(
            selectinload(Dish.dish_type),
            selectinload(Dish.country),
            selectinload(Dish.season),
            selectinload(Dish.recipes),
        )
    )
    return db.scalar(stmt)


def get_by_name(db: Session, name: str) -> Dish | None:
    return db.scalar(select(Dish).where(Dish.name == name))


def create_dish(db: Session, data: dict) -> Dish:
    return base.create(db, Dish, data)


def update_dish(db: Session, dish: Dish, data: dict) -> Dish:
    return base.update(db, dish, data)


def delete_dish(db: Session, dish: Dish) -> None:
    base.delete(db, dish)
