import { createElement } from "react";
import { FileJson, FileSpreadsheet, FileText, Table2 } from "lucide-react";

const EXPORT_OPTIONS = [
  {
    format: "pdf",
    label: "PDF",
    icon: FileText,
    className:
      "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
  },
  {
    format: "excel",
    label: "Excel",
    icon: FileSpreadsheet,
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
  },
  {
    format: "csv",
    label: "CSV",
    icon: Table2,
    className: "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100",
  },
  {
    format: "json",
    label: "JSON",
    icon: FileJson,
    className:
      "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100",
  },
];

export default function ReportExportButtons({
  onExport,
  disabled = false,
  busyFormat = "",
  className = "",
}) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400">
        Export
      </span>
      {EXPORT_OPTIONS.map(({ format, label, icon: Icon, className: tone }) => (
        <button
          key={format}
          type="button"
          onClick={() => onExport?.(format)}
          disabled={disabled || Boolean(busyFormat)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${tone}`}
        >
          {createElement(Icon, {
            className: `h-3.5 w-3.5 ${busyFormat === format ? "animate-pulse" : ""}`,
          })}
          {busyFormat === format ? "Exporting..." : label}
        </button>
      ))}
    </div>
  );
}
