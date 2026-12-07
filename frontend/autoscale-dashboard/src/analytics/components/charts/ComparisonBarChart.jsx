import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { COLORS } from '../../constants';
import ChartTooltip from './ChartTooltip';

/**
 * Grouped / stacked comparison bars.
 *
 * data:   [{ name: 'Total Cost', ppo: 12.3, threshold: 15.1 }, ...]
 * series: [{ key: 'ppo', name: 'PPO Agent', color }, { key: 'threshold', name: 'Threshold', color }]
 */
export default function ComparisonBarChart({
  data,
  series,
  xKey = 'name',
  height = 240,
  unit = '',
  valueFormatter,
  stacked = false,
  showLabels = true,
}) {
  const fmt = valueFormatter ?? ((v) => `${Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 })}${unit}`);

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 0 }} barGap={6}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: COLORS.axis }} tickLine={false} axisLine={{ stroke: COLORS.grid }} />
          <YAxis width={48} tick={{ fontSize: 11, fill: COLORS.axis }} tickLine={false} axisLine={false} />
          <Tooltip content={<ChartTooltip unit={unit} valueFormatter={valueFormatter} />} cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
          <Legend verticalAlign="top" align="right" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingBottom: 8 }} />
          {series.map((s) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.name}
              fill={s.color}
              radius={stacked ? 0 : [4, 4, 0, 0]}
              stackId={stacked ? 'stack' : undefined}
              maxBarSize={56}
            >
              {showLabels && !stacked && (
                <LabelList dataKey={s.key} position="top" formatter={fmt} style={{ fontSize: 11, fill: COLORS.axis }} />
              )}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
