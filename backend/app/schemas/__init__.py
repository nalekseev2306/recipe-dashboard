from app.schemas.auth import Token, UserRead, UserRegister
from app.schemas.dish import DishCreate, DishRead, DishUpdate, DishWithRecipes
from app.schemas.product import (
    ProductCreate,
    ProductReadAdmin,
    ProductReadUser,
    ProductUpdate,
)
from app.schemas.recipe import (
    RecipeCreate,
    RecipeIngredientCreate,
    RecipeIngredientRead,
    RecipeIngredientUpdate,
    RecipeRead,
    RecipeShort,
    RecipeUpdate,
)
from app.schemas.reference import (
    CountryCreate,
    CountryRead,
    CountryUpdate,
    ReferenceCreate,
    ReferenceRead,
    ReferenceUpdate,
)
from app.schemas.reports import (
    CountryDishesReport,
    DishSearchItem,
    RecipeCaloriesItem,
    RecipeCaloriesReport,
    RecipeProductsItem,
)
from app.schemas.search import RecipeProductSearchItem

__all__ = [
    "UserRegister",
    "UserRead",
    "Token",
    "DishCreate",
    "DishRead",
    "DishUpdate",
    "DishWithRecipes",
    "ProductCreate",
    "ProductReadAdmin",
    "ProductReadUser",
    "ProductUpdate",
    "RecipeCreate",
    "RecipeIngredientCreate",
    "RecipeIngredientRead",
    "RecipeIngredientUpdate",
    "RecipeRead",
    "RecipeShort",
    "RecipeUpdate",
    "ReferenceCreate",
    "ReferenceRead",
    "ReferenceUpdate",
    "CountryCreate",
    "CountryRead",
    "CountryUpdate",
    "RecipeCaloriesReport",
    "CountryDishesReport",
    "RecipeCaloriesItem",
    "DishSearchItem",
    "RecipeProductsItem",
    "RecipeProductSearchItem",
]
