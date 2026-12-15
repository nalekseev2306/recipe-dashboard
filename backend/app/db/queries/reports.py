from decimal import Decimal

from sqlalchemy import text
from sqlalchemy.orm import Session


def recipe_total_calories(db: Session, recipe_id: int) -> Decimal:
    return db.scalar(text("SELECT get_recipe_total_calories(:id)"), {"id": recipe_id})


def country_dishes_count(db: Session, country_name: str) -> int:
    return db.scalar(
        text("SELECT get_country_dishes_count(:name)"), {"name": country_name}
    )


def recipes_by_calories(
    db: Session, max_calories: Decimal | None, skip: int, limit: int
) -> tuple[list[dict], int]:
    params = {"max": max_calories}
    total = (
        db.scalar(text("SELECT count(*) FROM get_recipes_by_calories(:max)"), params)
        or 0
    )
    rows = (
        db.execute(
            text(
                "SELECT recipe_title, total_calories "
                "FROM get_recipes_by_calories(:max) "
                "LIMIT :lim OFFSET :skip"
            ),
            {**params, "lim": limit, "skip": skip},
        )
        .mappings()
        .all()
    )
    return [dict(r) for r in rows], total


def search_dishes(
    db: Session,
    season_id: int | None,
    country_id: int | None,
    type_id: int | None,
    skip: int,
    limit: int,
) -> tuple[list[dict], int]:
    params = {"season": season_id, "country": country_id, "type": type_id}
    total = (
        db.scalar(
            text("SELECT count(*) FROM search_dishes(:season, :country, :type)"),
            params,
        )
        or 0
    )
    rows = (
        db.execute(
            text(
                "SELECT dish_name, country_name, season_name, type_name, recipes_count "
                "FROM search_dishes(:season, :country, :type) "
                "LIMIT :lim OFFSET :skip"
            ),
            {**params, "lim": limit, "skip": skip},
        )
        .mappings()
        .all()
    )
    return [dict(r) for r in rows], total


def recipe_products_list(db: Session, recipe_id: int) -> list[dict]:
    rows = (
        db.execute(
            text(
                "SELECT group_name, total_quantity, total_cost FROM get_products_list(:id)"
            ),
            {"id": recipe_id},
        )
        .mappings()
        .all()
    )
    return [dict(r) for r in rows]
