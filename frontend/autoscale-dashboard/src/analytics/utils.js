import { PPO_ACTION_MAP, THRESHOLD_ACTION_MAP } from './constants';

export const toNumber = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const round = (v, d = 2) => {
  const f = 10 ** d;
  return Math.round(v * f) / f;
};

export const sum = (arr) => arr.reduce((a, b) => a + b, 0);
export const mean = (arr) => (arr.length ? sum(arr) / arr.length : 0);

// Convert backend action codes into one canonical key: 'up' | 'maintain' | 'down'.
export const ppoActionToKey = (a) => PPO_ACTION_MAP[toNumber(a)] ?? 'maintain';
export const thresholdActionToKey = (a) => THRESHOLD_ACTION_MAP[toNumber(a)] ?? 'maintain';

export function movingAverage(values, window = 10) {
  return values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - window + 1), i + 1);
    return round(mean(slice), 2);
  });
}

export function formatNumber(value, decimals = 0) {
  return Number(value).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatMetricValue(metric, value) {
  return `${metric.prefix ?? ''}${formatNumber(value, metric.decimals ?? 0)}${metric.suffix ?? ''}`;
}

// Decide whether PPO beat the threshold autoscaler for a metric.
// Returns { status: 'better' | 'worse' | 'equal' | 'neutral', pct, diff }.
export function computeImprovement(metric, ppo, threshold) {
  const diff = ppo - threshold;
  if (metric.direction === 'neutral') return { status: 'neutral', pct: 0, diff };

  let status = 'equal';
  let pct = 0;

  if (metric.direction === 'lower') {
    status = ppo < threshold ? 'better' : ppo > threshold ? 'worse' : 'equal';
    pct = threshold !== 0 ? (Math.abs(diff) / Math.abs(threshold)) * 100 : 0;
  } else if (metric.direction === 'higher') {
    status = ppo > threshold ? 'better' : ppo < threshold ? 'worse' : 'equal';
    pct = threshold !== 0 ? (Math.abs(diff) / Math.abs(threshold)) * 100 : 0;
  } else if (metric.direction === 'target') {
    const dPpo = Math.abs(ppo - metric.target);
    const dThr = Math.abs(threshold - metric.target);
    status = dPpo < dThr ? 'better' : dPpo > dThr ? 'worse' : 'equal';
    pct = dThr !== 0 ? (Math.abs(dThr - dPpo) / dThr) * 100 : 0;
  }
  return { status, pct: round(pct, 1), diff };
}

// Aggregate normalised comparison rows into the same shape as
// autoscaler_comparison_summary.csv: [{ metric, ppo, threshold }].
export function summarizeRows(rows) {
  const count = (key, fn, action) => rows.filter((r) => fn(r[key]) === action).length;
  const line = (metric, ppo, threshold) => ({ metric, ppo: round(ppo, 2), threshold: round(threshold, 2) });

  return [
    line('total_cost', sum(rows.map((r) => toNumber(r.ppo_cost))), sum(rows.map((r) => toNumber(r.threshold_cost)))),
    line('avg_response_time', mean(rows.map((r) => toNumber(r.ppo_response_time))), mean(rows.map((r) => toNumber(r.threshold_response_time)))),
    line('avg_cpu_utilization', mean(rows.map((r) => toNumber(r.ppo_cpu))), mean(rows.map((r) => toNumber(r.threshold_cpu)))),
    line('sla_violations', sum(rows.map((r) => toNumber(r.ppo_sla_violation))), sum(rows.map((r) => toNumber(r.threshold_sla_violation)))),
    line('scale_up_actions', count('ppo_action', ppoActionToKey, 'up'), count('threshold_action', thresholdActionToKey, 'up')),
    line('scale_down_actions', count('ppo_action', ppoActionToKey, 'down'), count('threshold_action', thresholdActionToKey, 'down')),
    line('maintain_actions', count('ppo_action', ppoActionToKey, 'maintain'), count('threshold_action', thresholdActionToKey, 'maintain')),
  ];
}
