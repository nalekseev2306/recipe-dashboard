from pydantic import BaseModel, ConfigDict, Field

from app.schemas.recipe import RecipeShort
from app.schemas.reference import ReferenceRead


class DishBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=45)
    description: str | None = None
    dish_types_id: int
    countries_id: int
    seasons_id: int


class DishCreate(DishBase):
    pass


class DishUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=45)
    description: str | None = None
    dish_types_id: int | None = None
    countries_id: int | None = None
    seasons_id: int | None = None


class DishRead(DishBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    dish_type: ReferenceRead
    country: ReferenceRead
    season: ReferenceRead


class DishWithRecipes(DishRead):
    recipes: list[RecipeShort] = []
