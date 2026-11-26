import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import ReportDataTable from "./ReportDataTable";
import ReportExportButtons from "./ReportExportButtons";
import {
  exportCsv,
  exportExcel,
  exportJson,
  exportPdf,
  timestampSuffix,
} from "./reportExport";
import BarChartComponent from "./charts/BarChartComponent";
import DonutChartComponent from "./charts/DonutChartComponent";
import PieChartComponent from "./charts/PieChartComponent";
import LineChartComponent from "./charts/LineChartComponent";
import AreaChartComponent from "./charts/AreaChartComponent";
import { fetchWithAuth } from "../../utils/api";
import { API_BASE } from "../../../config";
import { formatDateRange, formatMonth } from "./reportUtils";
import Navbar from "../../Technician/Navbar";

const chartFriendlyName = {
  "instruments-by-institution": "Instruments by Institution",
  "instrument-testing-services": "Instrument By Testing Services",
  "instruments-by-manufacture-year": "Instruments by Manufacture Year",
  "service-requests-by-status": "Service Requests by Status",
  "service-requests-trend": "Service Requests Trend",
  "technicians-by-institution": "Technicians by Institution",
  "instruments-by-faculty": "Instruments by Faculty",
  "instruments-by-department": "Instruments by Department",
  "instruments-by-condition": "Instruments by Condition",
  "instruments-by-views": "Instruments by Views",
  "technicians-by-views": "Technicians by Views",
};

const chartKind = {
  "instruments-by-institution": "bar",
  "instrument-testing-services": "donut",
  "instruments-by-manufacture-year": "area",
  "service-requests-by-status": "pie",
  "service-requests-trend": "line",
  "technicians-by-institution": "bar",
  "instruments-by-faculty": "bar",
  "instruments-by-department": "bar",
  "instruments-by-condition": "donut",
  "instruments-by-views": "bar",
  "technicians-by-views": "bar",
};

const PIE_KINDS = new Set(["pie", "donut"]);

const toChartData = (kind, rows, slug) =>
  (Array.isArray(rows) ? rows : []).map((row) => {
    const label = row.label ?? row.name ?? "Unnamed";
    const value = Number(row.value) || 0;
    const formattedLabel =
      slug === "service-requests-trend" ? formatMonth(label) : label;

    return PIE_KINDS.has(kind)
      ? { name: formattedLabel, value }
      : { label: formattedLabel, value };
  });

const toTableRows = (rows) =>
  (Array.isArray(rows) ? rows : []).map((row, index) => ({
    id: `${row.label ?? row.name ?? "chart-entry"}-${index}`,
    label: row.label ?? row.name ?? "Unnamed",
    value: Number(row.value) || 0,
  }));

function renderChart(detail, chartData) {
  const commonProps = {
    title: detail?.title ?? chartFriendlyName[detail?.slug] ?? "Chart detail",
    subtitle: detail?.subtitle ?? "Detailed data",
    data: chartData,
  };

  switch (detail?.kind) {
    case "bar":
      return (
        <BarChartComponent
          {...commonProps}
          XAxisDataKey="label"
          xAxisAngle={-90}
          xAxisHeight={110}
          xAxisTruncateAt={22}
          legendVerticalAlign="top"
          legendAlign="right"
          keys={[
            {
              dataKey: detail?.valueKey ?? "value",
              name: "Value",
              fillColor: "#f97316",
            },
          ]}
        />
      );
    case "donut":
      return <DonutChartComponent {...commonProps} />;
    case "pie":
      return <PieChartComponent {...commonProps} />;
    case "line":
      return (
        <LineChartComponent
          {...commonProps}
          XAxisDataKey="label"
          keys={[
            {
              dataKey: detail?.valueKey ?? "value",
              name: "Value",
              strokeColor: "#f97316",
            },
          ]}
        />
      );
    case "area":
      return (
        <AreaChartComponent
          {...commonProps}
          XAxisDataKey="label"
          keys={[
            {
              dataKey: detail?.valueKey ?? "value",
              name: "Value",
              strokeColor: "#f97316",
              fillColor: "#fed7aa",
            },
          ]}
        />
      );
    default:
      return <BarChartComponent {...commonProps} XAxisDataKey="label" />;
  }
}

export default function ChartDetailPage() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const passedDetail = location.state?.detail ?? null;
  const passedFilters = location.state?.filters;

  const [detail, setDetail] = useState(passedDetail);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const search = new URLSearchParams();
        Object.entries(passedFilters ?? {}).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            if (value.length > 0) {
              search.set(key, value.join(","));
            }
          } else if (typeof value === "string" && value.trim() !== "") {
            search.set(key, value.trim());
          }
        });

        const query = search.toString();
        const response = await fetchWithAuth(
          `${API_BASE}/admin/reports/chart/${slug}${query ? `?${query}` : ""}`,
          { headers: { Accept: "application/json" } },
        );

        if (!response) return;

        if (!response.ok) {
          throw new Error(`Chart request failed (${response.status})`);
        }

        const data = await response.json();
        if (!active) return;

        setDetail((prev) => ({
          ...(prev ?? {}),
          slug,
          title:
            data?.title ??
            prev?.title ??
            chartFriendlyName[slug] ??
            "Chart detail",
          subtitle: data?.subtitle ?? prev?.subtitle ?? "Complete data",
          kind: data?.kind ?? prev?.kind ?? chartKind[slug] ?? "bar",
          valueKey: data?.valueKey ?? prev?.valueKey ?? "value",
          data: Array.isArray(data?.data) ? data.data : (prev?.data ?? []),
        }));
      } catch (err) {
        if (!active) return;
        console.error("Failed to load chart detail:", err);
        setError(
          err instanceof Error ? err.message : "Unable to load chart data.",
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [slug, passedFilters]);

  const chartTitle = detail?.title ?? chartFriendlyName[slug] ?? "Chart detail";
  const chartData = useMemo(
    () => toChartData(detail?.kind, detail?.data, slug),
    [detail?.kind, detail?.data, slug],
  );
  const tableRows = toTableRows(detail?.data ?? []);

  const exportRows = useMemo(
    () =>
      chartData.map((row) => ({
        label: row.label ?? row.name ?? "Unnamed",
        value: Number(row.value) || 0,
      })),
    [chartData],
  );

  const handleExport = useCallback(
    async (format) => {
      if (!detail) return;

      setExporting(format);
      setError("");

      try {
        const base = `${slug || "statistics-detail"}-${timestampSuffix()}`;
        const payload = {
          title: `${chartTitle} - Statistics Detail`,
          meta: [
            { label: "Chart", value: chartTitle },
            {
              label: "Description",
              value: detail?.subtitle ?? "Complete data",
            },
            { label: "Records", value: String(exportRows.length) },
            {
              label: "Date range",
              value: formatDateRange(
                passedFilters?.date_from,
                passedFilters?.date_to,
              ),
            },
          ],
          sections: [
            {
              title: chartTitle,
              columns: [
                { key: "label", label: "Category" },
                { key: "value", label: "Value" },
              ],
              rows: exportRows,
            },
          ],
        };

        if (format === "json") {
          exportJson(
            {
              slug,
              title: chartTitle,
              subtitle: detail?.subtitle,
              kind: detail?.kind,
              valueKey: detail?.valueKey,
              filters: passedFilters ?? {},
              data: detail?.data ?? [],
            },
            `${base}.json`,
          );
        } else if (format === "csv") {
          exportCsv(payload, `${base}.csv`);
        } else if (format === "excel") {
          await exportExcel(payload, `${base}.xlsx`);
        } else if (format === "pdf") {
          await exportPdf(payload, `${base}.pdf`);
        }
      } catch (err) {
        console.error("Failed to export chart detail:", err);
        setError("Export failed. Please try again.");
      } finally {
        setExporting("");
      }
    },
    [chartTitle, detail, exportRows, passedFilters, slug],
  );

  return (
    <>
      <Navbar hideTitle hideClientView />
      <div className="min-h-screen bg-[#fffaf5]">
        <div className="mx-auto max-w-[1500px] px-4 py-6 md:px-8 md:py-8">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-orange-500">
              Statistics detail
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
              {chartTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            <ReportExportButtons
              onExport={handleExport}
              disabled={!detail || loading}
              busyFormat={exporting}
            />
            <button
              type="button"
              onClick={() => navigate("/statistics")}
              className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700 transition hover:bg-orange-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to statistics
            </button>
          </div>
        </div>

        {error ? (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        {!detail && loading ? (
          <div className="space-y-5">
            <div className="h-80 animate-pulse rounded-[1.5rem] border border-gray-200 bg-white" />
            <div className="h-64 animate-pulse rounded-[1.5rem] border border-gray-200 bg-white" />
          </div>
        ) : !detail ? (
          <div className="rounded-[1.5rem] border border-gray-200 bg-white p-8 text-center">
            <p className="text-lg font-semibold text-gray-800">
              This chart detail is not available.
            </p>
            <p className="mt-2 text-sm text-gray-500">
              Return to the statistics page and select a chart to view more
              details.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-[1.5rem] border border-gray-200 bg-white p-3 md:p-4">
              {renderChart(detail, chartData)}
            </div>

            <ReportDataTable
              title={chartTitle}
              subtitle={`${tableRows.length} record(s) - all categories shown`}
              columns={[
                { key: "label", label: "Category" },
                {
                  key: "value",
                  label: detail?.valueKey === "value" ? "Value" : "Count",
                  align: "right",
                  render: (row) => Number(row.value || 0).toLocaleString(),
                },
              ]}
              rows={tableRows}
              emptyMessage="No detailed records are available for this chart."
              showPagination
              searchable
              searchPlaceholder="Search categories"
            />
          </div>
        )}
      </div>
    </div>
    </>
  );
}
