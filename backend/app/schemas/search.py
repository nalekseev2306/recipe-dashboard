from decimal import Decimal

from pydantic import BaseModel


class RecipeProductSearchItem(BaseModel):
    recipe_id: int
    recipe_title: str
    dish_name: str
    cooking_method_name: str
    product_name: str
    quantity: Decimal
