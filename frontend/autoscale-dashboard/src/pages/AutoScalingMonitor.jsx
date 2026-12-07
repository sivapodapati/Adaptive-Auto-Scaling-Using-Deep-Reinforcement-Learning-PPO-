import { SlidersHorizontal } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useApi } from '../hooks/useApi';
import { getScalingActivity } from '../services/api';
import AsyncBoundary from '../components/AsyncBoundary';
import DataTable from '../components/DataTable';
import PageHeader from '../components/PageHeader';
import Panel from '../components/Panel';
import { ListSkeleton } from '../components/Skeleton';
import StatusBadge from '../components/StatusBadge';
import ScalingActivity from '../components/overview/ScalingActivity';
import { formatClock, toPercent } from '../utils/format';

const COLUMNS = [
  { key: 'timestamp', header: 'Time', render: (e) => <span className="tabular-nums">{formatClock(e.timestamp)}</span> },
  {
    key: 'action',
    header: 'Action',
    render: (e) => <StatusBadge tone={e.action === 'scale_out' ? 'info' : 'ok'}>{e.action === 'scale_out' ? 'Scale out' : 'Scale in'}</StatusBadge>,
  },
  { key: 'change', header: 'Servers', render: (e) => <span className="tabular-nums text-ink-100">{e.from} → {e.to}</span> },
  { key: 'cpu', header: 'CPU at decision', align: 'right', render: (e) => `${e.cpu}%` },
  { key: 'reason', header: 'Reason' },
  { key: 'confidence', header: 'Confidence', align: 'right', render: (e) => toPercent(e.confidence) },
];

export default function AutoScalingMonitor() {
  const { settings } = useSettings();
  const scaling = useApi(() => getScalingActivity({ limit: 25 }), { refreshMs: settings.refreshIntervalSec * 1000 });

  return (
    <>
      <PageHeader title="Auto Scaling Monitor" description="Every scale-out and scale-in decision made by the PPO policy, with the CPU level that triggered it." />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ScalingActivity request={scaling} showEvents={false} className="xl:col-span-2" />

        <Panel title="Policy limits" description="Guardrails the agent works within" icon={SlidersHorizontal}>
          <AsyncBoundary request={scaling} skeleton={<ListSkeleton rows={4} />} isEmpty={() => false}>
            {({ config }) => (
              <dl className="divide-y divide-navy-700/50 text-sm">
                {[
                  ['Policy', config.policy],
                  ['Minimum servers', config.minServers],
                  ['Maximum servers', config.maxServers],
                  ['Target CPU', `${config.targetCpu}%`],
                  ['Decision interval', `${config.decisionIntervalSeconds} s`],
                  ['Cool-down', `${config.cooldownSeconds} s`],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <dt className="text-ink-500">{label}</dt>
                    <dd className="font-medium tabular-nums text-ink-100">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </AsyncBoundary>
        </Panel>
      </div>

      <Panel title="Scaling decisions" description="Newest first">
        <AsyncBoundary
          request={scaling}
          skeleton={<ListSkeleton rows={5} />}
          isEmpty={(d) => d.events.length === 0}
          empty={{ icon: 'scaling', title: 'No scaling decisions yet', description: 'Decisions are listed here as soon as the agent changes the fleet size.' }}
        >
          {(d) => <DataTable caption="Scaling decisions" columns={COLUMNS} rows={d.events} minWidth={720} />}
        </AsyncBoundary>
      </Panel>
    </>
  );
}
