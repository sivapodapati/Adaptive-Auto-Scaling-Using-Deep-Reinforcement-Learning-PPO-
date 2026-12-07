const defaultFormat = (v) => (typeof v === 'number' ? v.toLocaleString('en-US') : v);

export default function ChartTooltip({ active, payload, label, formatters = {} }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-navy-600 bg-navy-900/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="mb-1.5 font-medium text-ink-300">{label}</p>
      <ul className="space-y-1">
        {payload.map((p) => (
          <li key={p.dataKey} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.stroke || p.fill }} aria-hidden />
            <span className="text-ink-300">{p.name}</span>
            <span className="ml-auto pl-4 font-semibold tabular-nums text-ink-100">
              {(formatters[p.dataKey] ?? defaultFormat)(p.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
