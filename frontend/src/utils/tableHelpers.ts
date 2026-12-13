export interface ColumnDef {
  key: string;
  label: string;
  adminOnly?: boolean;
  maxWidth?: string;
}

export interface TableConfig {
  label: string;
  endpoint: string;
  columns: ColumnDef[];
}

export const TABLE_CONFIGS: Record<string, TableConfig> = {
  continents: {
    label: 'Континенты',
    endpoint: '/refs/continents',
    columns: [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Название' }],
  },
  countries: {
    label: 'Страны',
    endpoint: '/countries',
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'name', label: 'Название' },
      { key: 'continent.name', label: 'Континент' }
    ],
  },
  'dish-types': {
    label: 'Типы блюд',
    endpoint: '/refs/dish-types',
    columns: [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Название' }],
  },
  seasons: {
    label: 'Сезоны',
    endpoint: '/refs/seasons',
    columns: [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Название' }],
  },
  'cooking-methods': {
    label: 'Способы готовки',
    endpoint: '/refs/cooking-methods',
    columns: [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Название' }],
  },
  'product-groups': {
    label: 'Группы продуктов',
    endpoint: '/refs/product-groups',
    columns: [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Название' }],
  },
  units: {
    label: 'Единицы измерения',
    endpoint: '/refs/units',
    columns: [{ key: 'id', label: 'ID' }, { key: 'name', label: 'Название' }],
  },

  products: {
    label: 'Продукты',
    endpoint: '/products',
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'name', label: 'Название' },
      { key: 'calories_per_unit', label: 'Калории' },
      { key: 'price_per_unit', label: 'Цена', adminOnly: true },
      { key: 'product_group.name', label: 'Группа' },
      { key: 'unit.name', label: 'Ед. изм.' },
    ],
  },
  dishes: {
    label: 'Блюда',
    endpoint: '/dishes',
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'name', label: 'Название' },
      { key: 'description', label: 'Описание', maxWidth: 'max-w-xs' },
      { key: 'dish_type.name', label: 'Тип' },
      { key: 'country.name', label: 'Страна' },
      { key: 'season.name', label: 'Сезон' },
    ],
  },
  recipes: {
    label: 'Рецепты',
    endpoint: '/recipes',
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'title', label: 'Название' },
      { key: 'instructions', label: 'Инструкции', maxWidth: 'max-w-xs' },
      { key: 'dish.name', label: 'Блюдо' },
      { key: 'cooking_method.name', label: 'Способ' },
    ],
  },
};

export function getNestedValue(obj: any, path: string) {
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
}

export function getVisibleColumns(tableKey: string, isAdmin: boolean): ColumnDef[] {
  const config = TABLE_CONFIGS[tableKey];
  if (!config) return [];
  
  return config.columns.filter(col => !col.adminOnly || isAdmin);
}
