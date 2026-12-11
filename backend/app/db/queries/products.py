from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.queries import base
from app.models import Product


def list_products(db: Session) -> list[Product]:
    stmt = (
        select(Product)
        .options(selectinload(Product.product_group), selectinload(Product.unit))
        .order_by(Product.name)
    )
    return list(db.scalars(stmt).all())


def get_product(db: Session, product_id: int) -> Product | None:
    stmt = (
        select(Product)
        .where(Product.id == product_id)
        .options(selectinload(Product.product_group), selectinload(Product.unit))
    )
    return db.scalar(stmt)


def get_by_name(db: Session, name: str) -> Product | None:
    return db.scalar(select(Product).where(Product.name == name))


def create_product(db: Session, data: dict) -> Product:
    return base.create(db, Product, data)


def update_product(db: Session, product: Product, data: dict) -> Product:
    return base.update(db, product, data)


def delete_product(db: Session, product: Product) -> None:
    base.delete(db, product)
