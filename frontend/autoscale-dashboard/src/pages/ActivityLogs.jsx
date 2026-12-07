import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { getActivities } from '../services/api';
import AsyncBoundary from '../components/AsyncBoundary';
import DataTable from '../components/DataTable';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import Panel from '../components/Panel';
import { ListSkeleton } from '../components/Skeleton';
import StatusBadge from '../components/StatusBadge';
import { getIcon } from '../components/iconMap';
import { timeAgo } from '../utils/format';
import { SEVERITY_TONE } from '../utils/tones';

const PAGE_SIZE = 15;
const SEVERITIES = [
  { id: 'all', label: 'All' },
  { id: 'info', label: 'Info' },
  { id: 'success', label: 'Success' },
  { id: 'warning', label: 'Warning' },
  { id: 'critical', label: 'Critical' },
];
const TYPE_LABEL = { scaling: 'Scaling', alert: 'Alert', agent: 'PPO agent', system: 'System', cost: 'Cost' };

const COLUMNS = [
  {
    key: 'timestamp',
    header: 'Time',
    className: 'w-32',
    render: (l) => <time dateTime={l.timestamp} title={new Date(l.timestamp).toLocaleString('en-GB')} className="whitespace-nowrap">{timeAgo(l.timestamp)}</time>,
  },
  {
    key: 'severity',
    header: 'Severity',
    className: 'w-28',
    render: (l) => <StatusBadge tone={SEVERITY_TONE[l.severity] ?? 'neutral'}>{l.severity[0].toUpperCase() + l.severity.slice(1)}</StatusBadge>,
  },
  {
    key: 'type',
    header: 'Source',
    className: 'w-36',
    render: (l) => {
      const Icon = getIcon(l.type);
      return <span className="inline-flex items-center gap-1.5"><Icon className="h-3.5 w-3.5 text-ink-500" aria-hidden />{TYPE_LABEL[l.type] ?? l.type}</span>;
    },
  },
  {
    key: 'title',
    header: 'Event',
    render: (l) => (
      <div>
        <p className="font-medium text-ink-100">{l.title}</p>
        <p className="text-xs text-ink-500">{l.description}</p>
      </div>
    ),
  },
];

function LogTable({ logs }) {
  const [severity, setSeverity] = useState('all');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter(
      (l) => (severity === 'all' || l.severity === severity) && (!q || `${l.title} ${l.description}`.toLowerCase().includes(q)),
    );
  }, [logs, severity, query]);

  const reset = () => {
    setSeverity('all');
    setQuery('');
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by severity">
          {SEVERITIES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => { setSeverity(s.id); setVisible(PAGE_SIZE); }}
              aria-pressed={severity === s.id}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors ${
                severity === s.id ? 'bg-accent-blue/15 text-accent-cyan ring-accent-blue/40' : 'text-ink-300 ring-navy-600 hover:bg-navy-800'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <label className="relative block w-full sm:w-64">
          <span className="sr-only">Search events</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setVisible(PAGE_SIZE); }}
            placeholder="Search events"
            className="w-full rounded-lg border border-navy-600 bg-navy-900 py-2 pl-9 pr-3 text-sm text-ink-100 placeholder:text-ink-500 focus:border-accent-cyan/60 focus:outline-none"
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="search" title="No events match these filters" description="Try a different severity or search term." action={{ label: 'Clear filters', onClick: reset }} />
      ) : (
        <>
          <DataTable caption="Activity logs" columns={COLUMNS} rows={filtered.slice(0, visible)} minWidth={680} />
          <div className="mt-4 flex items-center justify-between text-xs text-ink-500">
            <span>Showing {Math.min(visible, filtered.length)} of {filtered.length} events</span>
            {visible < filtered.length && (
              <button
                type="button"
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
                className="rounded-lg border border-navy-600 bg-navy-800 px-3 py-1.5 font-medium text-ink-100 transition-colors hover:border-accent-cyan/50 hover:text-accent-cyan"
              >
                Show more
              </button>
            )}
          </div>
        </>
      )}
    </>
  );
}

export default function ActivityLogs() {
  const logs = useApi(() => getActivities({ limit: 60 }));
  return (
    <>
      <PageHeader title="Activity Logs" description="Everything the autoscaler, the PPO agent and the platform have reported." />
      <Panel title="Event history" description="Newest first">
        <AsyncBoundary
          request={logs}
          skeleton={<ListSkeleton rows={8} />}
          empty={{ icon: 'logs', title: 'No events recorded', description: 'Events will be logged here as the system runs.' }}
        >
          {(items) => <LogTable logs={items} />}
        </AsyncBoundary>
      </Panel>
    </>
  );
}
