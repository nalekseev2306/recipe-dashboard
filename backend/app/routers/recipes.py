from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.queries import base, recipes as q
from app.dependencies import get_current_user, require_admin
from app.models import CookingMethod, Dish, Product, Recipe, RecipeIngredient, User
from app.schemas.pagination import Page
from app.schemas.recipe import (
    RecipeCreate, RecipeIngredientCreate, RecipeIngredientRead,
    RecipeIngredientUpdate, RecipeRead, RecipeShort, RecipeUpdate,
)
from app.services import recipes as service

router = APIRouter(prefix="/recipes", tags=["Рецепты"])


# TODO: Вынести в отдельный модуль ============================================
def _check_refs(db: Session, data: dict) -> None:
    if "dishes_id" in data and db.get(Dish, data["dishes_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Блюдо не найдено")
    if "cooking_methods_id" in data and db.get(CookingMethod, data["cooking_methods_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Способ приготовления не найден")
# =============================================================================


@router.get("", response_model=Page[RecipeShort], summary="Список рецептов")
def list_recipes(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    items, total = q.list_paginated(db, skip, limit)
    return Page[RecipeShort](items=items, total=total, skip=skip, limit=limit)


@router.get(
    "/{recipe_id}",
    response_model=RecipeRead,
    summary="Рецепт с ингредиентами",
)
def get_recipe(
    recipe_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    recipe = q.get_by_id(db, recipe_id)
    if recipe is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Рецепт не найден")
    return recipe


@router.post(
    "",
    response_model=RecipeRead,
    status_code=status.HTTP_201_CREATED,
    summary="Создать рецепт с ингредиентами (администратор)",
    dependencies=[Depends(require_admin)],
)
def create_recipe(payload: RecipeCreate, db: Session = Depends(get_db)):
    _check_refs(db, payload.model_dump())
    product_ids = [i.products_id for i in payload.ingredients]
    if len(product_ids) != len(set(product_ids)):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Продукты в ингредиентах не должны повторяться",
        )
    if product_ids:
        found = set(
            db.scalars(select(Product.id).where(Product.id.in_(product_ids))).all()
        )
        missing = sorted(set(product_ids) - found)
        if missing:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                f"Продукты не найдены: {missing}",
            )
    return service.create(db, payload)


@router.put(
    "/{recipe_id}",
    response_model=RecipeRead,
    summary="Изменить рецепт (администратор)",
    dependencies=[Depends(require_admin)],
)
def update_recipe(
    recipe_id: int, payload: RecipeUpdate, db: Session = Depends(get_db)
):
    recipe = q.get_by_id(db, recipe_id)
    if recipe is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Рецепт не найден")
    data = payload.model_dump(exclude_unset=True)
    _check_refs(db, data)
    base.update(db, recipe, data)
    db.commit()
    return q.get_by_id(db, recipe_id)


@router.delete(
    "/{recipe_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить рецепт (администратор)",
    dependencies=[Depends(require_admin)],
)
def delete_recipe(recipe_id: int, db: Session = Depends(get_db)):
    recipe = q.get_by_id(db, recipe_id)
    if recipe is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Рецепт не найден")
    base.delete(db, recipe)
    db.commit()
    return None


@router.get(
    "/{recipe_id}/ingredients",
    response_model=list[RecipeIngredientRead],
    summary="Ингредиенты рецепта",
)
def list_ingredients(
    recipe_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if db.get(Recipe, recipe_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Рецепт не найден")
    return q.get_ingredients(db, recipe_id)


@router.post(
    "/{recipe_id}/ingredients",
    response_model=RecipeIngredientRead,
    status_code=status.HTTP_201_CREATED,
    summary="Добавить ингредиент (администратор)",
    dependencies=[Depends(require_admin)],
)
def add_ingredient(
    recipe_id: int, payload: RecipeIngredientCreate, db: Session = Depends(get_db)
):
    if db.get(Recipe, recipe_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Рецепт не найден")
    if db.get(Product, payload.products_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Продукт не найден")
    if q.get_ingredient(db, recipe_id, payload.products_id):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Такой ингредиент уже есть в рецепте"
        )
    ing = RecipeIngredient(
        products_id=payload.products_id,
        recipes_id=recipe_id,
        quantity=payload.quantity,
    )
    db.add(ing)
    db.commit()
    return q.get_ingredient(db, recipe_id, payload.products_id)


@router.put(
    "/{recipe_id}/ingredients/{product_id}",
    response_model=RecipeIngredientRead,
    summary="Изменить количество ингредиента (администратор)",
    dependencies=[Depends(require_admin)],
)
def update_ingredient(
    recipe_id: int,
    product_id: int,
    payload: RecipeIngredientUpdate,
    db: Session = Depends(get_db),
):
    ing = q.get_ingredient(db, recipe_id, product_id)
    if ing is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ингредиент не найден")
    ing.quantity = payload.quantity
    db.commit()
    return ing


@router.delete(
    "/{recipe_id}/ingredients/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить ингредиент (администратор)",
    dependencies=[Depends(require_admin)],
)
def delete_ingredient(
    recipe_id: int, product_id: int, db: Session = Depends(get_db)
):
    ing = q.get_ingredient(db, recipe_id, product_id)
    if ing is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ингредиент не найден")
    db.delete(ing)
    db.commit()
    return None
