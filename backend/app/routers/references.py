from enum import Enum

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.db.database import get_db
from app.db.queries import base, references as ref_queries
from app.dependencies import require_admin, get_current_user
from app.models import (
    Continent, CookingMethod, Country, DishType, ProductGroup, Season, Unit, User
)
from app.schemas.pagination import Page
from app.schemas.reference import (
    CountryCreate, CountryRead, CountryUpdate,
    ReferenceCreate, ReferenceRead,
)

router = APIRouter(prefix="/refs", tags=["Справочники"])
countries_router = APIRouter(prefix="/countries", tags=["Страны"])


# TODO: Вынести в отдельный модуль ============================================
class ReferenceName(str, Enum):
    CONTINENTS = "continents"
    DISH_TYPES = "dish-types"
    SEASONS = "seasons"
    COOKING_METHODS = "cooking-methods"
    PRODUCT_GROUPS = "product-groups"
    UNITS = "units"


REFERENCE_MODELS: dict[ReferenceName, type] = {
    ReferenceName.CONTINENTS: Continent,
    ReferenceName.DISH_TYPES: DishType,
    ReferenceName.SEASONS: Season,
    ReferenceName.COOKING_METHODS: CookingMethod,
    ReferenceName.PRODUCT_GROUPS: ProductGroup,
    ReferenceName.UNITS: Unit,
}


def _commit(db: Session, detail: str = "Нарушение ограничений БД") -> None:
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, detail)
# =============================================================================

# TODO: Логику проверок вынести на отдельный уровень


@router.get(
    "/{name}",
    response_model=Page[ReferenceRead],
    summary="Список записей справочника",
)
def list_references(
    name: ReferenceName,
    skip: int = Query(0, ge=0, description="Пропустить записей"),
    limit: int = Query(20, ge=1, le=100, description="Размер страницы"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    items, total = ref_queries.list_paginated(
        db, REFERENCE_MODELS[name], skip, limit
    )
    return Page[ReferenceRead](items=items, total=total, skip=skip, limit=limit)


@router.post(
    "/{name}",
    response_model=ReferenceRead,
    status_code=status.HTTP_201_CREATED,
    summary="Создать запись справочника (администратор)",
    dependencies=[Depends(require_admin)],
)
def create_reference(
    name: ReferenceName, payload: ReferenceCreate, db: Session = Depends(get_db)
):
    model = REFERENCE_MODELS[name]
    if ref_queries.get_by_name(db, model, payload.name):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Запись с таким названием уже существует"
        )
    obj = base.create(db, model, {"name": payload.name})
    _commit(db)
    return obj


@router.put(
    "/{name}/{item_id}",
    response_model=ReferenceRead,
    summary="Изменить запись справочника (администратор)",
    dependencies=[Depends(require_admin)],
)
def update_reference(
    name: ReferenceName,
    item_id: int,
    payload: ReferenceCreate,
    db: Session = Depends(get_db),
):
    model = REFERENCE_MODELS[name]
    obj = base.get_by_id(db, model, item_id)
    if obj is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Запись не найдена")
    if obj.name != payload.name and ref_queries.get_by_name(db, model, payload.name):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Запись с таким названием уже существует"
        )
    base.update(db, obj, {"name": payload.name})
    _commit(db)
    return obj


@router.delete(
    "/{name}/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить запись справочника (администратор)",
    dependencies=[Depends(require_admin)],
)
def delete_reference(
    name: ReferenceName, item_id: int, db: Session = Depends(get_db)
):
    model = REFERENCE_MODELS[name]
    obj = base.get_by_id(db, model, item_id)
    if obj is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Запись не найдена")
    base.delete(db, obj)
    _commit(db, "Невозможно удалить: есть связанные записи")
    return None


@countries_router.get(
    "",
    response_model=Page[CountryRead],
    summary="Список стран",
)
def list_countries(
    skip: int = Query(0, ge=0, description="Пропустить записей"),
    limit: int = Query(20, ge=1, le=100, description="Размер страницы"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    items, total = ref_queries.list_paginated(
        db, Country, skip, limit, options=(selectinload(Country.continent),)
    )
    return Page[CountryRead](items=items, total=total, skip=skip, limit=limit)


@countries_router.post(
    "",
    response_model=CountryRead,
    status_code=status.HTTP_201_CREATED,
    summary="Создать страну (администратор)",
    dependencies=[Depends(require_admin)],
)
def create_country(payload: CountryCreate, db: Session = Depends(get_db)):
    if ref_queries.get_by_name(db, Country, payload.name):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Страна с таким названием уже существует"
        )
    if db.get(Continent, payload.continents_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Континент не найден")
    obj = base.create(db, Country, payload.model_dump())
    _commit(db)
    return obj


@countries_router.put(
    "/{item_id}",
    response_model=CountryRead,
    summary="Изменить страну (администратор)",
    dependencies=[Depends(require_admin)],
)
def update_country(
    item_id: int, payload: CountryUpdate, db: Session = Depends(get_db)
):
    obj = base.get_by_id(db, Country, item_id)
    if obj is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Страна не найдена")
    data = payload.model_dump(exclude_unset=True)
    if "continents_id" in data and db.get(Continent, data["continents_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Континент не найден")
    if "name" in data and ref_queries.get_by_name(db, Country, data["name"]):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Страна с таким названием уже существует"
        )
    base.update(db, obj, data)
    _commit(db)
    return obj


@countries_router.delete(
    "/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить страну (администратор)",
    dependencies=[Depends(require_admin)],
)
def delete_country(item_id: int, db: Session = Depends(get_db)):
    obj = base.get_by_id(db, Country, item_id)
    if obj is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Страна не найдена")
    base.delete(db, obj)
    _commit(db, "Невозможно удалить: есть связанные блюда")
    return None
