export interface ReportField {
  name: string;
  label: string;
  type: "text" | "number" | "select";
  location: "path" | "query";
  required?: boolean;
  placeholder?: string;
  step?: string;
  optionsEndpoint?: string;
}

export interface ReportColumn {
  key: string;
  label: string;
}

export interface ReportConfig {
  id: string;
  label: string;
  endpointTemplate: string;
  paginated: boolean;
  fields: ReportField[];
  columns: ReportColumn[];
}

export const REPORT_CONFIGS: ReportConfig[] = [
  {
    id: "recipe-total-calories",
    label: "Калорийность рецепта",
    endpointTemplate: "/reports/recipe/by-title/{recipe_title}/total-calories",
    paginated: false,
    fields: [
      {
        name: "recipe_title",
        label: "Название рецепта",
        type: "text",
        location: "path",
        required: true,
        placeholder: "Введите название рецепта",
      },
    ],
    columns: [
      { key: "recipe_id", label: "ID рецепта" },
      { key: "total_calories", label: "Суммарная калорийность" },
    ],
  },
  {
    id: "country-dishes",
    label: "Блюда страны",
    endpointTemplate: "/reports/country/{country_name}/dishes-count",
    paginated: false,
    fields: [
      {
        name: "country_name",
        label: "Название страны",
        type: "text",
        location: "path",
        required: true,
        placeholder: "Например: Россия",
      },
    ],
    columns: [
      { key: "country_name", label: "Страна" },
      { key: "dishes_count", label: "Количество блюд" },
    ],
  },
  {
    id: "recipes-by-calories",
    label: "Рецепты по калориям",
    endpointTemplate: "/reports/recipes-by-calories",
    paginated: true,
    fields: [
      {
        name: "max_calories",
        label: "Максимальная калорийность",
        type: "number",
        location: "query",
        required: false,
        step: "0.01",
        placeholder: "Оставьте пустым для всех рецептов",
      },
    ],
    columns: [
      { key: "recipe_title", label: "Рецепт" },
      { key: "total_calories", label: "Калорийность" },
    ],
  },
  {
    id: "dish-search",
    label: "Поиск блюд",
    endpointTemplate: "/reports/dish-search",
    paginated: true,
    fields: [
      {
        name: "season_id",
        label: "Сезон",
        type: "select",
        location: "query",
        optionsEndpoint: "/refs/seasons",
      },
      {
        name: "country_id",
        label: "Страна",
        type: "select",
        location: "query",
        optionsEndpoint: "/countries",
      },
      {
        name: "type_id",
        label: "Тип блюда",
        type: "select",
        location: "query",
        optionsEndpoint: "/refs/dish-types",
      },
    ],
    columns: [
      { key: "dish_name", label: "Блюдо" },
      { key: "country_name", label: "Страна" },
      { key: "season_name", label: "Сезон" },
      { key: "type_name", label: "Тип блюда" },
      { key: "recipes_count", label: "Количество рецептов" },
    ],
  },
  {
    id: "recipe-products",
    label: "Продукты рецепта",
    endpointTemplate: "/reports/recipe/by-title/{recipe_title}/products",
    paginated: false,
    fields: [
      {
        name: "recipe_title",
        label: "Название рецепта",
        type: "text",
        location: "path",
        required: true,
        placeholder: "Введите название рецепта",
      },
    ],
    columns: [
      { key: "group_name", label: "Группа продуктов" },
      { key: "total_quantity", label: "Общее количество" },
      { key: "total_cost", label: "Общая стоимость" },
    ],
  },
];
