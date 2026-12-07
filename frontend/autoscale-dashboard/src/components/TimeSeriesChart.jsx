import { useId } from 'react';
import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { COLORS } from '../utils/tones';
import ChartTooltip from './ChartTooltip';

const tick = { fill: COLORS.axis, fontSize: 11 };

/**
 * One chart for every time series in the app.
 * series: [{ key, name, color, type: 'area' | 'line' | 'bar', curve, dashed, formatter }]
 */
export default function TimeSeriesChart({ data, series, xKey = 'time', height = 240, yDomain, yTickFormatter, referenceLines = [] }) {
  const uid = useId().replace(/:/g, '');
  const formatters = Object.fromEntries(series.filter((s) => s.formatter).map((s) => [s.key, s.formatter]));

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            {series
              .filter((s) => (s.type ?? 'area') === 'area')
              .map((s) => (
                <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              ))}
          </defs>
          <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey={xKey} tick={tick} tickLine={false} axisLine={{ stroke: COLORS.grid }} minTickGap={36} interval="preserveStartEnd" tickMargin={8} />
          <YAxis tick={tick} tickLine={false} axisLine={false} width={46} domain={yDomain ?? [0, 'auto']} tickFormatter={yTickFormatter} />
          <Tooltip
            content={<ChartTooltip formatters={formatters} />}
            cursor={{ stroke: COLORS.blue, strokeOpacity: 0.35, fill: 'rgba(59,130,246,0.08)' }}
          />
          {referenceLines.map((r) => (
            <ReferenceLine
              key={r.label}
              y={r.y}
              stroke={r.color}
              strokeDasharray="4 4"
              strokeOpacity={0.75}
              label={{ value: r.label, position: 'insideTopRight', fill: r.color, fontSize: 11 }}
            />
          ))}
          {series.map((s) => {
            const type = s.type ?? 'area';
            if (type === 'bar') {
              return <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={false} />;
            }
            if (type === 'line') {
              return (
                <Line
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  type={s.curve ?? 'monotone'}
                  stroke={s.color}
                  strokeWidth={2}
                  strokeDasharray={s.dashed ? '5 4' : undefined}
                  dot={false}
                  activeDot={{ r: 3 }}
                  isAnimationActive={false}
                />
              );
            }
            return (
              <Area
                key={s.key}
                dataKey={s.key}
                name={s.name}
                type={s.curve ?? 'monotone'}
                stroke={s.color}
                strokeWidth={2}
                fill={`url(#${uid}-${s.key})`}
                dot={false}
                activeDot={{ r: 3 }}
                isAnimationActive={false}
              />
            );
          })}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
