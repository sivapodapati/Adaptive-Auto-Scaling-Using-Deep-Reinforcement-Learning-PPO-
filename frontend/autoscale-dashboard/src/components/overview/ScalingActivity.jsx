import { ArrowUpDown } from 'lucide-react';
import AsyncBoundary from '../AsyncBoundary';
import { getIcon } from '../iconMap';
import Panel from '../Panel';
import { ChartSkeleton } from '../Skeleton';
import TimeSeriesChart from '../TimeSeriesChart';
import EmptyState from '../EmptyState';
import { formatClock, toPercent } from '../../utils/format';
import { COLORS } from '../../utils/tones';

const ACTION_STYLE = {
  scale_out: { label: 'Scaled out', tile: 'bg-accent-blue/10 text-accent-blue ring-accent-blue/25' },
  scale_in: { label: 'Scaled in', tile: 'bg-ok/10 text-ok ring-ok/25' },
  hold: { label: 'Held steady', tile: 'bg-navy-700/60 text-ink-300 ring-navy-600' },
};

export function ScalingEventList({ events }) {
  if (!events.length) {
    return <EmptyState compact icon="scaling" title="No scaling actions yet" description="Scale-out and scale-in decisions will be listed here." />;
  }
  return (
    <ul className="divide-y divide-navy-700/50">
      {events.map((e) => {
        const style = ACTION_STYLE[e.action] ?? ACTION_STYLE.hold;
        const Icon = getIcon(e.action);
        return (
          <li key={e.id} className="flex items-center gap-3 py-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${style.tile}`}>
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink-100">
                {style.label} <span className="tabular-nums text-ink-300">{e.from} → {e.to} servers</span>
              </p>
              <p className="truncate text-xs text-ink-500">{e.reason} · CPU {e.cpu}%</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-xs tabular-nums text-ink-300">{formatClock(e.timestamp)}</p>
              <p className="text-xs tabular-nums text-ink-500">{toPercent(e.confidence)} confidence</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function ScalingActivity({ request, eventLimit = 5, showEvents = true, className = '' }) {
  return (
    <Panel title="Server scaling activity" description="Active servers over time and the latest agent decisions" icon={ArrowUpDown} className={className}>
      <AsyncBoundary
        request={request}
        skeleton={<ChartSkeleton height={200} />}
        isEmpty={(d) => d.series.length === 0}
        empty={{ icon: 'scaling', title: 'No scaling data yet', description: 'The server count will be charted here once the simulator reports.' }}
      >
        {(data) => (
          <>
            <TimeSeriesChart
              data={data.series}
              height={200}
              yDomain={[0, data.config.maxServers]}
              series={[{ key: 'servers', name: 'Active servers', color: COLORS.blue, curve: 'stepAfter', formatter: (v) => `${v} servers` }]}
            />
            {showEvents && (
              <div className="mt-3 border-t border-navy-700/60 pt-1">
                <ScalingEventList events={data.events.slice(0, eventLimit)} />
              </div>
            )}
          </>
        )}
      </AsyncBoundary>
    </Panel>
  );
}
