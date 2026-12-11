from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.queries import base, products as q
from app.dependencies import get_current_user, require_admin
from app.models import Product, ProductGroup, Unit, User
from app.schemas.pagination import Page
from app.schemas.product import (
    ProductCreate, ProductReadAdmin, ProductReadUser, ProductUpdate,
)

router = APIRouter(prefix="/products", tags=["Продукты"])


# TODO: Вынести в отдельный модуль ============================================
def _check_refs(db: Session, data: dict) -> None:
    if "product_groups_id" in data and db.get(ProductGroup, data["product_groups_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Группа продуктов не найдена")
    if "units_id" in data and db.get(Unit, data["units_id"]) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Единица измерения не найдена")
# =============================================================================


@router.get("", summary="Список продуктов")
def list_products(
    skip: int = Query(0, ge=0, description="Пропустить записей"),
    limit: int = Query(20, ge=1, le=100, description="Размер страницы"),
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    items, total = q.list_paginated(db, skip, limit)
    schema = ProductReadAdmin if current.is_admin else ProductReadUser
    return Page[schema](items=items, total=total, skip=skip, limit=limit)


@router.get("/{product_id}", summary="Продукт по идентификатору")
def get_product(
    product_id: int,
    db: Session = Depends(get_db),
    current: User = Depends(get_current_user),
):
    product = q.get_by_id(db, product_id)
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Продукт не найден")
    schema = ProductReadAdmin if current.is_admin else ProductReadUser
    return schema.model_validate(product)


@router.post(
    "",
    response_model=ProductReadAdmin,
    status_code=status.HTTP_201_CREATED,
    summary="Создать продукт (администратор)",
    dependencies=[Depends(require_admin)],
)
def create_product(payload: ProductCreate, db: Session = Depends(get_db)):
    _check_refs(db, payload.model_dump())
    product = base.create(db, Product, payload.model_dump())
    db.commit()
    return q.get_by_id(db, product.id)


@router.put(
    "/{product_id}",
    response_model=ProductReadAdmin,
    summary="Изменить продукт (администратор)",
    dependencies=[Depends(require_admin)],
)
def update_product(
    product_id: int, payload: ProductUpdate, db: Session = Depends(get_db)
):
    product = q.get_by_id(db, product_id)
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Продукт не найден")
    data = payload.model_dump(exclude_unset=True)
    _check_refs(db, data)
    base.update(db, product, data)
    db.commit()
    return q.get_by_id(db, product_id)


@router.delete(
    "/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Удалить продукт (администратор)",
    dependencies=[Depends(require_admin)],
)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product = q.get_by_id(db, product_id)
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Продукт не найден")
    base.delete(db, product)
    db.commit()
    return None
