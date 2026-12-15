import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  total: number;
  skip: number;
  limit: number;
  onChange: (newSkip: number, newLimit: number) => void;
}

export function Pagination({ total, skip, limit, onChange }: PaginationProps) {
  const currentPage = Math.floor(skip / limit) + 1;
  const totalPages = Math.ceil(total / limit) || 1;

  const [pageInput, setPageInput] = useState(currentPage.toString());

  useEffect(() => {
    setPageInput(currentPage.toString());
  }, [currentPage]);

  const goToPage = (page: number) => {
    const targetPage = Math.max(1, Math.min(page, totalPages));
    onChange((targetPage - 1) * limit, limit);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageInput(e.target.value);
  };

  const handleInputSubmit = () => {
    const page = parseInt(pageInput, 10);
    if (!isNaN(page)) {
      goToPage(page);
    } else {
      setPageInput(currentPage.toString());
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 bg-surface border-t border-line gap-4 sm:px-6">

      <div className="text-sm text-muted w-full sm:w-auto text-center sm:text-left">
        Показано <span className="font-medium text-ink">{total === 0 ? 0 : skip + 1}</span>–
        <span className="font-medium text-ink">{Math.min(skip + limit, total)}</span> из{' '}
        <span className="font-medium text-ink">{total}</span> записей
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">

        {/* Выбор количества строк */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted hidden sm:inline">Строк на странице:</span>
          <select
            value={limit}
            onChange={(e) => onChange(0, Number(e.target.value))}
            className="border border-line bg-surface text-ink rounded-md py-1.5 px-2 text-sm focus:ring-2 focus:ring-accent focus:border-accent outline-none"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>

        {/* Кнопки навигации */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => goToPage(1)}
            disabled={currentPage === 1}
            className="p-1.5 border border-line text-ink rounded-md hover:bg-canvas disabled:opacity-50 disabled:cursor-not-allowed hidden sm:block"
            title="В начало"
          >
            <ChevronsLeft size={18} />
          </button>

          <button
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-1.5 border border-line text-ink rounded-md hover:bg-canvas disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={18} />
          </button>

          {/* Инпут для ввода страницы */}
          <div className="flex items-center gap-1 px-2">
            <input
              type="text"
              value={pageInput}
              onChange={handleInputChange}
              onBlur={handleInputSubmit}
              onKeyDown={(e) => e.key === 'Enter' && handleInputSubmit()}
              className="w-12 text-center border border-line bg-surface text-ink rounded-md py-1.5 text-sm focus:ring-2 focus:ring-accent focus:border-accent outline-none"
            />
            <span className="text-sm text-muted">из {totalPages}</span>
          </div>

          <button
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="p-1.5 border border-line text-ink rounded-md hover:bg-canvas disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight size={18} />
          </button>

          <button
            onClick={() => goToPage(totalPages)}
            disabled={currentPage >= totalPages}
            className="p-1.5 border border-line text-ink rounded-md hover:bg-canvas disabled:opacity-50 disabled:cursor-not-allowed hidden sm:block"
            title="В конец"
          >
            <ChevronsRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
