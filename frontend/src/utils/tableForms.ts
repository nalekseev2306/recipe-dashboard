export type FieldType = 'text' | 'textarea' | 'number' | 'select' | 'ingredients';

export interface FormField {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  optionsEndpoint?: string;
  recordPath?: string;
  placeholder?: string;
  step?: string;
  adminOnly?: boolean;
}

export interface TableFormConfig {
  fields: FormField[];
}

export const FIELD_LABELS: Record<string, string> = {
  id: 'ID',
  name: 'Название',
  title: 'Название',
  description: 'Описание',
  instructions: 'Инструкции',
  calories_per_unit: 'Калорийность на единицу',
  price_per_unit: 'Цена за единицу',
  quantity: 'Количество',
  continent: 'Континент',
  country: 'Страна',
  season: 'Сезон',
  dish_type: 'Тип блюда',
  cooking_method: 'Способ приготовления',
  product_group: 'Группа продуктов',
  unit: 'Единица измерения',
  dish: 'Блюдо',
  product: 'Продукт',
  ingredients: 'Ингредиенты',
  recipes: 'Рецепты',
  recipe: 'Рецепт',
  continents_id: 'Континент (ID)',
  product_groups_id: 'Группа продуктов (ID)',
  units_id: 'Единица измерения (ID)',
  dish_types_id: 'Тип блюда (ID)',
  countries_id: 'Страна (ID)',
  seasons_id: 'Сезон (ID)',
  dishes_id: 'Блюдо (ID)',
  cooking_methods_id: 'Способ приготовления (ID)',
  products_id: 'Продукт (ID)',
  recipes_id: 'Рецепт (ID)',
  is_admin: 'Администратор',
};

const referenceForm: TableFormConfig = {
  fields: [
    { name: 'name', label: 'Название', type: 'text', required: true },
  ],
};

export const TABLE_FORM_CONFIGS: Record<string, TableFormConfig> = {
  continents: referenceForm,
  'dish-types': referenceForm,
  seasons: referenceForm,
  'cooking-methods': referenceForm,
  'product-groups': referenceForm,
  units: referenceForm,

  countries: {
    fields: [
      { name: 'name', label: 'Название', type: 'text', required: true },
      {
        name: 'continents_id',
        label: 'Континент',
        type: 'select',
        required: true,
        optionsEndpoint: '/refs/continents',
        recordPath: 'continent.id',
      },
    ],
  },

  products: {
    fields: [
      { name: 'name', label: 'Название', type: 'text', required: true },
      {
        name: 'calories_per_unit',
        label: 'Калорийность на единицу',
        type: 'number',
        required: true,
        step: '1',
      },
      {
        name: 'price_per_unit',
        label: 'Цена за единицу',
        type: 'number',
        required: true,
        step: '0.01',
        adminOnly: true,
      },
      {
        name: 'product_groups_id',
        label: 'Группа продуктов',
        type: 'select',
        required: true,
        optionsEndpoint: '/refs/product-groups',
        recordPath: 'product_group.id',
      },
      {
        name: 'units_id',
        label: 'Единица измерения',
        type: 'select',
        required: true,
        optionsEndpoint: '/refs/units',
        recordPath: 'unit.id',
      },
    ],
  },

  dishes: {
    fields: [
      { name: 'name', label: 'Название', type: 'text', required: true },
      { name: 'description', label: 'Описание', type: 'textarea' },
      {
        name: 'dish_types_id',
        label: 'Тип блюда',
        type: 'select',
        required: true,
        optionsEndpoint: '/refs/dish-types',
        recordPath: 'dish_type.id',
      },
      {
        name: 'countries_id',
        label: 'Страна',
        type: 'select',
        required: true,
        optionsEndpoint: '/countries',
        recordPath: 'country.id',
      },
      {
        name: 'seasons_id',
        label: 'Сезон',
        type: 'select',
        required: true,
        optionsEndpoint: '/refs/seasons',
        recordPath: 'season.id',
      },
    ],
  },

  recipes: {
    fields: [
      { name: 'title', label: 'Название рецепта', type: 'text', required: true },
      { name: 'instructions', label: 'Инструкции', type: 'textarea' },
      {
        name: 'dishes_id',
        label: 'Блюдо',
        type: 'select',
        required: true,
        optionsEndpoint: '/dishes',
        recordPath: 'dish.id',
      },
      {
        name: 'cooking_methods_id',
        label: 'Способ приготовления',
        type: 'select',
        required: true,
        optionsEndpoint: '/refs/cooking-methods',
        recordPath: 'cooking_method.id',
      },
      {
        name: 'ingredients',
        label: 'Ингредиенты',
        type: 'ingredients',
      },
    ],
  },
};
