from app.schemas.auth import UserRegister, UserRead, Token
from app.schemas.dish import DishCreate, DishRead, DishUpdate, DishWithRecipes
from app.schemas.product import (
    ProductCreate, ProductReadAdmin, ProductReadUser, ProductUpdate,
)
from app.schemas.recipe import (
    RecipeCreate, RecipeIngredientCreate, RecipeIngredientRead,
    RecipeIngredientUpdate, RecipeRead, RecipeShort, RecipeUpdate,
)
from app.schemas.reference import (
    ReferenceCreate, ReferenceRead, ReferenceUpdate,
    CountryCreate,CountryRead, CountryUpdate,
)
from app.schemas.reports import (
    RecipeCaloriesReport, CountryDishesReport, RecipeCaloriesItem,
    DishSearchItem, RecipeProductsItem,
)
from app.schemas.search import RecipeProductSearchItem

__all__ = [
    "UserRegister", "UserRead", "Token",
    "DishCreate", "DishRead", "DishUpdate", "DishWithRecipes",
    "ProductCreate", "ProductReadAdmin", "ProductReadUser", "ProductUpdate",
    "RecipeCreate", "RecipeIngredientCreate", "RecipeIngredientRead",
    "RecipeIngredientUpdate", "RecipeRead", "RecipeShort", "RecipeUpdate",
    "ReferenceCreate", "ReferenceRead", "ReferenceUpdate", "CountryCreate",
    "CountryRead", "CountryUpdate",
    "RecipeCaloriesReport", "CountryDishesReport", "RecipeCaloriesItem",
    "DishSearchItem", "RecipeProductsItem",
    "RecipeProductSearchItem",
]
