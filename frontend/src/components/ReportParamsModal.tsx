import { useEffect, useState } from "react";
import { Modal } from "./ui/Modal";
import { api } from "../api/client";
import { type ReportConfig, type ReportField } from "../utils/reportConfig";

interface ReportParamsModalProps {
  report: ReportConfig | null;
  initialParams?: Record<string, string>;
  onClose: () => void;
  onSubmit: (params: Record<string, string>) => void;
}

export function ReportParamsModal({
  report,
  initialParams,
  onClose,
  onSubmit,
}: ReportParamsModalProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [optionsMap, setOptionsMap] = useState<Record<string, any[]>>({});
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!report) return;

    setError("");
    const initial: Record<string, string> = {};
    report.fields.forEach((field) => {
      initial[field.name] =
        initialParams?.[field.name] !== undefined
          ? String(initialParams[field.name])
          : "";
    });
    setValues(initial);

    const loadOptions = async () => {
      const selectFields = report.fields.filter(
        (f) => f.type === "select" && f.optionsEndpoint,
      );
      if (selectFields.length === 0) {
        setOptionsMap({});
        return;
      }

      setIsLoadingOptions(true);
      try {
        const uniqueEndpoints = Array.from(
          new Set(selectFields.map((f) => f.optionsEndpoint as string)),
        );
        const loaded: Record<string, any[]> = {};
        await Promise.all(
          uniqueEndpoints.map(async (ep) => {
            const res = await api.get(ep, { params: { limit: 100 } });
            loaded[ep] = res.data.items || res.data || [];
          }),
        );
        setOptionsMap(loaded);
      } catch {
        setError("Не удалось загрузить справочники для параметров отчёта");
      } finally {
        setIsLoadingOptions(false);
      }
    };

    loadOptions();
  }, [report, initialParams]);

  if (!report) return null;

  const handleChange = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    for (const field of report.fields) {
      if (field.required && !values[field.name]?.trim()) {
        setError(`Заполните обязательное поле: «${field.label}»`);
        return;
      }
    }

    onSubmit(values);
  };

  const renderField = (field: ReportField) => {
    if (field.type === "select") {
      const options = optionsMap[field.optionsEndpoint || ""] || [];
      return (
        <select
          value={values[field.name] ?? ""}
          onChange={(e) => handleChange(field.name, e.target.value)}
          className="w-full border border-line bg-surface text-ink rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-accent focus:border-accent outline-none"
        >
          <option value="">
            {field.required ? "Выберите значение" : "Не выбрано (все)"}
          </option>
          {options.map((opt: any) => (
            <option key={opt.id} value={opt.id}>
              {opt.name ?? opt.title}
            </option>
          ))}
        </select>
      );
    }

    return (
      <input
        type={field.type === "number" ? "number" : "text"}
        step={field.step}
        required={field.required}
        placeholder={field.placeholder}
        value={values[field.name] ?? ""}
        onChange={(e) => handleChange(field.name, e.target.value)}
        className="w-full border border-line bg-surface text-ink rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-accent focus:border-accent outline-none"
      />
    );
  };

  return (
    <Modal
      isOpen={!!report}
      onClose={onClose}
      title={`Параметры отчёта: ${report.label}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-danger-soft border border-danger/20 text-danger text-sm rounded-lg">
            {error}
          </div>
        )}

        {isLoadingOptions ? (
          <div className="py-6 text-center text-muted">
            Загрузка параметров...
          </div>
        ) : (
          <div className="space-y-4">
            {report.fields.map((field) => (
              <div key={field.name}>
                <label className="block text-sm font-medium text-ink mb-1">
                  {field.label}
                  {field.required ? (
                    <span className="text-danger ml-0.5">*</span>
                  ) : (
                    <span className="text-muted ml-1 text-xs font-normal">
                      (необязательно)
                    </span>
                  )}
                </label>
                {renderField(field)}
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-ink bg-surface border border-line rounded-lg hover:bg-canvas transition-colors"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={isLoadingOptions}
            className="px-4 py-2 text-sm font-medium text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors disabled:opacity-50"
          >
            Сформировать
          </button>
        </div>
      </form>
    </Modal>
  );
}
