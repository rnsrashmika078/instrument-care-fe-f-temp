import { formatDateTime, formatMonth } from "./reportUtils";

const OVERVIEW_DEFINITIONS = [
  { key: "institutes", label: "Institutions" },
  { key: "faculties", label: "Faculties" },
  { key: "departments", label: "Departments" },
  { key: "laboratories", label: "Laboratories" },
  { key: "instruments", label: "Instruments" },
  { key: "instrument_types", label: "Testing Services" },
  { key: "owners", label: "Owners" },
  { key: "technician_users", label: "Technician Users" },
  { key: "technicians", label: "Technicians" },
  { key: "service_requests", label: "Service Requests" },
  { key: "pending_requests", label: "Pending Requests" },
  { key: "in_progress_requests", label: "In Progress Requests" },
  { key: "completed_requests", label: "Completed Requests" },
  { key: "rejected_requests", label: "Rejected Requests" },
];

const isUnassigned = (label) => {
  const value = String(label ?? "").trim().toLowerCase();
  return (
    value === "unassigned" ||
    value === "not assigned" ||
    value === "no faculty" ||
    value === "faculty not assigned"
  );
};

const toSeries = (rows) =>
  (Array.isArray(rows) ? rows : []).map((row) => ({
    label: row.label ?? row.name ?? "—",
    value: Number(row.value) || 0,
  }));

const seriesSection = (title, rows, labelHeader = "Label", valueHeader = "Count") => ({
  title,
  columns: [
    { key: "label", label: labelHeader },
    { key: "value", label: valueHeader },
  ],
  rows: toSeries(rows),
});

const tableSection = (title, columns, rows) => ({
  title,
  columns,
  rows: Array.isArray(rows) ? rows : [],
});

const overviewSection = (overview, title = "Summary Metrics") => ({
  title,
  columns: [
    { key: "metric", label: "Metric" },
    { key: "value", label: "Value" },
  ],
  rows: OVERVIEW_DEFINITIONS.map(({ key, label }) => ({
    metric: label,
    value: Number(overview?.[key]) || 0,
  })),
});

const instituteSummaryColumns = [
  { key: "name", label: "Institution" },
  { key: "instruments", label: "Instruments" },
  { key: "faculties", label: "Faculties" },
  { key: "departments", label: "Departments" },
  { key: "laboratories", label: "Laboratories" },
  { key: "owners", label: "Owners" },
  { key: "technicians", label: "Technicians" },
  { key: "service_requests", label: "Requests" },
];

const instrumentColumns = [
  { key: "instrument_name", label: "Instrument" },
  { key: "instrument_type", label: "Testing Service" },
  { key: "faculty_name", label: "Faculty" },
  { key: "department_name", label: "Department" },
  { key: "laboratory_name", label: "Laboratory" },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "model", label: "Model" },
  { key: "year_of_manufacture", label: "Year" },
  { key: "instrument_condition", label: "Condition" },
];

const technicianColumns = [
  { key: "name", label: "Technician" },
  { key: "email", label: "Email" },
  { key: "mobile_number", label: "Mobile" },
  { key: "designation", label: "Designation" },
  { key: "district", label: "District" },
  { key: "status", label: "Status" },
];

const laboratoryColumns = [
  { key: "laboratory_name", label: "Laboratory" },
  { key: "accreditation_status", label: "Accreditation" },
  { key: "accreditation_type", label: "Type" },
  { key: "phone_number", label: "Phone" },
  { key: "email", label: "Email" },
];

const facultyColumns = [
  { key: "faculty_name", label: "Faculty" },
  { key: "phone_number", label: "Phone" },
  { key: "email", label: "Email" },
];

const departmentColumns = [
  { key: "department_name", label: "Department" },
  { key: "faculty_name", label: "Faculty" },
];

const platformRequestColumns = [
  {
    key: "id",
    label: "Request",
    format: (row) => `SR-${row.id}`,
  },
  { key: "full_name", label: "Requested By" },
  { key: "institute_name", label: "Institution" },
  { key: "instrument_name", label: "Instrument" },
  { key: "technician_name", label: "Technician" },
  { key: "status", label: "Status" },
  {
    key: "created_at",
    label: "Created",
    format: (row) => formatDateTime(row.created_at),
  },
];

const instituteRequestColumns = [
  {
    key: "id",
    label: "Request",
    format: (row) => `SR-${row.id}`,
  },
  { key: "full_name", label: "Requested By" },
  { key: "instrument_name", label: "Instrument" },
  { key: "technician_name", label: "Technician" },
  { key: "status", label: "Status" },
  {
    key: "created_at",
    label: "Created",
    format: (row) => formatDateTime(row.created_at),
  },
];

const monthlySection = (title, rows) => ({
  title,
  columns: [
    { key: "label", label: "Month" },
    { key: "value", label: "Requests" },
  ],
  rows: toSeries(rows).map((row) => ({
    label: formatMonth(row.label),
    value: row.value,
  })),
});

const withRows = (sections) => sections.filter((section) => section.rows.length > 0);

export function buildPlatformExport(report, { dateLabel = "all time" } = {}) {
  const generatedAt = report?.generated_at
    ? formatDateTime(report.generated_at)
    : "—";

  const sections = withRows([
    overviewSection(report?.overview),
    tableSection(
      "Institution Summary",
      instituteSummaryColumns,
      report?.institute_summary,
    ),
    seriesSection(
      "Instruments by Institution",
      report?.instruments_by_institute,
      "Institution",
      "Instruments",
    ),
    seriesSection(
      "Instruments by Testing Service",
      report?.instruments_by_type,
      "Testing Service",
      "Instruments",
    ),
    seriesSection(
      "Instruments by Condition",
      report?.instruments_by_condition,
      "Condition",
      "Instruments",
    ),
    seriesSection(
      "Instruments by Faculty",
      (report?.instruments_by_faculty ?? []).filter(
        (row) => !isUnassigned(row.label),
      ),
      "Faculty",
      "Instruments",
    ),
    seriesSection(
      "Instruments by Department",
      report?.instruments_by_department ?? report?.instruments_by_laboratory,
      "Department",
      "Instruments",
    ),
    seriesSection(
      "Instruments by Manufacture Year",
      report?.instruments_by_year,
      "Year",
      "Instruments",
    ),
    seriesSection(
      "Instruments by Views",
      report?.instruments_by_impression,
      "Instrument",
      "Views",
    ),
    seriesSection(
      "Technicians by Institution",
      report?.technicians_by_institute,
      "Institution",
      "Technicians",
    ),
    seriesSection(
      "Technicians by Views",
      report?.technicians_by_impression,
      "Technician",
      "Views",
    ),
    seriesSection(
      "Service Requests by Status",
      report?.service_requests_by_status,
      "Status",
      "Requests",
    ),
    monthlySection("Service Requests Monthly", report?.service_requests_monthly),
    tableSection(
      "Service Requests",
      platformRequestColumns,
      report?.service_requests,
    ),
  ]);

  return {
    title: "Platform Overview Statistics",
    meta: [
      { label: "Date range", value: dateLabel },
      { label: "Generated at", value: generatedAt },
      {
        label: "Instruments views tracked from",
        value: report?.impressions_tracked_from || "—",
      },
      {
        label: "Technician views tracked from",
        value: report?.technician_impressions_tracked_from || "—",
      },
    ],
    sections,
  };
}

export function buildInstituteExport(data, { dateLabel = "all time" } = {}) {
  const institute = data?.institute ?? {};
  const generatedAt = data?.generated_at
    ? formatDateTime(data.generated_at)
    : "—";

  const sections = withRows([
    overviewSection(data?.overview),
    seriesSection(
      "Instruments by Testing Service",
      data?.instruments_by_type,
      "Testing Service",
      "Instruments",
    ),
    seriesSection(
      "Instruments by Condition",
      data?.instruments_by_condition,
      "Condition",
      "Instruments",
    ),
    seriesSection(
      "Instruments by Faculty",
      (data?.instruments_by_faculty ?? []).filter(
        (row) => !isUnassigned(row.label),
      ),
      "Faculty",
      "Instruments",
    ),
    seriesSection(
      "Instruments by Department",
      data?.instruments_by_department ?? data?.instruments_by_laboratory,
      "Department",
      "Instruments",
    ),
    seriesSection(
      "Instruments by Manufacture Year",
      data?.instruments_by_year,
      "Year",
      "Instruments",
    ),
    seriesSection(
      "Instruments by Views",
      data?.instruments_by_impression,
      "Instrument",
      "Views",
    ),
    seriesSection(
      "Technicians by Views",
      data?.technicians_by_impression,
      "Technician",
      "Views",
    ),
    seriesSection(
      "Service Requests by Status",
      data?.service_requests_by_status,
      "Status",
      "Requests",
    ),
    monthlySection("Service Requests Monthly", data?.service_requests_monthly),
    tableSection("Instruments", instrumentColumns, data?.instruments),
    tableSection("Technicians", technicianColumns, data?.technicians),
    tableSection(
      "Service Requests",
      instituteRequestColumns,
      data?.service_requests,
    ),
    tableSection("Laboratories", laboratoryColumns, data?.laboratories),
    tableSection("Faculties", facultyColumns, data?.faculties),
    tableSection("Departments", departmentColumns, data?.departments),
  ]);

  return {
    title: `${institute.name ?? "Institution"} Statistics Report`,
    meta: [
      { label: "Institution", value: institute.name ?? "—" },
      { label: "Ministry", value: institute.ministry || "—" },
      { label: "Address", value: institute.address || "—" },
      { label: "Email", value: institute.email || "—" },
      { label: "Phone", value: institute.phone_number || "—" },
      { label: "Date range", value: dateLabel },
      { label: "Generated at", value: generatedAt },
    ],
    sections,
  };
}
