from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.queries import recipes as recipe_queries
from app.db.queries import reports as q
from app.dependencies import get_current_user
from app.models import Country, Recipe, User
from app.schemas.pagination import Page
from app.schemas.reports import (
    CountryDishesReport, DishSearchItem, RecipeCaloriesItem,
    RecipeCaloriesReport, RecipeProductsItem,
)

router = APIRouter(prefix="/reports", tags=["Отчёты"])


@router.get(
    "/recipe/{recipe_id}/total-calories",
    response_model=RecipeCaloriesReport,
    summary="Отчёт: суммарная калорийность рецепта",
)
def recipe_calories(
    recipe_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if db.get(Recipe, recipe_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Рецепт не найден")
    return RecipeCaloriesReport(
        recipe_id=recipe_id,
        total_calories=q.recipe_total_calories(db, recipe_id),
    )


@router.get(
    "/recipe/by-title/{recipe_title}/total-calories",
    response_model=RecipeCaloriesReport,
    summary="Отчёт: суммарная калорийность рецепта",
)
def recipe_calories_by_title(
    recipe_title: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    recipe = recipe_queries.get_by_title(db, recipe_title)
    if recipe is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Рецепт не найден")
    return RecipeCaloriesReport(
        recipe_id=recipe.id,
        total_calories=q.recipe_total_calories(db, recipe.id),
    )


@router.get(
    "/country/{country_name}/dishes-count",
    response_model=CountryDishesReport,
    summary="Отчёт: количество блюд в стране",
)
def country_dishes(
    country_name: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    exists = db.scalar(select(Country.id).where(Country.name == country_name))
    if exists is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Страна не найдена")
    return CountryDishesReport(
        country_name=country_name,
        dishes_count=q.country_dishes_count(db, country_name),
    )


@router.get(
    "/recipes-by-calories",
    response_model=Page[RecipeCaloriesItem],
    summary="Отчёт: рецепты с калорийностью не более заданной (с пагинацией)",
)
def recipes_by_calories(
    max_calories: Decimal | None = Query(
        None, ge=0, description="Максимум калорий (не задан — все рецепты)"
    ),
    skip: int = Query(0, ge=0, description="Пропустить записей"),
    limit: int = Query(20, ge=1, le=100, description="Размер страницы"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    items, total = q.recipes_by_calories(db, max_calories, skip, limit)
    return Page[RecipeCaloriesItem](
        items=items, total=total, skip=skip, limit=limit
    )


@router.get(
    "/dish-search",
    response_model=Page[DishSearchItem],
    summary="Отчёт: поиск блюд по критериям (с пагинацией)",
)
def dish_search(
    season_id: int | None = Query(None, description="Идентификатор сезона"),
    country_id: int | None = Query(None, description="Идентификатор страны"),
    type_id: int | None = Query(None, description="Идентификатор типа блюда"),
    skip: int = Query(0, ge=0, description="Пропустить записей"),
    limit: int = Query(20, ge=1, le=100, description="Размер страницы"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    items, total = q.search_dishes(
        db, season_id, country_id, type_id, skip, limit
    )
    return Page[DishSearchItem](
        items=items, total=total, skip=skip, limit=limit
    )


@router.get(
    "/recipe/{recipe_id}/products",
    response_model=list[RecipeProductsItem],
    summary="Отчёт: продукты рецепта по группам",
)
def recipe_products(
    recipe_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if db.get(Recipe, recipe_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Рецепт не найден")
    return q.recipe_products_list(db, recipe_id)


@router.get(
    "/recipe/by-title/{recipe_title}/products",
    response_model=list[RecipeProductsItem],
    summary="Отчёт: продукты рецепта по группам",
)
def recipe_products_by_title(
    recipe_title: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    recipe = recipe_queries.get_by_title(db, recipe_title)
    if recipe is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Рецепт не найден")
    return q.recipe_products_list(db, recipe.id)
