import { Brain } from 'lucide-react';
import AsyncBoundary from '../AsyncBoundary';
import { getIcon } from '../iconMap';
import Panel from '../Panel';
import StatusBadge from '../StatusBadge';
import { Skeleton } from '../Skeleton';
import { formatClock, toPercent } from '../../utils/format';

const AGENT_TONE = { active: 'ok', idle: 'neutral', training: 'info', error: 'bad' };

function AgentSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-20" />
      <Skeleton className="h-24" />
      <Skeleton className="h-28" />
    </div>
  );
}

export default function PPOAgentStatus({ request, className = '' }) {
  return (
    <Panel
      title="PPO agent status"
      description="Latest decision from the trained policy"
      icon={Brain}
      className={className}
      actions={
        request.data && (
          <StatusBadge tone={AGENT_TONE[request.data.status] ?? 'neutral'} pulse={request.data.status === 'active'}>
            {request.data.statusLabel}
          </StatusBadge>
        )
      }
    >
      <AsyncBoundary
        request={request}
        skeleton={<AgentSkeleton />}
        isEmpty={(d) => !d}
        empty={{ icon: 'agent', title: 'Agent has not reported yet', description: 'Status appears once the PPO model is loaded and serving decisions.' }}
      >
        {(agent) => {
          const Icon = getIcon(agent.lastDecision.action);
          const top = Math.max(...agent.actionProbabilities.map((a) => a.probability));
          return (
            <div className="space-y-5">
              <div className="flex items-center gap-4 rounded-lg bg-navy-800/70 p-4 ring-1 ring-inset ring-navy-700/60">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-cyan/10 text-accent-cyan ring-1 ring-inset ring-accent-cyan/25">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-ink-500">Latest decision</p>
                  <p className="truncate text-lg font-bold text-ink-100">
                    {agent.lastDecision.label}
                    {agent.lastDecision.delta !== 0 && (
                      <span className="ml-2 tabular-nums text-accent-cyan">
                        {agent.lastDecision.delta > 0 ? '+' : '−'}{Math.abs(agent.lastDecision.delta)}
                      </span>
                    )}
                  </p>
                  <p className="text-xs tabular-nums text-ink-500">
                    {formatClock(agent.lastDecision.timestamp)} · {toPercent(agent.lastDecision.confidence)} confidence
                  </p>
                </div>
              </div>

              <div>
                <h3 className="mb-2.5 text-xs font-medium text-ink-300">Action probabilities</h3>
                <ul className="space-y-2.5">
                  {agent.actionProbabilities.map((a) => (
                    <li key={a.id}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className={a.probability === top ? 'font-semibold text-ink-100' : 'text-ink-300'}>{a.label}</span>
                        <span className="tabular-nums text-ink-300">{toPercent(a.probability)}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-navy-700" role="presentation">
                        <div
                          className={`h-full rounded-full transition-[width] duration-500 ${a.probability === top ? 'bg-accent-cyan' : 'bg-accent-blue/60'}`}
                          style={{ width: toPercent(a.probability) }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <dl className="divide-y divide-navy-700/50 text-xs">
                <div className="flex justify-between gap-4 pb-2">
                  <dt className="text-ink-500">Model</dt>
                  <dd className="truncate font-medium text-ink-100">{agent.modelVersion}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-ink-500">Algorithm</dt>
                  <dd className="truncate text-ink-300">{agent.algorithm}</dd>
                </div>
                {agent.stats.map((s) => (
                  <div key={s.label} className="flex justify-between gap-4 py-2 last:pb-0">
                    <dt className="text-ink-500">{s.label}</dt>
                    <dd className="tabular-nums text-ink-300">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        }}
      </AsyncBoundary>
    </Panel>
  );
}
