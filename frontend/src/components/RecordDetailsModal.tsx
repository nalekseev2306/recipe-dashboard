import { useEffect, useState } from 'react';
import { Modal } from './ui/Modal';
import { FIELD_LABELS } from '../utils/tableForms';

interface RecordDetailsModalProps {
  record: any | null;
  loading: boolean;
  tableLabel: string;
  isAdmin: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
}

const FK_TO_RELATION: Record<string, string> = {
  continents_id: 'continent',
  product_groups_id: 'product_group',
  units_id: 'unit',
  dish_types_id: 'dish_type',
  countries_id: 'country',
  seasons_id: 'season',
  dishes_id: 'dish',
  cooking_methods_id: 'cooking_method',
  products_id: 'product',
  recipes_id: 'recipe',
};

export function RecordDetailsModal({
  record,
  loading,
  tableLabel,
  isAdmin,
  onClose,
  onEdit,
  onDelete,
}: RecordDetailsModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    setDeleteError('');
    setIsDeleting(false);
  }, [record]);

  const handleDeleteClick = async () => {
    if (!window.confirm('Вы уверены, что хотите удалить эту запись?')) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await onDelete();
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      setDeleteError(
        typeof detail === 'string'
          ? detail
          : 'Не удалось удалить запись'
      );
      setIsDeleting(false);
    }
  };

  const renderValue = (key: string, value: any) => {
    if (value === null || value === undefined || value === '') {
      return <span className="text-slate-400">—</span>;
    }
    if (typeof value === 'boolean') {
      return value ? 'Да' : 'Нет';
    }
    if (Array.isArray(value)) {
      if (key === 'ingredients' && value.length > 0) {
        return (
          <div className="mt-1 border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Продукт</th>
                  <th className="px-3 py-2 text-left font-medium">Количество</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {value.map((ing: any, index: number) => (
                  <tr key={`${ing.products_id}-${index}`}>
                    <td className="px-3 py-2">
                      {ing.product?.name ?? `Продукт №${ing.products_id}`}
                    </td>
                    <td className="px-3 py-2">{ing.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      if (key === 'recipes' && value.length > 0) {
        return (
          <div className="mt-1 border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">ID</th>
                  <th className="px-3 py-2 text-left font-medium">Название</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {value.map((rec: any, index: number) => (
                  <tr key={rec.id ?? index}>
                    <td className="px-3 py-2">{rec.id ?? '—'}</td>
                    <td className="px-3 py-2">
                      {rec.title ?? rec.name ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      return value.length === 0 ? (
        <span className="text-slate-400">Пусто</span>
      ) : (
        value.map((item, idx) => (
          <div key={idx}>{renderValue(`${key}_${idx}`, item)}</div>
        ))
      );
    }
    if (typeof value === 'object') {
      const displayName = value.name ?? value.title;
      if (displayName !== undefined) {
        return `${displayName}${
          value.id !== undefined ? ` (ID: ${value.id})` : ''
        }`;
      }
      return JSON.stringify(value);
    }
    return String(value);
  };

  const visibleEntries = record
    ? Object.entries(record).filter(([key]) => {
        const relationKey = FK_TO_RELATION[key];
        if (
          relationKey &&
          record[relationKey] !== undefined &&
          record[relationKey] !== null
        ) {
          return false;
        }
        return true;
      })
    : [];

  return (
    <Modal
      isOpen={!!record || loading}
      onClose={onClose}
      title={`Запись таблицы: ${tableLabel}`}
      maxWidth="max-w-2xl"
    >
      {loading ? (
        <div className="py-10 text-center text-slate-400">
          Загрузка данных...
        </div>
      ) : record ? (
        <div className="space-y-4">
          {deleteError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">
              {deleteError}
            </div>
          )}

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
            {visibleEntries.map(([key, value]) => (
              <div
                key={key}
                className="grid grid-cols-3 gap-4 px-4 py-3 text-sm"
              >
                <div className="font-medium text-slate-500">
                  {FIELD_LABELS[key] || key}
                </div>
                <div className="col-span-2 text-slate-800 break-words">
                  {renderValue(key, value)}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Закрыть
            </button>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={onEdit}
                  disabled={isDeleting}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
                >
                  Редактировать
                </button>
                <button
                  type="button"
                  onClick={handleDeleteClick}
                  disabled={isDeleting}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
                >
                  {isDeleting ? 'Удаление...' : 'Удалить'}
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
