import ChartPanel from '../ChartPanel';
import { COLORS } from '../../utils/tones';

const pct = (v) => `${Number(v).toFixed(1)}%`;

function Stat({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-ink-500">{label}</dt>
      <dd className="text-sm font-semibold tabular-nums text-ink-100">{value}</dd>
    </div>
  );
}

export default function CpuUtilizationChart({ request, className = '' }) {
  return (
    <ChartPanel
      title="Live CPU utilization"
      description="Average across all running servers"
      request={request}
      live
      className={className}
      series={[{ key: 'value', name: 'CPU', color: COLORS.cyan, formatter: pct }]}
      yDomain={[0, 100]}
      yTickFormatter={(v) => `${v}%`}
      getReferenceLines={(d) => [
        { y: d.meta.target, label: `Target ${d.meta.target}%`, color: COLORS.blue },
        { y: d.meta.warnAt, label: `Warning ${d.meta.warnAt}%`, color: COLORS.warn },
      ]}
      footer={(d) => {
        const values = d.points.map((p) => p.value);
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        return (
          <dl className="mt-4 grid grid-cols-3 gap-4 border-t border-navy-700/60 pt-3">
            <Stat label="Current" value={pct(values[values.length - 1])} />
            <Stat label="Average" value={pct(avg)} />
            <Stat label="Peak" value={pct(Math.max(...values))} />
          </dl>
        );
      }}
    />
  );
}
