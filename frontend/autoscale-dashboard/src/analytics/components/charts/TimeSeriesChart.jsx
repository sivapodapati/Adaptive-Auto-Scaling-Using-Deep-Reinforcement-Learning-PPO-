import React, { useMemo } from 'react';
import {
  Area,
  Bar,
  Brush,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { COLORS } from '../../constants';
import ChartTooltip from './ChartTooltip';

/**
 * Generic, responsive time-series chart (lines, areas and bars can be mixed).
 *
 * series: [{ key, name, color, type?: 'line'|'area'|'bar', curve?: 'monotone'|'stepAfter'|..., dashed?: boolean }]
 * referenceLines: [{ y, label, color? }]
 */
export default function TimeSeriesChart({
  data,
  series,
  xKey = 'time',
  height = 280,
  unit = '',
  yDomain,
  yWidth = 48,
  yTickFormatter,
  referenceLines = [],
  showBrush = false,
  stacked = false,
  valueFormatter,
  tooltipLabelPrefix = '',
}) {
  const uid = useMemo(() => `ts-${Math.random().toString(36).slice(2, 8)}`, []);

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            {series
              .filter((s) => s.type === 'area')
              .map((s) => (
                <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={s.color} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={s.color} stopOpacity={0.02} />
                </linearGradient>
              ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
          <XAxis
            dataKey={xKey}
            tick={{ fontSize: 11, fill: COLORS.axis }}
            tickLine={false}
            axisLine={{ stroke: COLORS.grid }}
            minTickGap={36}
          />
          <YAxis
            width={yWidth}
            domain={yDomain}
            tick={{ fontSize: 11, fill: COLORS.axis }}
            tickLine={false}
            axisLine={false}
            tickFormatter={yTickFormatter ?? ((v) => `${v}${unit.trim().length <= 1 ? unit : ''}`)}
          />
          <Tooltip
            content={<ChartTooltip unit={unit} valueFormatter={valueFormatter} labelPrefix={tooltipLabelPrefix} />}
            cursor={{ stroke: COLORS.axis, strokeDasharray: '3 3' }}
          />
          <Legend verticalAlign="top" align="right" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingBottom: 8 }} />

          {referenceLines.map((line) => (
            <ReferenceLine
              key={`${line.y}-${line.label}`}
              y={line.y}
              stroke={line.color ?? COLORS.sla}
              strokeDasharray="5 4"
              label={{ value: line.label, position: 'insideTopLeft', fontSize: 11, fill: line.color ?? COLORS.sla }}
            />
          ))}

          {series.map((s) => {
            if (s.type === 'area') {
              return (
                <Area
                  key={s.key}
                  type={s.curve ?? 'monotone'}
                  dataKey={s.key}
                  name={s.name}
                  stroke={s.color}
                  strokeWidth={2}
                  fill={`url(#${uid}-${s.key})`}
                  stackId={stacked ? 'stack' : undefined}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              );
            }
            if (s.type === 'bar') {
              return (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  fill={s.color}
                  stackId={stacked ? 'stack' : undefined}
                  radius={stacked ? 0 : [3, 3, 0, 0]}
                  maxBarSize={36}
                />
              );
            }
            return (
              <Line
                key={s.key}
                type={s.curve ?? 'monotone'}
                dataKey={s.key}
                name={s.name}
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.dashed ? '6 4' : undefined}
                dot={false}
                activeDot={{ r: 4 }}
              />
            );
          })}

          {showBrush && <Brush dataKey={xKey} height={22} stroke={COLORS.ppo} travellerWidth={8} />}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
