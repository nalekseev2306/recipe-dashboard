from decimal import Decimal

from sqlalchemy import ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


class Continent(Base):
    __tablename__ = "continents"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(45), unique=True)

    countries: Mapped[list["Country"]] = relationship(back_populates="continent")


class Country(Base):
    __tablename__ = "countries"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(45), unique=True)
    continents_id: Mapped[int] = mapped_column(ForeignKey("continents.id"))

    continent: Mapped["Continent"] = relationship(back_populates="countries")
    dishes: Mapped[list["Dish"]] = relationship(back_populates="country")


class DishType(Base):
    __tablename__ = "dish_types"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(45), unique=True)

    dishes: Mapped[list["Dish"]] = relationship(back_populates="dish_type")


class Season(Base):
    __tablename__ = "seasons"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(45), unique=True)

    dishes: Mapped[list["Dish"]] = relationship(back_populates="season")


class Dish(Base):
    __tablename__ = "dishes"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(45), unique=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    dish_types_id: Mapped[int] = mapped_column(ForeignKey("dish_types.id"))
    countries_id: Mapped[int] = mapped_column(ForeignKey("countries.id"))
    seasons_id: Mapped[int] = mapped_column(ForeignKey("seasons.id"))

    dish_type: Mapped[DishType] = relationship(back_populates="dishes")
    country: Mapped[Country] = relationship(back_populates="dishes")
    season: Mapped[Season] = relationship(back_populates="dishes")
    recipes: Mapped[list["Recipe"]] = relationship(
        back_populates="dish", cascade="all, delete-orphan"
    )


class CookingMethod(Base):
    __tablename__ = "cooking_methods"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(45), unique=True)

    recipes: Mapped[list["Recipe"]] = relationship(back_populates="cooking_method")


class Recipe(Base):
    __tablename__ = "recipes"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(45))
    instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    dishes_id: Mapped[int] = mapped_column(ForeignKey("dishes.id", ondelete="CASCADE"))
    cooking_methods_id: Mapped[int] = mapped_column(ForeignKey("cooking_methods.id"))

    dish: Mapped[Dish] = relationship(back_populates="recipes")
    cooking_method: Mapped["CookingMethod"] = relationship(back_populates="recipes")
    ingredients: Mapped[list["RecipeIngredient"]] = relationship(
        back_populates="recipe", cascade="all, delete-orphan"
    )


class ProductGroup(Base):
    __tablename__ = "product_groups"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(45), unique=True)

    products: Mapped[list["Product"]] = relationship(back_populates="product_group")


class Unit(Base):
    __tablename__ = "units"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(45), unique=True)

    products: Mapped[list["Product"]] = relationship(back_populates="unit")


class Product(Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(45), unique=True)
    calories_per_unit: Mapped[int] = mapped_column(Integer)
    price_per_unit: Mapped[Decimal] = mapped_column(Numeric(precision=10, scale=2))
    product_groups_id: Mapped[int] = mapped_column(ForeignKey("product_groups.id"))
    units_id: Mapped[int] = mapped_column(ForeignKey("units.id"))

    product_group: Mapped["ProductGroup"] = relationship(back_populates="products")
    unit: Mapped["Unit"] = relationship(back_populates="products")
    recipe_ingredients: Mapped[list["RecipeIngredient"]] = relationship(
        back_populates="product"
    )


class RecipeIngredient(Base):
    __tablename__ = "recipe_ingredients"

    products_id: Mapped[int] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), primary_key=True
    )
    recipes_id: Mapped[int] = mapped_column(
        ForeignKey("recipes.id", ondelete="CASCADE"), primary_key=True
    )
    quantity: Mapped[Decimal] = mapped_column(Numeric(10, 3))

    product: Mapped["Product"] = relationship(back_populates="recipe_ingredients")
    recipe: Mapped["Recipe"] = relationship(back_populates="ingredients")
