import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from './ui/Modal';
import { api } from '../api/client';
import {
  type FormField,
  TABLE_FORM_CONFIGS,
//   FIELD_LABELS,
} from '../utils/tableForms';

interface RecordFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  tableKey: string;
  tableLabel: string;
  endpoint: string;
  initialRecord?: any | null;
  isAdmin: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface IngredientRow {
  products_id: string;
  quantity: string;
}

function getInitialValue(record: any, field: FormField): any {
  if (!record) return '';
  if (record[field.name] !== undefined && record[field.name] !== null) {
    return record[field.name];
  }
  if (field.recordPath) {
    const parts = field.recordPath.split('.');
    const val = parts.reduce((acc, part) => acc?.[part], record);
    if (val !== undefined && val !== null) return val;
  }
  return '';
}

export function RecordFormModal({
  isOpen,
  mode,
  tableKey,
  tableLabel,
  endpoint,
  initialRecord,
  isAdmin,
  onClose,
  onSuccess,
}: RecordFormModalProps) {
  const config = TABLE_FORM_CONFIGS[tableKey];
  const fields = (config?.fields || []).filter(
    (f) => !f.adminOnly || isAdmin
  );

  const [values, setValues] = useState<Record<string, any>>({});
  const [ingredients, setIngredients] = useState<IngredientRow[]>([]);
  const [optionsMap, setOptionsMap] = useState<Record<string, any[]>>({});
  const [productsOptions, setProductsOptions] = useState<any[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Инициализация значений и загрузка опций для select
  useEffect(() => {
    if (!isOpen || !config) return;

    setError('');
    const initial: Record<string, any> = {};
    fields.forEach((field) => {
      const val = getInitialValue(initialRecord, field);
      initial[field.name] = val === null || val === undefined ? '' : String(val);
    });
    setValues(initial);

    if (tableKey === 'recipes') {
      const initialIngredients: IngredientRow[] = (
        initialRecord?.ingredients || []
      ).map((ing: any) => ({
        products_id: String(ing.products_id),
        quantity: String(ing.quantity),
      }));
      setIngredients(
        initialIngredients.length > 0
          ? initialIngredients
          : [{ products_id: '', quantity: '' }]
      );
    } else {
      setIngredients([]);
    }

    // Загружаем справочники для select-полей
    const loadOptions = async () => {
      setIsLoadingOptions(true);
      try {
        const uniqueEndpoints = Array.from(
          new Set(
            fields
              .filter((f) => f.type === 'select' && f.optionsEndpoint)
              .map((f) => f.optionsEndpoint as string)
          )
        );
        const loaded: Record<string, any[]> = {};
        await Promise.all(
          uniqueEndpoints.map(async (ep) => {
            const res = await api.get(ep, { params: { limit: 100 } });
            loaded[ep] = res.data.items || res.data || [];
          })
        );
        setOptionsMap(loaded);

        if (tableKey === 'recipes') {
          const prodRes = await api.get('/products', { params: { limit: 100 } });
          setProductsOptions(prodRes.data.items || prodRes.data || []);
        }
      } catch (err) {
        setError('Не удалось загрузить варианты для выпадающих списков');
      } finally {
        setIsLoadingOptions(false);
      }
    };

    loadOptions();
  }, [isOpen, tableKey, initialRecord]);

  if (!config) return null;

  const handleChange = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const addIngredientRow = () => {
    setIngredients((prev) => [...prev, { products_id: '', quantity: '' }]);
  };

  const removeIngredientRow = (index: number) => {
    setIngredients((prev) => prev.filter((_, i) => i !== index));
  };

  const updateIngredient = (
    index: number,
    key: 'products_id' | 'quantity',
    value: string
  ) => {
    setIngredients((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [key]: value } : row))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const payload: Record<string, any> = {};

      for (const field of fields) {
        if (field.type === 'ingredients') continue;
        const raw = values[field.name];
        if (field.type === 'number') {
          if (raw === '' || raw === undefined) {
            payload[field.name] = null;
          } else {
            payload[field.name] = Number(raw);
          }
        } else if (field.type === 'select') {
          payload[field.name] = raw ? Number(raw) : null;
        } else {
          payload[field.name] = raw === '' ? null : raw;
        }
      }

      // Для рецептов добавляем ингредиенты только при создании
      if (tableKey === 'recipes' && mode === 'create') {
        const preparedIngredients = ingredients
          .filter((i) => i.products_id !== '' && i.quantity !== '')
          .map((i) => ({
            products_id: Number(i.products_id),
            quantity: Number(i.quantity),
          }));

        const ids = preparedIngredients.map((i) => i.products_id);
        if (new Set(ids).size !== ids.length) {
          throw new Error('Продукты в ингредиентах не должны повторяться');
        }
        payload.ingredients = preparedIngredients;
      }

      if (mode === 'create') {
        await api.post(endpoint, payload);
      } else {
        if (!initialRecord?.id) throw new Error('Не указан ID записи');
        await api.put(`${endpoint}/${initialRecord.id}`, payload);

        // Для рецепта обновляем ингредиенты через отдельные эндпоинты
        if (tableKey === 'recipes') {
          const recipeId = initialRecord.id;
          const oldList: any[] = initialRecord.ingredients || [];
          const oldMap = new Map<number, number>(
            oldList.map((i) => [Number(i.products_id), Number(i.quantity)])
          );

          const newList = ingredients
            .filter((i) => i.products_id !== '' && i.quantity !== '')
            .map((i) => ({
              products_id: Number(i.products_id),
              quantity: Number(i.quantity),
            }));

          const newIds = newList.map((i) => i.products_id);
          if (new Set(newIds).size !== newIds.length) {
            throw new Error('Продукты в ингредиентах не должны повторяться');
          }

          const newMap = new Map<number, number>(
            newList.map((i) => [i.products_id, i.quantity])
          );

          // Добавляем новые или обновляем изменённые
          for (const item of newList) {
            const oldQty = oldMap.get(item.products_id);
            if (oldQty === undefined) {
              await api.post(`/recipes/${recipeId}/ingredients`, item);
            } else if (oldQty !== item.quantity) {
              await api.put(
                `/recipes/${recipeId}/ingredients/${item.products_id}`,
                { quantity: item.quantity }
              );
            }
          }

          // Удаляем те, что были удалены из формы
          for (const [oldProductId] of oldMap.entries()) {
            if (!newMap.has(oldProductId)) {
              await api.delete(
                `/recipes/${recipeId}/ingredients/${oldProductId}`
              );
            }
          }
        }
      }

      onSuccess();
    } catch (err: any) {
      if (err instanceof Error && !err.cause) {
        setError(err.message);
      } else {
        const detail = err?.response?.data?.detail;
        if (typeof detail === 'string') {
          setError(detail);
        } else if (Array.isArray(detail)) {
          setError(
            detail
              .map((d: any) => d.msg || JSON.stringify(d))
              .join('; ')
          );
        } else {
          setError('Не удалось сохранить запись');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => {} : onClose}
      title={
        mode === 'create'
          ? `Создание записи: ${tableLabel}`
          : `Редактирование записи: ${tableLabel}`
      }
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">
            {error}
          </div>
        )}

        {isLoadingOptions && fields.some((f) => f.type === 'select') ? (
          <div className="py-6 text-center text-slate-400">
            Загрузка справочников...
          </div>
        ) : (
          <>
            {fields.map((field) => {
              if (field.type === 'ingredients') {
                return (
                  <div key={field.name} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-slate-700">
                        {field.label}
                      </label>
                      <button
                        type="button"
                        onClick={addIngredientRow}
                        className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                      >
                        <Plus size={14} /> Добавить ингредиент
                      </button>
                    </div>
                    <div className="space-y-2">
                      {ingredients.map((row, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <select
                            value={row.products_id}
                            onChange={(e) =>
                              updateIngredient(idx, 'products_id', e.target.value)
                            }
                            className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                          >
                            <option value="">Выберите продукт</option>
                            {productsOptions.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            step="0.001"
                            min="0.001"
                            required
                            placeholder="Кол-во"
                            value={row.quantity}
                            onChange={(e) =>
                              updateIngredient(idx, 'quantity', e.target.value)
                            }
                            className="w-28 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => removeIngredientRow(idx)}
                            className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                            title="Удалить строку"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <div key={field.name}>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {field.label}
                    {field.required && (
                      <span className="text-red-500 ml-0.5">*</span>
                    )}
                  </label>

                  {field.type === 'textarea' ? (
                    <textarea
                      required={field.required}
                      rows={4}
                      value={values[field.name] ?? ''}
                      onChange={(e) =>
                        handleChange(field.name, e.target.value)
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  ) : field.type === 'select' ? (
                    <select
                      required={field.required}
                      value={values[field.name] ?? ''}
                      onChange={(e) =>
                        handleChange(field.name, e.target.value)
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="">Выберите значение</option>
                      {(optionsMap[field.optionsEndpoint || ''] || []).map(
                        (opt: any) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.name}
                          </option>
                        )
                      )}
                    </select>
                  ) : (
                    <input
                      type={field.type === 'number' ? 'number' : 'text'}
                      step={field.step}
                      required={field.required}
                      value={values[field.name] ?? ''}
                      onChange={(e) =>
                        handleChange(field.name, e.target.value)
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  )}
                </div>
              );
            })}
          </>
        )}

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isLoadingOptions}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
          >
            {isSubmitting
              ? 'Сохранение...'
              : mode === 'create'
                ? 'Создать'
                : 'Сохранить изменения'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
