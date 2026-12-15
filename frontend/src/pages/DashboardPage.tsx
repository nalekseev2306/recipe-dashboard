import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  LogOut,
  Database,
  RefreshCw,
  Plus,
  BarChart3,
  Flame,
  Globe,
  Search,
  Package,
} from "lucide-react";
import { authApi } from "../api/auth";
import { api } from "../api/client";
import { Pagination } from "../components/ui/Pagination";
import { RecordDetailsModal } from "../components/RecordDetailsModal";
import { RecordFormModal } from "../components/RecordFormModal";
import { ReportParamsModal } from "../components/ReportParamsModal";
import {
  TABLE_CONFIGS,
  getNestedValue,
  getVisibleColumns,
} from "../utils/tableHelpers";
import { REPORT_CONFIGS, type ReportConfig } from "../utils/reportConfig";

const SINGLE_GET_TABLES = new Set(["products", "dishes", "recipes"]);

const REPORT_ICONS: Record<string, typeof BarChart3> = {
  "recipe-total-calories": Flame,
  "country-dishes": Globe,
  "recipes-by-calories": BarChart3,
  "dish-search": Search,
  "recipe-products": Package,
};

const SEARCH_COLUMNS = [
  { key: "recipe_id", label: "ID рецепта" },
  { key: "recipe_title", label: "Рецепт" },
  { key: "dish_name", label: "Блюдо" },
  { key: "cooking_method_name", label: "Способ приготовления" },
  { key: "product_name", label: "Продукт" },
  { key: "quantity", label: "Количество" },
];

interface ActiveReportState {
  config: ReportConfig;
  params: Record<string, string>;
}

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

  const [pendingReport, setPendingReport] = useState<ReportConfig | null>(null);
  const [activeReport, setActiveReport] = useState<ActiveReportState | null>(
    null,
  );
  const [reportData, setReportData] = useState<any[]>([]);
  const [reportTotal, setReportTotal] = useState(0);
  const [reportSkip, setReportSkip] = useState(0);
  const [reportLimit, setReportLimit] = useState(20);
  const [isReportLoading, setIsReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  const [isSearchView, setIsSearchView] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [appliedSearchQuery, setAppliedSearchQuery] = useState("");
  const [searchData, setSearchData] = useState<any[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searchSkip, setSearchSkip] = useState(0);
  const [searchLimit, setSearchLimit] = useState(20);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [formModal, setFormModal] = useState<{
    isOpen: boolean;
    mode: "create" | "edit";
  }>({ isOpen: false, mode: "create" });

  const detailsRequestRef = useRef(0);
  const tableRequestRef = useRef(0);
  const searchRequestRef = useRef(0);
  const reportRequestRef = useRef(0);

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

    const reqId = ++tableRequestRef.current;
    setIsLoading(true);
    setError("");
    try {
      const endpoint = TABLE_CONFIGS[activeTable].endpoint;
      const response = await api.get(endpoint, { params: { skip, limit } });

      if (tableRequestRef.current !== reqId) return;

      const items = response.data.items || response.data;
      const totalCount =
        response.data.total !== undefined ? response.data.total : items.length;

      setData(items);
      setTotal(totalCount);
    } catch {
      if (tableRequestRef.current === reqId) {
        setError("Не удалось загрузить данные таблицы.");
      }
    } finally {
      if (tableRequestRef.current === reqId) {
        setIsLoading(false);
      }
    }
  }, [activeTable, skip, limit]);

  useEffect(() => {
    if (!activeReport && !isSearchView) {
      fetchData();
    }
  }, [fetchData, activeReport, isSearchView]);

  const fetchReport = useCallback(async () => {
    if (!activeReport) return;

    const { config, params } = activeReport;
    const reqId = ++reportRequestRef.current;
    setIsReportLoading(true);
    setReportError("");

    try {
      let url = config.endpointTemplate;
      const queryParams: Record<string, any> = {};

      config.fields.forEach((field) => {
        const val = params[field.name];
        if (field.location === "path") {
          url = url.replace(`{${field.name}}`, encodeURIComponent(val ?? ""));
        } else if (val !== "" && val !== undefined && val !== null) {
          queryParams[field.name] = val;
        }
      });

      if (config.paginated) {
        queryParams.skip = reportSkip;
        queryParams.limit = reportLimit;
      }

      const res = await api.get(url, { params: queryParams });

      if (reportRequestRef.current !== reqId) return;

      if (config.paginated) {
        setReportData(res.data.items || []);
        setReportTotal(res.data.total ?? 0);
      } else {
        const items = Array.isArray(res.data) ? res.data : [res.data];
        setReportData(items);
        setReportTotal(items.length);
      }
    } catch (err: any) {
      if (reportRequestRef.current === reqId) {
        const detail = err?.response?.data?.detail;
        setReportError(
          typeof detail === "string"
            ? detail
            : "Не удалось сформировать отчёт.",
        );
        setReportData([]);
        setReportTotal(0);
      }
    } finally {
      if (reportRequestRef.current === reqId) {
        setIsReportLoading(false);
      }
    }
  }, [activeReport, reportSkip, reportLimit]);

  useEffect(() => {
    if (activeReport) {
      fetchReport();
    }
  }, [fetchReport, activeReport]);

  const executeSearch = useCallback(
    async (query: string, currentSkip: number, currentLimit: number) => {
      const trimmed = query.trim();
      if (!trimmed) {
        setSearchData([]);
        setSearchTotal(0);
        return;
      }

      const reqId = ++searchRequestRef.current;
      setIsSearchLoading(true);
      setSearchError("");
      try {
        const res = await api.get("/search", {
          params: { q: trimmed, skip: currentSkip, limit: currentLimit },
        });
        if (searchRequestRef.current !== reqId) return;
        setSearchData(res.data.items || []);
        setSearchTotal(res.data.total ?? 0);
      } catch (err: any) {
        if (searchRequestRef.current === reqId) {
          const detail = err?.response?.data?.detail;
          setSearchError(
            typeof detail === "string" ? detail : "Не удалось выполнить поиск.",
          );
          setSearchData([]);
          setSearchTotal(0);
        }
      } finally {
        if (searchRequestRef.current === reqId) {
          setIsSearchLoading(false);
        }
      }
    },
    [],
  );

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const resetSearchState = () => {
    searchRequestRef.current++;
    setIsSearchView(false);
    setSearchData([]);
    setSearchTotal(0);
    setSearchSkip(0);
    setSearchError("");
    setIsSearchLoading(false);
    setAppliedSearchQuery("");
  };

  const handleTableChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setActiveTable(e.target.value);
    setSkip(0);
    setData([]);
    setTotal(0);
    tableRequestRef.current++;
    detailsRequestRef.current++;
    setSelectedRecord(null);
    setFormModal({ isOpen: false, mode: "create" });
    setActiveReport(null);
    setReportData([]);
    setReportTotal(0);
    reportRequestRef.current++;
    resetSearchState();
  };

  const handleReportButtonClick = (config: ReportConfig) => {
    resetSearchState();
    setPendingReport(config);
  };

  const handleReportSubmit = (params: Record<string, string>) => {
    if (!pendingReport) return;
    setPendingReport(null);
    resetSearchState();
    setActiveReport({ config: pendingReport, params });
    setReportSkip(0);
    setReportLimit(20);
    setReportData([]);
    setReportTotal(0);
  };

  const handleSearchButtonClick = () => {
    setActiveReport(null);
    setReportData([]);
    setReportTotal(0);
    reportRequestRef.current++;
    resetSearchState();
    setIsSearchView(true);
  };

  const handleSearchSubmit = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchError("Введите название продукта для поиска.");
      setSearchData([]);
      setSearchTotal(0);
      return;
    }
    setAppliedSearchQuery(trimmed);
    setSearchSkip(0);
    executeSearch(trimmed, 0, searchLimit);
  };

  const handleCloseSearch = () => {
    resetSearchState();
  };

  const handleRowClick = async (row: any) => {
    if (activeReport || isSearchView) return;

    const reqId = ++detailsRequestRef.current;
    setSelectedRecord(row);

    if (!SINGLE_GET_TABLES.has(activeTable)) return;

    try {
      const endpoint = TABLE_CONFIGS[activeTable].endpoint;
      const res = await api.get(`${endpoint}/${row.id}`);
      if (detailsRequestRef.current === reqId) {
        setSelectedRecord(res.data);
      }
    } catch {
      // оставляем данные строки
    }
  };

  const handleCloseDetails = () => {
    detailsRequestRef.current++;
    setSelectedRecord(null);
  };

  const handleDelete = async () => {
    if (!selectedRecord) return;
    const endpoint = TABLE_CONFIGS[activeTable].endpoint;
    await api.delete(`${endpoint}/${selectedRecord.id}`);
    handleCloseDetails();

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

  const tableColumns = getVisibleColumns(activeTable, user.is_admin);
  const tableConfig = TABLE_CONFIGS[activeTable];
  const isReportView = !!activeReport;
  const isCustomView = isReportView || isSearchView;

  const canEdit =
    user.is_admin || activeTable === "dishes" || activeTable === "recipes";

  const currentColumns = isSearchView
    ? SEARCH_COLUMNS
    : isReportView
      ? activeReport.config.columns
      : tableColumns;

  const currentRows = isSearchView
    ? searchData
    : isReportView
      ? reportData
      : data;

  const currentLoading = isSearchView
    ? isSearchLoading
    : isReportView
      ? isReportLoading
      : isLoading;

  const currentError = isSearchView
    ? searchError
    : isReportView
      ? reportError
      : error;

  const currentPaginated = isSearchView
    ? true
    : isReportView
      ? activeReport.config.paginated
      : true;

  const currentTotal = isSearchView
    ? searchTotal
    : isReportView
      ? reportTotal
      : total;

  const currentSkip = isSearchView
    ? searchSkip
    : isReportView
      ? reportSkip
      : skip;

  const currentLimit = isSearchView
    ? searchLimit
    : isReportView
      ? reportLimit
      : limit;

  const tbodyKey = isSearchView
    ? `search-${appliedSearchQuery}-${searchSkip}-${searchLimit}`
    : isReportView
      ? `report-${activeReport.config.id}-${reportSkip}-${reportLimit}`
      : `table-${activeTable}-${skip}-${limit}`;

  return (
    <div className="h-screen w-full overflow-hidden bg-slate-50 flex font-sans">
      <aside className="w-64 bg-slate-900 text-white flex flex-col fixed inset-y-0 z-20">
        <div className="p-6 border-b border-slate-800">
          <h2 className="text-xl font-bold text-blue-400 flex items-center gap-2">
            <Database size={20} /> Рецепты
          </h2>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto">
          <div className="space-y-1">
            <p className="px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Поиск
            </p>
            <button
              onClick={handleSearchButtonClick}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm rounded-lg transition-colors text-left ${
                isSearchView
                  ? "bg-blue-600 text-white font-medium"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Search size={16} className="shrink-0" />
              <span className="truncate">Поиск рецептов по продукту</span>
            </button>
          </div>

          <div className="space-y-1">
            <p className="px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Отчёты
            </p>
            {REPORT_CONFIGS.map((report) => {
              const Icon = REPORT_ICONS[report.id] || BarChart3;
              const isActive = activeReport?.config.id === report.id;
              return (
                <button
                  key={report.id}
                  onClick={() => handleReportButtonClick(report)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm rounded-lg transition-colors text-left ${
                    isActive
                      ? "bg-blue-600 text-white font-medium"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon size={16} className="shrink-0" />
                  <span className="truncate">{report.label}</span>
                </button>
              );
            })}
          </div>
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

      <main className="flex-1 ml-64 p-6 flex flex-col h-full overflow-hidden">
        <div className="max-w-7xl mx-auto w-full flex flex-col h-full gap-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-slate-200 shrink-0">
            <div className="flex items-center gap-4">
              <label className="text-sm font-medium text-slate-700">
                {isSearchView ? "Поиск:" : isReportView ? "Отчёт:" : "Таблица:"}
              </label>

              {isSearchView ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSearchSubmit();
                    }}
                    placeholder="Введите название продукта..."
                    className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none w-64"
                  />
                  <button
                    onClick={handleSearchSubmit}
                    disabled={isSearchLoading}
                    className="px-3 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
                  >
                    Найти
                  </button>
                  <button
                    onClick={handleCloseSearch}
                    className="text-sm text-blue-600 hover:underline"
                  >
                    Вернуться к таблицам
                  </button>
                </div>
              ) : isReportView ? (
                <div className="flex items-center gap-3">
                  <span className="border border-slate-200 bg-slate-50 rounded-lg px-4 py-2 text-sm font-medium">
                    {activeReport.config.label}
                  </span>
                  <button
                    onClick={() => {
                      reportRequestRef.current++;
                      setActiveReport(null);
                      setReportData([]);
                      setReportTotal(0);
                    }}
                    className="text-sm text-blue-600 hover:underline"
                  >
                    Вернуться к таблицам
                  </button>
                </div>
              ) : (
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
              )}
            </div>

            <div className="flex items-center gap-2">
              {!isCustomView && canEdit && (
                <button
                  onClick={() => setFormModal({ isOpen: true, mode: "create" })}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  <Plus size={16} /> Создать запись
                </button>
              )}

              <button
                onClick={() => {
                  if (isSearchView) {
                    if (appliedSearchQuery.trim()) {
                      executeSearch(
                        appliedSearchQuery,
                        searchSkip,
                        searchLimit,
                      );
                    }
                  } else if (isReportView) {
                    fetchReport();
                  } else {
                    fetchData();
                  }
                }}
                disabled={currentLoading}
                className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={currentLoading ? "animate-spin" : ""}
                />{" "}
                Обновить
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
            {currentError && (
              <div className="p-4 bg-red-50 text-red-600 border-b border-red-100 text-sm shrink-0">
                {currentError}
              </div>
            )}

            <div className="overflow-auto flex-1 relative">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-white text-slate-700 font-medium sticky top-0 z-10 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                  <tr>
                    {currentColumns.map((col) => (
                      <th key={col.key} className="px-6 py-4 whitespace-nowrap">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody key={tbodyKey} className="divide-y divide-slate-100">
                  {currentLoading ? (
                    <tr>
                      <td
                        colSpan={currentColumns.length || 1}
                        className="px-6 py-10 text-center text-slate-400"
                      >
                        {isSearchView
                          ? "Выполнение поиска..."
                          : isReportView
                            ? "Формирование отчёта..."
                            : "Загрузка данных..."}
                      </td>
                    </tr>
                  ) : currentRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={currentColumns.length || 1}
                        className="px-6 py-10 text-center text-slate-400"
                      >
                        {isSearchView && !appliedSearchQuery
                          ? "Введите запрос и нажмите «Найти»"
                          : "Нет данных для отображения"}
                      </td>
                    </tr>
                  ) : (
                    currentRows.map((row, idx) => (
                      <tr
                        key={
                          isSearchView
                            ? `search-${row.recipe_id ?? ""}-${row.product_name ?? ""}-${idx}`
                            : (row.id ?? idx)
                        }
                        onClick={() => handleRowClick(row)}
                        className={`transition-colors ${
                          !isCustomView ? "cursor-pointer" : ""
                        } hover:bg-slate-100 ${
                          idx % 2 === 0 ? "bg-slate-100/50" : "bg-white"
                        }`}
                      >
                        {currentColumns.map((col) => {
                          const val = getNestedValue(row, col.key);
                          return (
                            <td
                              key={col.key}
                              className={`px-6 py-3.5 whitespace-nowrap ${
                                "maxWidth" in col && col.maxWidth
                                  ? `${col.maxWidth} truncate`
                                  : ""
                              }`}
                              title={val as string}
                            >
                              {typeof val === "boolean"
                                ? val
                                  ? "Да"
                                  : "Нет"
                                : (val ?? "—")}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {currentPaginated && !currentLoading && currentRows.length > 0 && (
              <div className="shrink-0 border-t border-slate-200">
                <Pagination
                  total={currentTotal}
                  skip={currentSkip}
                  limit={currentLimit}
                  onChange={(newSkip, newLimit) => {
                    if (isSearchView) {
                      setSearchSkip(newSkip);
                      setSearchLimit(newLimit);
                      executeSearch(appliedSearchQuery, newSkip, newLimit);
                    } else if (isReportView) {
                      setReportSkip(newSkip);
                      setReportLimit(newLimit);
                    } else {
                      setSkip(newSkip);
                      setLimit(newLimit);
                    }
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </main>

      <ReportParamsModal
        report={pendingReport}
        initialParams={activeReport?.params}
        onClose={() => setPendingReport(null)}
        onSubmit={handleReportSubmit}
      />

      {!isCustomView && selectedRecord && !formModal.isOpen && (
        <RecordDetailsModal
          record={selectedRecord}
          tableLabel={tableConfig.label}
          canEdit={canEdit}
          onClose={handleCloseDetails}
          onEdit={() => {
            setFormModal({ isOpen: true, mode: "edit" });
          }}
          onDelete={handleDelete}
        />
      )}

      {!isCustomView &&
        formModal.isOpen &&
        (formModal.mode === "create" || selectedRecord) && (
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
        )}
    </div>
  );
}
