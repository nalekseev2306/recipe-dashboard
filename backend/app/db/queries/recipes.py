from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.queries import base
from app.models import Recipe, RecipeIngredient


def list_recipes(db: Session) -> list[Recipe]:
    stmt = (
        select(Recipe)
        .options(selectinload(Recipe.cooking_method))
        .order_by(Recipe.title)
    )
    return list(db.scalars(stmt).all())


def get_recipe(db: Session, recipe_id: int) -> Recipe | None:
    stmt = (
        select(Recipe)
        .where(Recipe.id == recipe_id)
        .options(
            selectinload(Recipe.cooking_method),
            selectinload(Recipe.ingredients).selectinload(RecipeIngredient.product),
        )
    )
    return db.scalar(stmt)


def get_ingredient(
    db: Session, recipe_id: int, product_id: int
) -> RecipeIngredient | None:
    return db.get(RecipeIngredient, (product_id, recipe_id))


def create_recipe(
    db: Session, data: dict, ingredients: list[dict]
) -> Recipe:
    recipe = Recipe(**data)
    db.add(recipe)
    db.flush()
    for ing in ingredients:
        db.add(RecipeIngredient(recipes_id=recipe.id, **ing))
    db.flush()
    return recipe


def update_recipe(db: Session, recipe: Recipe, data: dict) -> Recipe:
    return base.update(db, recipe, data)


def replace_ingredients(
    db: Session, recipe: Recipe, ingredients: list[dict]
) -> None:
    for old in list(recipe.ingredients):
        db.delete(old)
    db.flush()
    for ing in ingredients:
        db.add(RecipeIngredient(recipes_id=recipe.id, **ing))
    db.flush()


def upsert_ingredient(
    db: Session, recipe_id: int, product_id: int, quantity
) -> RecipeIngredient:
    ing = db.get(RecipeIngredient, (product_id, recipe_id))
    if ing is None:
        ing = RecipeIngredient(
            recipes_id=recipe_id, products_id=product_id, quantity=quantity
        )
        db.add(ing)
    else:
        ing.quantity = quantity
    db.flush()
    return ing


def delete_ingredient(db: Session, ingredient: RecipeIngredient) -> None:
    db.delete(ingredient)
    db.flush()


def delete_recipe(db: Session, recipe: Recipe) -> None:
    base.delete(db, recipe)
