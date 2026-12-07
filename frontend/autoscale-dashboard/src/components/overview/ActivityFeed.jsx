import { Activity } from 'lucide-react';
import AsyncBoundary from '../AsyncBoundary';
import { getIcon } from '../iconMap';
import Panel from '../Panel';
import { ListSkeleton } from '../Skeleton';
import { timeAgo } from '../../utils/format';
import { SEVERITY_TONE, TONES } from '../../utils/tones';

export default function ActivityFeed({ request, className = '' }) {
  return (
    <Panel title="Recent system activities" description="Scaling, alerts and agent events" icon={Activity} className={className}>
      <AsyncBoundary
        request={request}
        skeleton={<ListSkeleton rows={5} />}
        empty={{ icon: 'logs', title: 'No activity yet', description: 'System events will be listed here as they happen.' }}
      >
        {(items) => (
          <ul className="max-h-[27rem] divide-y divide-navy-700/50 overflow-y-auto pr-1">
            {items.map((item) => {
              const tone = TONES[SEVERITY_TONE[item.severity] ?? 'neutral'];
              const Icon = getIcon(item.type);
              return (
                <li key={item.id} className="flex gap-3 py-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${tone.bg} ${tone.text} ${tone.ring}`}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink-100">{item.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-500">{item.description}</p>
                  </div>
                  <time dateTime={item.timestamp} className="shrink-0 whitespace-nowrap text-xs text-ink-500">
                    {timeAgo(item.timestamp)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </AsyncBoundary>
    </Panel>
  );
}
