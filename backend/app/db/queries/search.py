from sqlalchemy import text
from sqlalchemy.orm import Session


def search_recipes_by_product(
    db: Session, query: str, skip: int, limit: int
) -> tuple[list[dict], int]:
    pattern = f"%{query}%"

    total = db.scalar(
        text(
            """
            SELECT count(*)
            FROM recipes r
            JOIN recipe_ingredients ri ON ri.recipes_id = r.id
            JOIN products p ON p.id = ri.products_id
            WHERE p.name ILIKE :q
            """
        ),
        {"q": pattern},
    ) or 0

    rows = db.execute(
        text(
            """
            SELECT r.id AS recipe_id,
                   r.title AS recipe_title,
                   d.name AS dish_name,
                   cm.name AS cooking_method_name,
                   p.name AS product_name,
                   ri.quantity AS quantity
            FROM recipes r
            JOIN recipe_ingredients ri ON ri.recipes_id = r.id
            JOIN products p ON p.id = ri.products_id
            JOIN dishes d ON d.id = r.dishes_id
            JOIN cooking_methods cm ON cm.id = r.cooking_methods_id
            WHERE p.name ILIKE :q
            ORDER BY r.title, p.name
            LIMIT :limit OFFSET :skip
            """
        ),
        {"q": pattern, "limit": limit, "skip": skip},
    ).mappings().all()

    return [dict(row) for row in rows], total
