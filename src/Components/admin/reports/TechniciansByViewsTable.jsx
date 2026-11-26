import { useMemo } from "react";
import ReportDataTable from "./ReportDataTable";

export default function TechniciansByViewsTable({ rows, subtitle }) {
  const { tableRows, columns, total } = useMemo(() => {
    const source = Array.isArray(rows) ? rows : [];
    const totalCount = source.reduce(
      (sum, row) => sum + (Number(row.value) || 0),
      0,
    );

    const tableRows = source.map((row, index) => ({
      id: `${row.label ?? "technician"}-${index}`,
      label: row.label ?? "Unnamed",
      value: Number(row.value) || 0,
    }));

    return {
      tableRows,
      total: totalCount,
      columns: [
        { key: "label", label: "Technician Name" },
        {
          key: "value",
          label: "Views",
          align: "right",
          render: (row) => row.value.toLocaleString(),
        },
      ],
    };
  }, [rows]);

  const countLabel = `${tableRows.length} technician${
    tableRows.length === 1 ? "" : "s"
  }`;

  return (
    <ReportDataTable
      title="Technicians by Views"
      subtitle={
        subtitle ?? `${countLabel} - ${total.toLocaleString()} view(s)`
      }
      columns={columns}
      rows={tableRows}
      emptyMessage="No technician view data is available."
    />
  );
}
