from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.queries import search as search_queries
from app.dependencies import get_current_user
from app.models import User
from app.schemas.pagination import Page
from app.schemas.search import RecipeProductSearchItem

router = APIRouter(prefix="/search", tags=["Поиск"])


@router.get(
    "",
    response_model=Page[RecipeProductSearchItem],
    summary="Поиск рецептов по названию продукта",
)
def search_recipes(
    q: str = Query(..., min_length=1, description="Часть названия продукта"),
    skip: int = Query(0, ge=0, description="Пропустить записей"),
    limit: int = Query(20, ge=1, le=100, description="Размер страницы"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    items, total = search_queries.search_recipes_by_product(db, q, skip, limit)
    return Page[RecipeProductSearchItem](
        items=items, total=total, skip=skip, limit=limit
    )
