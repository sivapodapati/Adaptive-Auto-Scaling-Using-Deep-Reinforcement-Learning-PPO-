import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ACTION_META } from '../../constants';
import { formatNumber } from '../../utils';

/**
 * Donut chart of scaling-action counts with a readable legend.
 * data: [{ key: 'up' | 'maintain' | 'down', value: number }]
 */
export default function ActionDistributionChart({ data, height = 220 }) {
  const total = data.reduce((acc, d) => acc + d.value, 0);
  const items = data.map((d) => ({ ...d, ...ACTION_META[d.key], pct: total ? (d.value / total) * 100 : 0 }));

  return (
    <div>
      <div className="relative" style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              formatter={(value, name) => [`${formatNumber(value)} decisions`, name]}
              contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
            />
            <Pie data={items} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="90%" paddingAngle={3} stroke="none">
              {items.map((item) => (
                <Cell key={item.key} fill={item.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums text-slate-900">{formatNumber(total)}</span>
          <span className="text-xs text-slate-500">decisions</span>
        </div>
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2 text-center">
        {items.map((item) => (
          <li key={item.key} className="rounded-lg bg-slate-50 px-2 py-2">
            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-600">
              <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.label}
            </div>
            <div className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">{item.pct.toFixed(1)}%</div>
            <div className="text-[11px] tabular-nums text-slate-500">{formatNumber(item.value)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
