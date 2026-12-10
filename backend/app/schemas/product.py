from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.reference import ReferenceRead


class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=45)
    calories_per_unit: int = Field(..., ge=0)
    product_groups_id: int
    units_id: int


class ProductCreate(ProductBase):
    price_per_unit: Decimal = Field(..., ge=0, max_digits=10, decimal_places=2)


class ProductUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=45)
    calories_per_unit: int | None = Field(None, ge=0)
    price_per_unit: Decimal | None = Field(None, ge=0, max_digits=10, decimal_places=2)
    product_groups_id: int | None = None
    units_id: int | None = None


class ProductReadAdmin(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    price_per_unit: Decimal
    product_group: ReferenceRead
    unit: ReferenceRead


class ProductReadUser(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    calories_per_unit: int
    product_group: ReferenceRead
    unit: ReferenceRead
