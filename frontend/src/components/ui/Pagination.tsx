import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  total: number;
  skip: number;
  limit: number;
  onChange: (newSkip: number, newLimit: number) => void;
}

export function Pagination({ total, skip, limit, onChange }: PaginationProps) {
  const currentPage = Math.floor(skip / limit) + 1;
  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-slate-200 sm:px-6">
      <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
        <div className="text-sm text-slate-700">
          Показано <span className="font-medium">{total === 0 ? 0 : skip + 1}</span>–
          <span className="font-medium">{Math.min(skip + limit, total)}</span> из{' '}
          <span className="font-medium">{total}</span> записей
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-700">Строк на странице:</span>
            <select
              value={limit}
              onChange={(e) => onChange(0, Number(e.target.value))}
              className="border border-slate-300 rounded-md py-1 px-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex gap-1">
            <button
              onClick={() => onChange(Math.max(0, skip - limit), limit)}
              disabled={currentPage === 1}
              className="p-1.5 border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="px-3 py-1 flex items-center justify-center border border-blue-200 bg-blue-50 text-blue-700 text-sm font-medium rounded-md min-w-[2.5rem]">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => onChange(skip + limit, limit)}
              disabled={currentPage >= totalPages}
              className="p-1.5 border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
