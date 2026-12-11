from sqlalchemy.orm import Session

from app.db.queries import recipes as q
from app.models import Recipe, RecipeIngredient
from app.schemas.recipe import RecipeCreate


def create(db: Session, payload: RecipeCreate) -> Recipe:
    recipe = Recipe(
        title=payload.title,
        instructions=payload.instructions,
        dishes_id=payload.dishes_id,
        cooking_methods_id=payload.cooking_methods_id,
    )
    db.add(recipe)
    db.flush()
    for ing in payload.ingredients:
        db.add(
            RecipeIngredient(
                products_id=ing.products_id,
                recipes_id=recipe.id,
                quantity=ing.quantity,
            )
        )
    db.commit()
    return q.get_by_id(db, recipe.id)
