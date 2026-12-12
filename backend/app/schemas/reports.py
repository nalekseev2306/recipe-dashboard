from decimal import Decimal

from pydantic import BaseModel


class RecipeCaloriesReport(BaseModel):
    recipe_id: int
    total_calories: Decimal


class CountryDishesReport(BaseModel):
    country_name: str
    dishes_count: int


class RecipeCaloriesItem(BaseModel):
    recipe_title: str
    total_calories: Decimal


class DishSearchItem(BaseModel):
    dish_name: str
    country_name: str
    season_name: str
    type_name: str
    recipes_count: int


class RecipeProductsItem(BaseModel):
    group_name: str
    total_quantity: Decimal
    total_cost: Decimal
