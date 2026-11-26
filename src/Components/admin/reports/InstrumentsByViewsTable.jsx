import { useMemo } from "react";
import ReportDataTable from "./ReportDataTable";

export default function InstrumentsByViewsTable({ rows, subtitle }) {
  const { tableRows, columns, total } = useMemo(() => {
    const source = Array.isArray(rows) ? rows : [];
    const totalCount = source.reduce(
      (sum, row) => sum + (Number(row.value) || 0),
      0,
    );

    const tableRows = source.map((row, index) => ({
      id: `${row.label ?? "instrument"}-${index}`,
      label: row.label ?? "Unnamed",
      value: Number(row.value) || 0,
    }));

    return {
      tableRows,
      total: totalCount,
      columns: [
        { key: "label", label: "Instrument Name" },
        {
          key: "value",
          label: "Views",
          align: "right",
          render: (row) => row.value.toLocaleString(),
        },
      ],
    };
  }, [rows]);

  const countLabel = `${tableRows.length} instrument${
    tableRows.length === 1 ? "" : "s"
  }`;

  return (
    <ReportDataTable
      title="Instruments by Views"
      subtitle={
        subtitle ?? `${countLabel} - ${total.toLocaleString()} view(s)`
      }
      columns={columns}
      rows={tableRows}
      emptyMessage="No instrument view data is available."
    />
  );
}