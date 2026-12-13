export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      {/* Боковое меню (Заглушка) */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6">
          <h2 className="text-xl font-bold text-blue-400">База данных</h2>
          <p className="text-xs text-slate-400 mt-1">Управление данными</p>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          <div className="px-4 py-2 bg-slate-800 rounded-lg text-sm font-medium">Таблицы</div>
          <div className="px-4 py-2 text-slate-300 hover:bg-slate-800 rounded-lg text-sm font-medium cursor-pointer">Отчёты</div>
        </nav>
      </aside>

      {/* Основная область */}
      <main className="flex-1 p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold text-slate-800 mb-6">Добро пожаловать в систему</h1>
          
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center shadow-sm">
            <p className="text-slate-500">
              Здесь будет располагаться интерфейс для работы с базой данных.
            </p>
            <p className="text-sm text-slate-400 mt-2">
              (Следующий шаг — вывод таблиц и пагинация)
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
