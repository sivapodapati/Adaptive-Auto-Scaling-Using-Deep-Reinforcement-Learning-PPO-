import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { formatDelta, formatValue } from '../utils/format';
import { COLORS, STATUS_TONE, TONES, deltaTone } from '../utils/tones';
import { getIcon } from './iconMap';
import Sparkline from './Sparkline';
import StatusBadge from './StatusBadge';

/**
 * KPI card. Everything shown comes from the `metric` prop:
 * { id, label, icon, value, format, unit, decimals, delta, deltaLabel, polarity, caption, status, sparkline }
 */
export default function MetricCard({ metric, index = 0 }) {
  const Icon = getIcon(metric.icon);
  const value = formatValue(metric.value, metric.format, metric.decimals);
  const deltaText = formatDelta(metric.delta);
  const tone = deltaTone(metric.delta?.value, metric.polarity);
  const DeltaIcon = metric.delta?.value > 0 ? ArrowUpRight : metric.delta?.value < 0 ? ArrowDownRight : Minus;
  const statusTone = STATUS_TONE[metric.status];
  const sparkColor = metric.status === 'critical' ? COLORS.bad : metric.status === 'warn' ? COLORS.warn : COLORS.cyan;

  return (
    <article
      className="animate-rise rounded-xl border border-navy-700/70 bg-navy-850 p-5 shadow-panel"
      style={{ animationDelay: `${index * 60}ms` }}
      aria-label={metric.label}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-blue/10 text-accent-cyan ring-1 ring-inset ring-accent-blue/25">
            <Icon className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <h3 className="text-sm font-medium text-ink-300">{metric.label}</h3>
        </div>
        {statusTone && metric.status !== 'ok' && (
          <StatusBadge tone={statusTone}>{metric.status === 'critical' ? 'Critical' : 'Watch'}</StatusBadge>
        )}
      </div>

      <p className="mt-4 flex items-baseline gap-1.5">
        <span className="text-[30px] font-bold leading-none tabular-nums text-ink-100">{value}</span>
        {metric.unit && <span className="text-sm text-ink-500">{metric.unit}</span>}
      </p>

      <div className="mt-3">
        <Sparkline data={metric.sparkline} color={sparkColor} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        {deltaText && (
          <span className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${TONES[tone].text}`}>
            <DeltaIcon className="h-3.5 w-3.5" aria-hidden />
            {deltaText}
            <span className="ml-1 font-normal text-ink-500">{metric.deltaLabel}</span>
          </span>
        )}
        {metric.caption && <span className="text-ink-500">{metric.caption}</span>}
      </div>
    </article>
  );
}
