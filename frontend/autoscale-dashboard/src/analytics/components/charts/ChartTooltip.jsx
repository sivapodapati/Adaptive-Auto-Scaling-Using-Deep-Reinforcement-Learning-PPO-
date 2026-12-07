import React from 'react';
import { formatNumber } from '../../utils';

// Shared tooltip for every Recharts chart in this module.
export default function ChartTooltip({ active, payload, label, unit = '', valueFormatter, labelPrefix = '' }) {
  if (!active || !payload?.length) return null;

  const format = valueFormatter ?? ((v) => `${formatNumber(v, Math.abs(v) >= 100 ? 0 : 2)}${unit}`);

  return (
    <div className="min-w-[160px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1.5 font-semibold text-slate-700">
        {labelPrefix}
        {label}
      </p>
      <ul className="space-y-1">
        {payload.map((entry) => (
          <li key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }} />
              {entry.name}
            </span>
            <span className="font-medium tabular-nums text-slate-900">{format(entry.value, entry)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
