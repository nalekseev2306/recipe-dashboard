from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.queries import base
from app.models import Product


def _opts():
    return (selectinload(Product.product_group), selectinload(Product.unit))


def get_by_id(db: Session, product_id: int) -> Product | None:
    return db.scalar(
        select(Product).options(*_opts()).where(Product.id == product_id)
    )


def list_paginated(db: Session, skip: int, limit: int) -> tuple[list[Product], int]:
    total = base.count(db, Product)
    items = base.list_paginated(db, Product, skip, limit, options=_opts())
    return items, total
