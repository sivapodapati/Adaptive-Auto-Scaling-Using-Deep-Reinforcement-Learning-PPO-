import { useState } from 'react';
import { useSettings } from '../context/SettingsContext';
import { useApi } from '../hooks/useApi';
import { getInfrastructure } from '../services/api';
import AsyncBoundary from '../components/AsyncBoundary';
import DataTable from '../components/DataTable';
import PageHeader from '../components/PageHeader';
import Panel from '../components/Panel';
import { ListSkeleton } from '../components/Skeleton';
import StatusBadge from '../components/StatusBadge';
import InfrastructureOverview from '../components/overview/InfrastructureOverview';
import { formatUptime } from '../utils/format';

const STATE_TONE = { running: 'ok', provisioning: 'info', draining: 'warn' };
const STATE_LABEL = { running: 'Running', provisioning: 'Starting', draining: 'Draining' };
const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'running', label: 'Running' },
  { id: 'provisioning', label: 'Starting' },
  { id: 'draining', label: 'Draining' },
];

const COLUMNS = [
  { key: 'id', header: 'Server', render: (s) => <span className="font-medium text-ink-100">{s.id}</span> },
  { key: 'state', header: 'State', render: (s) => <StatusBadge tone={STATE_TONE[s.state]}>{STATE_LABEL[s.state]}</StatusBadge> },
  { key: 'zone', header: 'Zone' },
  { key: 'instanceType', header: 'Instance type' },
  { key: 'cpu', header: 'CPU', align: 'right', render: (s) => `${s.cpu}%` },
  { key: 'memory', header: 'Memory', align: 'right', render: (s) => `${s.memory}%` },
  { key: 'uptime', header: 'Uptime', align: 'right', render: (s) => formatUptime(s.uptimeMinutes) },
];

export default function ServerInfrastructure() {
  const { settings } = useSettings();
  const infrastructure = useApi(getInfrastructure, { refreshMs: settings.refreshIntervalSec * 1000 });
  const [filter, setFilter] = useState('all');

  return (
    <>
      <PageHeader title="Server Infrastructure" description="Every server the autoscaler currently manages, with its state and resource usage." />
      <InfrastructureOverview request={infrastructure} />

      <Panel title="Servers" description="Filter by lifecycle state">
        <AsyncBoundary
          request={infrastructure}
          skeleton={<ListSkeleton rows={5} />}
          isEmpty={(d) => d.servers.length === 0}
          empty={{ icon: 'servers', title: 'No servers to list', description: 'Servers will be listed once the autoscaler provisions them.' }}
        >
          {(d) => {
            const rows = filter === 'all' ? d.servers : d.servers.filter((s) => s.state === filter);
            const count = (id) => (id === 'all' ? d.servers.length : d.servers.filter((s) => s.state === id).length);
            return (
              <>
                <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter servers by state">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilter(f.id)}
                      aria-pressed={filter === f.id}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors ${
                        filter === f.id ? 'bg-accent-blue/15 text-accent-cyan ring-accent-blue/40' : 'text-ink-300 ring-navy-600 hover:bg-navy-800'
                      }`}
                    >
                      {f.label} <span className="ml-1 tabular-nums text-ink-500">{count(f.id)}</span>
                    </button>
                  ))}
                </div>
                {rows.length ? (
                  <DataTable caption="Servers" columns={COLUMNS} rows={rows} minWidth={680} />
                ) : (
                  <p className="py-8 text-center text-sm text-ink-500">No servers are {STATE_LABEL[filter].toLowerCase()} right now.</p>
                )}
              </>
            );
          }}
        </AsyncBoundary>
      </Panel>
    </>
  );
}
