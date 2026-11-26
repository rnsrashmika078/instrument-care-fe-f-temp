import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import Navbar from "../../Components/Technician/Navbar";
import ReportOverviewCards from "../../Components/admin/reports/ReportOverviewCards";
import ReportCharts from "../../Components/admin/reports/ReportCharts";
import InstituteSummaryTable from "../../Components/admin/reports/InstituteSummaryTable";
import InstrumentCategoryTable from "../../Components/admin/reports/InstrumentCategoryTable";
import InstrumentsByViewsTable from "../../Components/admin/reports/InstrumentsByViewsTable";
import TechniciansByViewsTable from "../../Components/admin/reports/TechniciansByViewsTable";
import InstituteReport from "../../Components/admin/reports/InstituteReport";
import ReportFilterSidebar from "../../Components/admin/reports/ReportFilterSidebar";
import ServiceRequestStatusModal from "../../Components/admin/reports/ServiceRequestStatusModal";
import ReportExportButtons from "../../Components/admin/reports/ReportExportButtons";
import { buildPlatformExport } from "../../Components/admin/reports/reportExportData";
import {
  exportCsv,
  exportExcel,
  exportJson,
  exportPdf,
  timestampSuffix,
} from "../../Components/admin/reports/reportExport";
import { fetchWithAuth } from "../../Components/utils/api";
import {
  formatDateRange,
  getPresetRange,
  toISODate,
} from "../../Components/admin/reports/reportUtils";
import { API_BASE } from "../../config";

const emptyFilters = {
  institutes: [],
  types: [],
  conditions: [],
  faculties: [],
  years: [],
  statuses: [],
  date_from: "",
  date_to: "",
};

const emptyReport = {
  filters: emptyFilters,
  impressions_tracked_from: "",
  technician_impressions_tracked_from: "",
  overview: {},
  instruments_by_institute: [],
  instruments_by_type: [],
  instruments_by_condition: [],
  instruments_by_faculty: [],
  instruments_by_year: [],
  instruments_by_impression: [],
  technicians_by_impression: [],
  service_requests_by_status: [],
  service_requests_monthly: [],
  service_requests: [],
  technicians_by_institute: [],
  institute_summary: [],
};

const statusRequestMap = {
  pending_requests: "Pending",
  in_progress_requests: "In Progress",
  completed_requests: "Completed",
  rejected_requests: "Rejected",
};

const tabs = [
  { id: "general", label: "Platform Overview" },
  { id: "specific", label: "Institution Details" },
];

export default function Reports() {
  const role = Number(sessionStorage.getItem("role") || 0);
  const canViewGeneral = role === 1 || role === 2;
  const rawInstituteId = Number(sessionStorage.getItem("institute_id") || 0);
  const sessionInstituteId =
    Number.isFinite(rawInstituteId) && rawInstituteId > 0
      ? String(rawInstituteId)
      : "";
  const visibleTabs = canViewGeneral
    ? tabs
    : tabs.filter((tab) => tab.id === "specific");

  const [report, setReport] = useState(emptyReport);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState("");
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState(
    canViewGeneral ? "general" : "specific",
  );
  const [selectedStatusKey, setSelectedStatusKey] = useState(null);
  const [filters, setFilters] = useState(emptyFilters);
  const [datePreset, setDatePreset] = useState("all");
  const requestRef = useRef(0);
  const loadedOnceRef = useRef(false);

  const loadReport = useCallback(
    async (isRefresh = false, activeFilters = emptyFilters) => {
      const requestId = requestRef.current + 1;
      requestRef.current = requestId;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");

      try {
        const search = new URLSearchParams();
        Object.entries(activeFilters).forEach(([key, value]) => {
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
          `${API_BASE}/admin/reports${query ? `?${query}` : ""}`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
          },
        );

        if (!response) return;

        if (!response.ok) {
          throw new Error(`Report request failed (${response.status})`);
        }

        const data = await response.json();
        if (requestId !== requestRef.current) return;

        setReport({
          ...emptyReport,
          ...data,
          filters: data?.filters ?? emptyFilters,
          overview: data?.overview ?? {},
        });
      } catch (err) {
        if (requestId !== requestRef.current) return;

        console.error("Failed to load reports:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load the report data.",
        );
      } finally {
        if (requestId === requestRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (!canViewGeneral) {
      setLoading(false);
      return undefined;
    }

    const isRefresh = loadedOnceRef.current;
    const timer = window.setTimeout(
      () => {
        loadReport(isRefresh, filters).finally(() => {
          loadedOnceRef.current = true;
        });
      },
      isRefresh ? 250 : 0,
    );

    return () => window.clearTimeout(timer);
  }, [filters, loadReport, canViewGeneral]);

  const handleFilterChange = useCallback((group, value, checked) => {
    setFilters((current) => {
      const values = current[group] ?? [];
      const nextValues = checked
        ? Array.from(new Set([...values, value]))
        : values.filter((item) => item !== value);

      return { ...current, [group]: nextValues };
    });
  }, []);

  const handleClearFilters = useCallback(() => {
    setDatePreset("all");
    setFilters(emptyFilters);
  }, []);

  const handleDatePresetChange = useCallback((preset) => {
    setDatePreset(preset);

    if (preset === "custom") {
      return;
    }

    const range = getPresetRange(preset);
    setFilters((current) => ({
      ...current,
      date_from: range.from,
      date_to: range.to,
    }));
  }, []);

  const handleDateChange = useCallback((field, value) => {
    setFilters((current) => ({ ...current, [field]: value }));
  }, []);

  const handleClearDateFilter = useCallback(() => {
    setDatePreset("all");
    setFilters((current) => ({
      ...current,
      date_from: "",
      date_to: "",
    }));
  }, []);

  const dateRangeLabel = formatDateRange(filters.date_from, filters.date_to);

  const handleExport = useCallback(
    async (format) => {
      setExporting(format);
      setError("");

      try {
        const stamp = timestampSuffix();
        const base = `platform-overview-${stamp}`;
        const payload = buildPlatformExport(report, {
          dateLabel:
            dateRangeLabel === "all time" ? "all time" : dateRangeLabel,
        });

        if (format === "json") {
          exportJson(report, `${base}.json`);
        } else if (format === "csv") {
          exportCsv(payload, `${base}.csv`);
        } else if (format === "excel") {
          await exportExcel(payload, `${base}.xlsx`);
        } else if (format === "pdf") {
          await exportPdf(payload, `${base}.pdf`);
        }
      } catch (err) {
        console.error("Failed to export platform report:", err);
        setError("Export failed. Please try again.");
      } finally {
        setExporting("");
      }
    },
    [report, dateRangeLabel],
  );

  const viewsTrackedFrom =
    report.impressions_tracked_from || toISODate(new Date());
  const viewsTrackedFromLabel = formatDateRange(
    viewsTrackedFrom,
    viewsTrackedFrom,
  );
  const viewsNote = (
    <span className="mt-1 block text-[11px] text-gray-400">
      <span className="font-bold text-red-500">*</span> Views count
      from {viewsTrackedFromLabel}
    </span>
  );

  const technicianViewsTrackedFrom =
    report.technician_impressions_tracked_from || toISODate(new Date());
  const technicianViewsTrackedFromLabel = formatDateRange(
    technicianViewsTrackedFrom,
    technicianViewsTrackedFrom,
  );
  const technicianViewsNote = (
    <span className="mt-1 block text-[11px] text-gray-400">
      <span className="font-bold text-red-500">*</span> Views count
      from {technicianViewsTrackedFromLabel}
    </span>
  );

  const generatedAt = report.generated_at
    ? new Date(report.generated_at).toLocaleString()
    : null;

  const selectedStatus = selectedStatusKey
    ? statusRequestMap[selectedStatusKey]
    : null;
  const selectedStatusRequests = selectedStatus
    ? (report.service_requests ?? []).filter(
        (request) => request.status === selectedStatus,
      )
    : [];
  const selectedStatusTotal = selectedStatusKey
    ? Number(report.overview?.[selectedStatusKey] ?? 0)
    : 0;

  return (
    <>
      <Navbar hideTitle hideClientView />
      <div className="min-h-screen w-full bg-[#fffaf5]">
        <main className="mx-auto w-full max-w-[1500px] space-y-5 px-4 py-6 md:px-8 md:py-10">
          <div className="flex flex-col gap-2 border-b border-gray-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between md:rounded-2xl md:border md:px-5">
            <h1 className="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">
              Statistics
            </h1>

            <div className="flex flex-wrap items-center gap-2">
              {activeTab === "general" ? (
                <span className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-600">
                  {dateRangeLabel === "all time"
                    ? "All time"
                    : `Date: ${dateRangeLabel}`}
                </span>
              ) : (
                <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">
                  Institution-specific view
                </span>
              )}
              {activeTab === "general" && generatedAt ? (
                <span className="text-xs text-gray-400">
                  Generated {generatedAt}
                </span>
              ) : null}
              {activeTab === "general" ? (
                <ReportExportButtons
                  onExport={handleExport}
                  disabled={loading}
                  busyFormat={exporting}
                />
              ) : null}
              {activeTab === "general" ? (
                <button
                  type="button"
                  onClick={() => loadReport(true, filters)}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-100 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                  />
                  {refreshing ? "Refreshing..." : "Refresh"}
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 shadow-sm">
            <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
            <p>
              This statistics module is currently in development. Some features may
              be incomplete or may not behave exactly as expected while we continue
              improving the experience.
            </p>
          </div>

          <div className="flex w-fit items-center gap-1 rounded-2xl border border-gray-200 bg-white p-1">
            {visibleTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setSelectedStatusKey(null);
                }}
                className={`rounded-xl px-6 py-2 text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-orange-500 text-white"
                    : "text-gray-600 hover:bg-orange-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "general" ? (
            <>
              {error ? (
                <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold">Could not load reports</p>
                    <p className="mt-1 text-rose-600">{error}</p>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
                <div className="min-w-0 space-y-5">
                  <ReportOverviewCards
                    overview={report.overview}
                    loading={loading}
                    onSelectStatus={setSelectedStatusKey}
                  />

                  {loading ? (
                    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                      {Array.from({ length: 4 }).map((_, index) => (
                        <div
                          key={index}
                          className="h-80 animate-pulse rounded-[1.5rem] border border-gray-200 bg-white"
                        />
                      ))}
                    </div>
                  ) : (
                    <>
                      <ReportCharts
                        report={report}
                        filters={filters}
                        viewsSubtitle={
                          <>
                            {`Top 10 instruments by views (${dateRangeLabel})`}
                            {viewsNote}
                          </>
                        }
                        technicianViewsSubtitle={
                          <>
                            {`Top 10 technicians by views (${dateRangeLabel})`}
                            {technicianViewsNote}
                          </>
                        }
                      />
                      <InstrumentCategoryTable
                        rows={report.instruments_by_type}
                        subtitle="Popular testing services by registered instruments"
                      />
                      <div className="grid grid-cols-1 gap-5">
                        <InstrumentsByViewsTable
                          rows={report.instruments_by_impression}
                          subtitle={
                            <>
                              {`Top instruments by views (${dateRangeLabel})`}
                              {viewsNote}
                            </>
                          }
                        />
                        <TechniciansByViewsTable
                          rows={report.technicians_by_impression}
                          subtitle={
                            <>
                              {`Top technicians by views (${dateRangeLabel})`}
                              {technicianViewsNote}
                            </>
                          }
                        />
                      </div>
                    </>
                  )}

                  {loading ? (
                    <div className="h-96 animate-pulse rounded-[1.5rem] border border-gray-200 bg-white" />
                  ) : (
                    <InstituteSummaryTable rows={report.institute_summary} />
                  )}
                </div>

                <div className="order-first xl:order-none xl:sticky xl:top-20 xl:self-start">
                  <ReportFilterSidebar
                    options={report.filters}
                    selected={filters}
                    onChange={handleFilterChange}
                    onClear={handleClearFilters}
                    loading={loading || refreshing}
                    showDateFilter
                    datePreset={datePreset}
                    onDatePresetChange={handleDatePresetChange}
                    onDateChange={handleDateChange}
                    onClearDateFilter={handleClearDateFilter}
                  />
                </div>
              </div>
            </>
          ) : (
            <InstituteReport
              filterOptions={report.filters}
              initialInstituteId={canViewGeneral ? "" : sessionInstituteId}
              lockedInstitute={!canViewGeneral}
            />
          )}
        </main>
      </div>

      {selectedStatus ? (
        <ServiceRequestStatusModal
          status={selectedStatus}
          requests={selectedStatusRequests}
          total={selectedStatusTotal}
          onClose={() => setSelectedStatusKey(null)}
        />
      ) : null}
    </>
  );
}
