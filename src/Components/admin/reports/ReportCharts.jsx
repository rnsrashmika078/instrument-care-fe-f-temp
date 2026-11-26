import { Inbox } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ChartEmptyState } from "../ChartStates";
import ChartCard from "./charts/ChartCard";
import AreaChartComponent from "./charts/AreaChartComponent";
import BarChartComponent from "./charts/BarChartComponent";
import DonutChartComponent from "./charts/DonutChartComponent";
import LineChartComponent from "./charts/LineChartComponent";
import PieChartComponent from "./charts/PieChartComponent";

const hasRows = (rows) =>
  Array.isArray(rows) && rows.some((row) => Number(row.value) > 0);

const toBarSeries = (rows) =>
  (Array.isArray(rows) ? rows : []).map((row) => ({
    label: row.label,
    value: Number(row.value) || 0,
  }));

const toSeries = (rows) =>
  (Array.isArray(rows) ? rows : []).map((row) => ({
    label: row.label,
    value: Number(row.value) || 0,
  }));

const toPieSeries = (rows) =>
  (Array.isArray(rows) ? rows : []).map((row) => ({
    name: row.label,
    value: Number(row.value) || 0,
  }));

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const formatMonth = (label) => {
  if (typeof label !== "string" || !/^\d{4}-\d{2}$/.test(label)) {
    return label;
  }
  const [year, month] = label.split("-");
  return `${MONTH_NAMES[Number(month) - 1] ?? month} ${year.slice(2)}`;
};

function EmptyChart({ title, message }) {
  return (
    <ChartCard title={title}>
      <ChartEmptyState icon={Inbox} title="No data yet" message={message} />
    </ChartCard>
  );
}

function ChartExploreButton({
  slug,
  title,
  kind,
  data,
  subtitle,
  valueKey,
  filters,
}) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() =>
        navigate(`/statistics/detail/${slug}`, {
          state: {
            detail: {
              slug,
              title,
              kind,
              data,
              subtitle,
              valueKey,
            },
            filters,
          },
        })
      }
      className="rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-[11px] font-semibold text-orange-700 transition hover:bg-orange-100"
    >
      View all
    </button>
  );
}

export default function ReportCharts({
  report,
  filters,
  viewsSubtitle = "Top 10 instruments by view count",
  technicianViewsSubtitle = "Top 10 technicians by view count",
}) {
  const instrumentsByInstitute = toSeries(report?.instruments_by_institute);
  const instrumentsByType = toPieSeries(report?.instruments_by_type);
  const instrumentsByViews = toBarSeries(report?.instruments_by_impression);
  const techniciansByViews = toBarSeries(
    report?.technicians_by_impression,
  );
  const instrumentsByCondition = toPieSeries(
    report?.instruments_by_condition,
  );
  const instrumentsByFaculty = toSeries(report?.instruments_by_faculty).filter(
    (row) => {
      const label = String(row.label ?? "").trim().toLowerCase();
      return label !== "unassigned" && label !== "not assigned" && label !== "no faculty" && label !== "faculty not assigned";
    },
  );
  const instrumentsByDepartment = toSeries(
    report?.instruments_by_department ?? report?.instruments_by_laboratory,
  );
  const instrumentsByYear = toSeries(report?.instruments_by_year);
  const serviceRequestsByStatus = toPieSeries(
    report?.service_requests_by_status,
  );
  const serviceRequestsMonthly = toSeries(
    report?.service_requests_monthly,
  ).map((row) => ({
    label: formatMonth(row.label),
    value: row.value,
  }));
  const techniciansByInstitute = toSeries(
    report?.technicians_by_institute,
  );

  const ChartExplore = (props) => (
    <ChartExploreButton {...props} filters={filters} />
  );

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {hasRows(instrumentsByInstitute) ? (
        <BarChartComponent
          title="Instruments by Institution"
          subtitle="Top 10 institutions by registered instruments"
          data={instrumentsByInstitute}
          action={
            <ChartExplore
              slug="instruments-by-institution"
              title="Instruments by Institution"
              kind="bar"
              data={instrumentsByInstitute}
              subtitle="Top institutions by registered instruments"
              valueKey="value"
            />
          }
          XAxisDataKey="label"
          xAxisAngle={-90}
          xAxisHeight={92}
          xAxisTruncateAt={22}
          legendVerticalAlign="top"
          legendAlign="right"
          keys={[
            {
              dataKey: "value",
              name: "Instruments",
              fillColor: "#f97316",
            },
          ]}
        />
      ) : (
        <EmptyChart
          title="Instruments by Institution"
          message="Register instruments against an institution to populate this chart."
        />
      )}

      {hasRows(instrumentsByType) ? (
        <DonutChartComponent
          title="Instrument By Testing Services"
          subtitle="Popular testing services across registered instruments"
          data={instrumentsByType}
          action={
            <ChartExplore
              slug="instrument-testing-services"
              title="Instrument By Testing Services"
              kind="donut"
              data={instrumentsByType}
              subtitle="Popular testing services across registered instruments"
              valueKey="value"
            />
          }
        />
      ) : (
        <EmptyChart
          title="Instrument By Testing Services"
          message="Testing service distribution will appear here once testing services are assigned."
        />
      )}

      {hasRows(instrumentsByYear) ? (
        <AreaChartComponent
          title="Instruments by Manufacture Year"
          subtitle="Age profile of registered instruments"
          data={instrumentsByYear}
          action={
            <ChartExplore
              slug="instruments-by-manufacture-year"
              title="Instruments by Manufacture Year"
              kind="area"
              data={instrumentsByYear}
              subtitle="Age profile of registered instruments"
              valueKey="value"
            />
          }
          XAxisDataKey="label"
          keys={[
            {
              dataKey: "value",
              name: "Instruments",
              strokeColor: "#f97316",
              fillColor: "#fed7aa",
            },
          ]}
        />
      ) : (
        <EmptyChart
          title="Instruments by Manufacture Year"
          message="Add manufacture years to instruments to see the age profile."
        />
      )}

      {hasRows(serviceRequestsByStatus) ? (
        <PieChartComponent
          title="Service Requests by Status"
          subtitle="Current status split across all requests"
          data={serviceRequestsByStatus}
          action={
            <ChartExplore
              slug="service-requests-by-status"
              title="Service Requests by Status"
              kind="pie"
              data={serviceRequestsByStatus}
              subtitle="Current status split across all requests"
              valueKey="value"
            />
          }
        />
      ) : (
        <EmptyChart
          title="Service Requests by Status"
          message="No service requests have been recorded yet."
        />
      )}

      {hasRows(serviceRequestsMonthly) ? (
        <LineChartComponent
          title="Service Requests Trend"
          subtitle="Requests received over the last 12 months"
          data={serviceRequestsMonthly}
          action={
            <ChartExplore
              slug="service-requests-trend"
              title="Service Requests Trend"
              kind="line"
              data={serviceRequestsMonthly}
              subtitle="Requests received over the last 12 months"
              valueKey="value"
            />
          }
          XAxisDataKey="label"
          keys={[
            {
              dataKey: "value",
              name: "Requests",
              strokeColor: "#f97316",
            },
          ]}
        />
      ) : (
        <EmptyChart
          title="Service Requests Trend"
          message="Monthly request volume will be plotted once requests arrive."
        />
      )}

      {hasRows(techniciansByInstitute) ? (
        <BarChartComponent
          title="Technicians by Institution"
          subtitle="Top 10 institutions with registered technicians"
          legendNote="Note: 'Unassigned' means technicians not linked to an institution yet."
          data={techniciansByInstitute}
          action={
            <ChartExplore
              slug="technicians-by-institution"
              title="Technicians by Institution"
              kind="bar"
              data={techniciansByInstitute}
              subtitle="Top institutions with registered technicians"
              valueKey="value"
            />
          }
          XAxisDataKey="label"
          keys={[
            {
              dataKey: "value",
              name: "Technicians",
              fillColor: "#0ea5e9",
            },
          ]}
        />
      ) : (
        <EmptyChart
          title="Technicians by Institution"
          message="Technician institution distribution will appear here."
        />
      )}

      {hasRows(instrumentsByFaculty) ? (
        <BarChartComponent
          title="Instruments by Faculty"
          subtitle="Top 10 faculties by registered instruments"
          legendNote="Note: 'Unassigned' means instruments not linked to a faculty yet."
          data={instrumentsByFaculty}
          action={
            <ChartExplore
              slug="instruments-by-faculty"
              title="Instruments by Faculty"
              kind="bar"
              data={instrumentsByFaculty}
              subtitle="Top faculties by registered instruments"
              valueKey="value"
            />
          }
          XAxisDataKey="label"
          xAxisAngle={-90}
          xAxisHeight={110}
          xAxisTruncateAt={24}
          keys={[
            {
              dataKey: "value",
              name: "Instruments",
              fillColor: "#16a34a",
            },
          ]}
        />
      ) : (
        <EmptyChart
          title="Instruments by Faculty"
          message="Assign faculties to instruments to populate this chart."
        />
      )}

      {hasRows(instrumentsByDepartment) ? (
        <BarChartComponent
          title="Instruments by Department"
          subtitle="Top departments by registered instruments"
          data={instrumentsByDepartment}
          action={
            <ChartExplore
              slug="instruments-by-department"
              title="Instruments by Department"
              kind="bar"
              data={instrumentsByDepartment}
              subtitle="Top departments by registered instruments"
              valueKey="value"
            />
          }
          XAxisDataKey="label"
          xAxisAngle={-90}
          xAxisHeight={110}
          xAxisTruncateAt={24}
          keys={[
            {
              dataKey: "value",
              name: "Instruments",
              fillColor: "#8b5cf6",
            },
          ]}
        />
      ) : (
        <EmptyChart
          title="Instruments by Department"
          message="Assign departments to instruments to populate this chart."
        />
      )}

      {hasRows(instrumentsByCondition) ? (
        <DonutChartComponent
          title="Instruments by Condition"
          subtitle="Working condition of registered instruments"
          data={instrumentsByCondition}
          action={
            <ChartExplore
              slug="instruments-by-condition"
              title="Instruments by Condition"
              kind="donut"
              data={instrumentsByCondition}
              subtitle="Working condition of registered instruments"
              valueKey="value"
            />
          }
        />
      ) : (
        <EmptyChart
          title="Instruments by Condition"
          message="Record instrument condition to see this distribution."
        />
      )}

      {hasRows(instrumentsByViews) ? (
        <BarChartComponent
          title="Instruments by Views"
          subtitle={viewsSubtitle}
          data={instrumentsByViews}
          action={
            <ChartExplore
              slug="instruments-by-views"
              title="Instruments by Views"
              kind="bar"
              data={instrumentsByViews}
              subtitle="Top instruments by views"
              valueKey="value"
            />
          }
          XAxisDataKey="label"
          xAxisAngle={-90}
          xAxisHeight={92}
          xAxisTruncateAt={22}
          legendVerticalAlign="top"
          legendAlign="right"
          keys={[
            {
              dataKey: "value",
              name: "Views",
              fillColor: "#636e72",
            },
          ]}
        />
      ) : (
        <EmptyChart
          title="Instruments by Views"
          message="Register instruments to see view distribution."
        />
      )}

      {hasRows(techniciansByViews) ? (
        <BarChartComponent
          title="Technicians by Views"
          subtitle={technicianViewsSubtitle}
          data={techniciansByViews}
          action={
            <ChartExplore
              slug="technicians-by-views"
              title="Technicians by Views"
              kind="bar"
              data={techniciansByViews}
              subtitle="Top technicians by views"
              valueKey="value"
            />
          }
          XAxisDataKey="label"
          xAxisAngle={-90}
          xAxisHeight={92}
          xAxisTruncateAt={22}
          legendVerticalAlign="top"
          legendAlign="right"
          keys={[
            {
              dataKey: "value",
              name: "Views",
              fillColor: "#0ea5e9",
            },
          ]}
        />
      ) : (
        <EmptyChart
          title="Technicians by Views"
          message="Technician profile views will appear here once tracked."
        />
      )}
    </div>
  );
}
