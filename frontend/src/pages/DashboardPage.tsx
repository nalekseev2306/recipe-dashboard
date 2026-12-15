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

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [formModal, setFormModal] = useState<{
    isOpen: boolean;
    mode: "create" | "edit";
  }>({ isOpen: false, mode: "create" });

  const detailsRequestRef = useRef(0);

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
    } catch {
      setError("Не удалось загрузить данные таблицы.");
    } finally {
      setIsLoading(false);
    }
  }, [activeTable, skip, limit]);

  useEffect(() => {
    if (!activeReport) {
      fetchData();
    }
  }, [fetchData, activeReport]);

  const fetchReport = useCallback(async () => {
    if (!activeReport) return;

    const { config, params } = activeReport;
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

      if (config.paginated) {
        setReportData(res.data.items || []);
        setReportTotal(res.data.total ?? 0);
      } else {
        const items = Array.isArray(res.data) ? res.data : [res.data];
        setReportData(items);
        setReportTotal(items.length);
      }
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      setReportError(
        typeof detail === "string" ? detail : "Не удалось сформировать отчёт.",
      );
      setReportData([]);
      setReportTotal(0);
    } finally {
      setIsReportLoading(false);
    }
  }, [activeReport, reportSkip, reportLimit]);

  useEffect(() => {
    if (activeReport) {
      fetchReport();
    }
  }, [fetchReport, activeReport]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const handleTableChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setActiveTable(e.target.value);
    setSkip(0);
    setData([]);
    detailsRequestRef.current++;
    setSelectedRecord(null);
    setIsDetailsLoading(false);
    setFormModal({ isOpen: false, mode: "create" });
    setActiveReport(null);
    setReportData([]);
  };

  const handleReportButtonClick = (config: ReportConfig) => {
    setPendingReport(config);
  };

  const handleReportSubmit = (params: Record<string, string>) => {
    if (!pendingReport) return;
    setPendingReport(null);
    setActiveReport({ config: pendingReport, params });
    setReportSkip(0);
    setReportLimit(20);
    setReportData([]);
    setReportTotal(0);
  };

  const handleRowClick = async (row: any) => {
    if (activeReport) return;

    const reqId = ++detailsRequestRef.current;
    setSelectedRecord(row);

    if (!SINGLE_GET_TABLES.has(activeTable)) return;

    setIsDetailsLoading(true);
    try {
      const endpoint = TABLE_CONFIGS[activeTable].endpoint;
      const res = await api.get(`${endpoint}/${row.id}`);
      if (detailsRequestRef.current === reqId) {
        setSelectedRecord(res.data);
      }
    } catch {
    } finally {
      if (detailsRequestRef.current === reqId) {
        setIsDetailsLoading(false);
      }
    }
  };

  const handleCloseDetails = () => {
    detailsRequestRef.current++;
    setIsDetailsLoading(false);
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

  const currentColumns = isReportView
    ? activeReport.config.columns
    : tableColumns;

  const currentRows = isReportView ? reportData : data;
  const currentLoading = isReportView ? isReportLoading : isLoading;
  const currentError = isReportView ? reportError : error;
  const currentPaginated = isReportView ? activeReport.config.paginated : true;
  const currentTotal = isReportView ? reportTotal : total;
  const currentSkip = isReportView ? reportSkip : skip;
  const currentLimit = isReportView ? reportLimit : limit;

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
                {isReportView ? "Отчёт:" : "Таблица:"}
              </label>
              {isReportView ? (
                <div className="flex items-center gap-3">
                  <span className="border border-slate-200 bg-slate-50 rounded-lg px-4 py-2 text-sm font-medium">
                    {activeReport.config.label}
                  </span>
                  <button
                    onClick={() => {
                      setActiveReport(null);
                      setReportData([]);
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
              {!isReportView && user.is_admin && (
                <button
                  onClick={() => setFormModal({ isOpen: true, mode: "create" })}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  <Plus size={16} /> Создать запись
                </button>
              )}

              <button
                onClick={() => {
                  if (isReportView) {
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
                <tbody className="divide-y divide-slate-100">
                  {currentLoading ? (
                    <tr>
                      <td
                        colSpan={currentColumns.length || 1}
                        className="px-6 py-10 text-center text-slate-400"
                      >
                        {isReportView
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
                        Нет данных для отображения
                      </td>
                    </tr>
                  ) : (
                    currentRows.map((row, idx) => (
                      <tr
                        key={row.id || idx}
                        onClick={() => handleRowClick(row)}
                        className={`transition-colors ${
                          !isReportView ? "cursor-pointer" : ""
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
                    if (isReportView) {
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

      {!isReportView && selectedRecord && !formModal.isOpen && (
        <RecordDetailsModal
          record={selectedRecord}
          loading={isDetailsLoading}
          tableLabel={tableConfig.label}
          isAdmin={user.is_admin}
          onClose={handleCloseDetails}
          onEdit={() => {
            setFormModal({ isOpen: true, mode: "edit" });
          }}
          onDelete={handleDelete}
        />
      )}

      {!isReportView &&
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
