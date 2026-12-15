import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Database, RefreshCw, Plus } from "lucide-react";
import { authApi } from "../api/auth";
import { api } from "../api/client";
import { Pagination } from "../components/ui/Pagination";
import { RecordDetailsModal } from "../components/RecordDetailsModal";
import { RecordFormModal } from "../components/RecordFormModal";
import {
  TABLE_CONFIGS,
  getNestedValue,
  getVisibleColumns,
} from "../utils/tableHelpers";

const SINGLE_GET_TABLES = new Set(["products", "dishes", "recipes"]);

export default function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<{ email: string; is_admin: boolean } | null>(
    null,
  );

  const [activeTable, setActiveTable] = useState<string>("recipes");
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [limit, setLimit] = useState(20);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);

  const [formModal, setFormModal] = useState<{
    isOpen: boolean;
    mode: "create" | "edit";
  }>({ isOpen: false, mode: "create" });

  useEffect(() => {
    authApi
      .getMe()
      .then(setUser)
      .catch(() => {
        localStorage.removeItem("token");
        navigate("/");
      });
  }, [navigate]);

  const fetchData = useCallback(async () => {
    if (!activeTable) return;

    setIsLoading(true);
    setError("");
    try {
      const endpoint = TABLE_CONFIGS[activeTable].endpoint;
      const response = await api.get(endpoint, { params: { skip, limit } });

      const items = response.data.items || response.data;
      const totalCount =
        response.data.total !== undefined ? response.data.total : items.length;

      setData(items);
      setTotal(totalCount);
    } catch (err: any) {
      setError("Не удалось загрузить данные таблицы.");
    } finally {
      setIsLoading(false);
    }
  }, [activeTable, skip, limit]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const handleTableChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setActiveTable(e.target.value);
    setSkip(0);
    setData([]);
    setSelectedRecord(null);
  };

  const handleRowClick = async (row: any) => {
    setSelectedRecord(row);
    if (!SINGLE_GET_TABLES.has(activeTable)) return;

    setIsDetailsLoading(true);
    try {
      const endpoint = TABLE_CONFIGS[activeTable].endpoint;
      const res = await api.get(`${endpoint}/${row.id}`);
      setSelectedRecord(res.data);
    } catch {
    } finally {
      setIsDetailsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedRecord) return;
    const endpoint = TABLE_CONFIGS[activeTable].endpoint;
    await api.delete(`${endpoint}/${selectedRecord.id}`);
    setSelectedRecord(null);

    if (data.length === 1 && skip > 0) {
      setSkip(Math.max(0, skip - limit));
    } else {
      fetchData();
    }
  };

  if (!user)
    return (
      <div className="min-h-screen flex items-center justify-center">
        Загрузка профиля...
      </div>
    );

  const columns = getVisibleColumns(activeTable, user.is_admin);
  const tableConfig = TABLE_CONFIGS[activeTable];

  return (
    <div className="h-screen w-full overflow-hidden bg-slate-50 flex font-sans">
      {/* ЛЕВАЯ ПАНЕЛЬ */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col fixed inset-y-0 z-20">
        <div className="p-6 border-b border-slate-800">
          <h2 className="text-xl font-bold text-blue-400 flex items-center gap-2">
            <Database size={20} /> Рецепты
          </h2>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {/* Сюда отчеты */}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate">{user.email}</p>
              <p className="text-xs text-slate-400">
                {user.is_admin ? "Администратор" : "Пользователь"}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <LogOut size={16} /> Выйти
          </button>
        </div>
      </aside>

      {/* ОСНОВНАЯ ОБЛАСТЬ */}
      <main className="flex-1 ml-64 p-6 flex flex-col h-full overflow-hidden">
        <div className="max-w-7xl mx-auto w-full flex flex-col h-full gap-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-slate-200 shrink-0">
            <div className="flex items-center gap-4">
              <label className="text-sm font-medium text-slate-700">
                Таблица:
              </label>
              <select
                value={activeTable}
                onChange={handleTableChange}
                className="border border-slate-300 rounded-lg px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none min-w-[200px]"
              >
                {Object.entries(TABLE_CONFIGS).map(([key, config]) => (
                  <option key={key} value={key}>
                    {config.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              {user.is_admin && (
                <button
                  onClick={() =>
                    setFormModal({ isOpen: true, mode: "create" })
                  }
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  <Plus size={16} /> Создать запись
                </button>
              )}

              <button
                onClick={fetchData}
                disabled={isLoading}
                className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={isLoading ? "animate-spin" : ""}
                />{" "}
                Обновить
              </button>
            </div>
          </div>

          {/* ТАБЛИЦА */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
            {error && (
              <div className="p-4 bg-red-50 text-red-600 border-b border-red-100 text-sm shrink-0">
                {error}
              </div>
            )}

            <div className="overflow-auto flex-1 relative">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-white text-slate-700 font-medium sticky top-0 z-10 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                  <tr>
                    {columns.map((col) => (
                      <th key={col.key} className="px-6 py-4 whitespace-nowrap">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={columns.length || 1}
                        className="px-6 py-10 text-center text-slate-400"
                      >
                        Загрузка данных...
                      </td>
                    </tr>
                  ) : data.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length || 1}
                        className="px-6 py-10 text-center text-slate-400"
                      >
                        Нет данных для отображения
                      </td>
                    </tr>
                  ) : (
                    data.map((row, idx) => (
                      <tr
                        key={row.id || idx}
                        className={`hover:bg-slate-100 transition-colors ${idx % 2 === 0 ? 'bg-slate-100/50' : 'bg-white'}`}
                      >
                        {columns.map((col) => {
                          const val = getNestedValue(row, col.key);
                          return (
                            <td
                              key={col.key}
                              className={`px-6 py-3.5 whitespace-nowrap ${col.maxWidth ? `${col.maxWidth} truncate` : ""}`}
                              title={val as string}
                            >
                              {typeof val === 'boolean' ? (val ? 'Да' : 'Нет') : (val ?? '—')}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            
            {!isLoading && data.length > 0 && (
              <div className="shrink-0 border-b border-slate-200">
                <Pagination
                  total={total}
                  skip={skip}
                  limit={limit}
                  onChange={(newSkip, newLimit) => {
                    setSkip(newSkip);
                    setLimit(newLimit);
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </main>

      {/* МОДАЛКА ПРОСМОТРА ЗАПИСИ */}
      <RecordDetailsModal
        record={selectedRecord}
        loading={isDetailsLoading}
        tableLabel={tableConfig.label}
        isAdmin={user.is_admin}
        onClose={() => setSelectedRecord(null)}
        onEdit={() => {
          setFormModal({ isOpen: true, mode: "edit" });
        }}
        onDelete={handleDelete}
      />

      {/* МОДАЛКА СОЗДАНИЯ / РЕДАКТИРОВАНИЯ */}
      <RecordFormModal
        isOpen={formModal.isOpen}
        mode={formModal.mode}
        tableKey={activeTable}
        tableLabel={tableConfig.label}
        endpoint={tableConfig.endpoint}
        initialRecord={formModal.mode === "edit" ? selectedRecord : null}
        isAdmin={user.is_admin}
        onClose={() => setFormModal({ isOpen: false, mode: "create" })}
        onSuccess={() => {
          setFormModal({ isOpen: false, mode: "create" });
          setSelectedRecord(null);
          fetchData();
        }}
      />
    </div>
  );
}
