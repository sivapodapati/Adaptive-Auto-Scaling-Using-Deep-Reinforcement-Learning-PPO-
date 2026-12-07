import { Server } from 'lucide-react';
import AsyncBoundary from '../AsyncBoundary';
import Panel from '../Panel';
import { Skeleton } from '../Skeleton';
import { formatValue } from '../../utils/format';
import { COLORS } from '../../utils/tones';

const STATE_STYLES = {
  running: { tile: 'border-navy-600 bg-navy-800', label: 'Running', swatch: 'bg-accent-blue' },
  provisioning: { tile: 'border-dashed border-accent-cyan/60 bg-accent-cyan/5 animate-pulse-dot', label: 'Starting', swatch: 'bg-accent-cyan' },
  draining: { tile: 'border-warn/40 bg-warn/5', label: 'Draining', swatch: 'bg-warn' },
};

const barColor = (cpu) => (cpu > 92 ? COLORS.bad : cpu > 80 ? COLORS.warn : COLORS.blue);

function SummaryTile({ label, value, hint }) {
  return (
    <div className="rounded-lg bg-navy-800/70 px-3 py-2.5 ring-1 ring-inset ring-navy-700/60">
      <p className="text-xs text-ink-500">{label}</p>
      <p className="mt-0.5 text-lg font-bold tabular-nums text-ink-100">{value}</p>
      {hint && <p className="text-[11px] text-ink-500">{hint}</p>}
    </div>
  );
}

function ServerTile({ server }) {
  const style = STATE_STYLES[server.state] ?? STATE_STYLES.running;
  return (
    <li
      title={`${server.id} · ${style.label} · CPU ${server.cpu}%`}
      className={`flex h-14 flex-col justify-between rounded-md border px-1.5 py-1.5 ${style.tile}`}
    >
      <span className="flex items-center justify-between text-[10px] tabular-nums text-ink-500">
        {server.id.replace('srv-', '')}
        <Server className="h-2.5 w-2.5" aria-hidden />
      </span>
      <span className="text-xs font-semibold tabular-nums text-ink-100">{Math.round(server.cpu)}%</span>
      <span className="h-1 w-full overflow-hidden rounded-full bg-navy-700">
        <span className="block h-full rounded-full" style={{ width: `${Math.min(100, server.cpu)}%`, background: barColor(server.cpu) }} />
      </span>
    </li>
  );
}

export function FleetView({ data }) {
  const { summary, servers } = data;
  const slots = Math.max(summary.max, servers.length);
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryTile label="Running" value={formatValue(summary.running)} hint={`Minimum ${summary.min}`} />
        <SummaryTile label="Starting" value={formatValue(summary.provisioning)} hint="Being provisioned" />
        <SummaryTile label="Draining" value={formatValue(summary.draining)} hint="Finishing requests" />
        <SummaryTile label="Fleet size" value={`${summary.running + summary.provisioning} / ${summary.max}`} hint="Of maximum capacity" />
      </div>

      <ul className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10" aria-label="Server fleet">
        {Array.from({ length: slots }, (_, i) =>
          servers[i] ? (
            <ServerTile key={servers[i].id} server={servers[i]} />
          ) : (
            <li key={`empty-${i}`} className="h-14 rounded-md border border-dashed border-navy-700 opacity-60" aria-label="Unused slot" />
          ),
        )}
      </ul>

      <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-ink-300">
        {Object.entries(STATE_STYLES).map(([key, s]) => (
          <li key={key} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-sm ${s.swatch}`} aria-hidden />
            {s.label}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm border border-dashed border-ink-500" aria-hidden />
          Unused slot
        </li>
      </ul>
    </div>
  );
}

function InfraSkeleton() {
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[72px]" />)}
      </div>
      <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10">
        {Array.from({ length: 20 }, (_, i) => <Skeleton key={i} className="h-14" />)}
      </div>
    </div>
  );
}

export default function InfrastructureOverview({ request, className = '' }) {
  const cluster = request.data?.cluster;
  return (
    <Panel
      title="Cloud infrastructure overview"
      description={cluster ? `${cluster.name} · ${cluster.region}` : 'Server fleet managed by the autoscaler'}
      icon={Server}
      className={className}
    >
      <AsyncBoundary
        request={request}
        skeleton={<InfraSkeleton />}
        isEmpty={(d) => d.servers.length === 0}
        empty={{ icon: 'servers', title: 'No servers running', description: 'The fleet is empty. Servers will appear here once the autoscaler provisions them.' }}
      >
        {(data) => <FleetView data={data} />}
      </AsyncBoundary>
    </Panel>
  );
}
