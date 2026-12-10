from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.reference import ReferenceRead


class RecipeIngredientBase(BaseModel):
    products_id: int
    quantity: Decimal = Field(..., gt=0, max_digits=10, decimal_places=3)


class RecipeIngredientCreate(RecipeIngredientBase):
    pass


class RecipeIngredientUpdate(BaseModel):
    quantity: Decimal = Field(..., gt=0, max_digits=10, decimal_places=3)


class RecipeIngredientRead(RecipeIngredientBase):
    model_config = ConfigDict(from_attributes=True)

    product: ReferenceRead


class RecipeBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=45)
    instructions: str | None = None
    dishes_id: int
    cooking_methods_id: int


class RecipeCreate(RecipeBase):
    ingredients: list[RecipeIngredientCreate] = []


class RecipeUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=45)
    instructions: str | None = None
    dishes_id: int | None = None
    cooking_methods_id: int | None = None


class RecipeShort(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str


class RecipeRead(RecipeBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    cooking_method: ReferenceRead
    ingredients: list[RecipeIngredientRead] = []


class RecipeWithIngredients(RecipeRead):
    pass
