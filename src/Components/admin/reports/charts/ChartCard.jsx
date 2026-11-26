export default function ChartCard({
  title,
  subtitle,
  action,
  children,
  legendNote,
}) {
  return (
    <section
      data-report-chart=""
      data-chart-title={title}
      className="w-full rounded-[1.5rem] border border-gray-200 bg-white p-4 md:p-5"
    >
      <div
        data-chart-header=""
        className="mb-5 flex items-start justify-between gap-3"
      >
        <div>
          <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          {subtitle ? (
            <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
          ) : null}
        </div>
        {action}
      </div>
      <div className="h-72 w-full">{children}</div>
      {legendNote ? (
        <p className="mt-2 text-[11px] leading-relaxed text-gray-500">
          {legendNote}
        </p>
      ) : null}
    </section>
  );
}
