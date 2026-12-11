from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.queries import base, dishes as q
from app.dependencies import get_current_user, require_admin
from app.models import Country, Dish, DishType, Season, User
from app.schemas.dish import (
    DishCreate, DishRead, DishUpdate, DishWithRecipes,
)
from app.schemas.pagination import Page

router = APIRouter(prefix="/dishes", tags=["Блюда"])


# TODO: Вынести в отдельный модуль ============================================
def _check_refs(db: Session, data: dict) -> None:
    if "dish_types_id" in data and db.get(DishType, data["dish_types_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Тип блюда не найден")
    if "countries_id" in data and db.get(Country, data["countries_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Страна не найдена")
    if "seasons_id" in data and db.get(Season, data["seasons_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Сезон не найден")
# =============================================================================


@router.get("", response_model=Page[DishRead], summary="Список блюд")
def list_dishes(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    items, total = q.list_paginated(db, skip, limit)
    return Page[DishRead](items=items, total=total, skip=skip, limit=limit)


@router.get(
    "/{dish_id}",
    response_model=DishWithRecipes,
    summary="Блюдо с рецептами",
)
def get_dish(
    dish_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    dish = q.get_with_recipes(db, dish_id)
    if dish is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Блюдо не найдено")
    return dish


@router.post(
    "",
    response_model=DishRead,
    status_code=status.HTTP_201_CREATED,
    summary="Создать блюдо (администратор)",
    dependencies=[Depends(require_admin)],
)
def create_dish(payload: DishCreate, db: Session = Depends(get_db)):
    data = payload.model_dump()
    _check_refs(db, data)
    dish = base.create(db, Dish, data)
    db.commit()
    return q.get_by_id(db, dish.id)


@router.put(
    "/{dish_id}",
    response_model=DishRead,
    summary="Изменить блюдо (администратор)",
    dependencies=[Depends(require_admin)],
)
def update_dish(dish_id: int, payload: DishUpdate, db: Session = Depends(get_db)):
    dish = q.get_by_id(db, dish_id)
    if dish is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Блюдо не найдено")
    data = payload.model_dump(exclude_unset=True)
    _check_refs(db, data)
    base.update(db, dish, data)
    db.commit()
    return q.get_by_id(db, dish_id)


@router.delete(
    "/{dish_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить блюдо (администратор)",
    dependencies=[Depends(require_admin)],
)
def delete_dish(dish_id: int, db: Session = Depends(get_db)):
    dish = q.get_by_id(db, dish_id)
    if dish is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Блюдо не найдено")
    base.delete(db, dish)
    db.commit()
    return None
