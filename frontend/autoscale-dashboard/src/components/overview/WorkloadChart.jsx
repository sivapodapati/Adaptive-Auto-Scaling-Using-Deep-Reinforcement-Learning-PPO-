import ChartPanel from '../ChartPanel';
import { COLORS } from '../../utils/tones';

const rps = (v) => `${Math.round(v).toLocaleString('en-US')} req/s`;
const compact = (v) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : v);

function Stat({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-ink-500">{label}</dt>
      <dd className="text-sm font-semibold tabular-nums text-ink-100">{value}</dd>
    </div>
  );
}

export default function WorkloadChart({ request, className = '' }) {
  return (
    <ChartPanel
      title="Incoming workload"
      description="Requests per second compared with provisioned capacity"
      request={request}
      live
      className={className}
      series={[
        { key: 'requests', name: 'Requests', color: COLORS.blue, formatter: rps },
        { key: 'capacity', name: 'Capacity', color: COLORS.cyan, type: 'line', curve: 'stepAfter', dashed: true, formatter: rps },
      ]}
      yTickFormatter={compact}
      footer={(d) => {
        const last = d.points[d.points.length - 1];
        const peak = Math.max(...d.points.map((p) => p.requests));
        const headroom = Math.max(0, ((last.capacity - last.requests) / last.capacity) * 100);
        return (
          <dl className="mt-4 grid grid-cols-3 gap-4 border-t border-navy-700/60 pt-3">
            <Stat label="Current" value={rps(last.requests)} />
            <Stat label="Peak" value={rps(peak)} />
            <Stat label="Headroom" value={`${headroom.toFixed(0)}%`} />
          </dl>
        );
      }}
    />
  );
}
