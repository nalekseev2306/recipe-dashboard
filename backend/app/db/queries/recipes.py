from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.queries import base
from app.models import Recipe, RecipeIngredient


def _opts():
    return (
        selectinload(Recipe.dish),
        selectinload(Recipe.cooking_method),
        selectinload(Recipe.ingredients).selectinload(RecipeIngredient.product),
    )


def get_by_id(db: Session, recipe_id: int) -> Recipe | None:
    return db.scalar(select(Recipe).options(*_opts()).where(Recipe.id == recipe_id))


def list_paginated(db: Session, skip: int, limit: int) -> tuple[list[Recipe], int]:
    total = base.count(db, Recipe)
    items = base.list_paginated(db, Recipe, skip, limit, options=_opts())
    return items, total


def get_ingredients(db: Session, recipe_id: int) -> list[RecipeIngredient]:
    return list(
        db.scalars(
            select(RecipeIngredient)
            .options(selectinload(RecipeIngredient.product))
            .where(RecipeIngredient.recipes_id == recipe_id)
            .order_by(RecipeIngredient.products_id)
        ).all()
    )


def get_ingredient(
    db: Session, recipe_id: int, product_id: int
) -> RecipeIngredient | None:
    return db.scalar(
        select(RecipeIngredient)
        .options(selectinload(RecipeIngredient.product))
        .where(
            RecipeIngredient.recipes_id == recipe_id,
            RecipeIngredient.products_id == product_id,
        )
    )


def get_by_title(db: Session, title: str) -> Recipe | None:
    return db.scalar(select(Recipe).where(Recipe.title == title))
