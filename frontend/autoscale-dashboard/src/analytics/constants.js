// Shared constants for the Analytics module.

export const COLORS = {
  ppo: '#6366f1', // indigo
  threshold: '#f59e0b', // amber
  cpu: '#0ea5e9',
  requests: '#8b5cf6',
  response: '#ef4444',
  servers: '#10b981',
  cost: '#f97316',
  sla: '#e11d48',
  grid: '#e2e8f0',
  axis: '#64748b',
  up: '#10b981',
  maintain: '#94a3b8',
  down: '#f59e0b',
  reward: '#6366f1',
  rewardAvg: '#0f172a',
};

// Response time (ms) above which a step counts as an SLA violation.
export const SLA_RESPONSE_TIME_MS = 300;

// PPO agent actions: 0 = Scale Down, 1 = Maintain, 2 = Scale Up
export const PPO_ACTION_MAP = { 0: 'down', 1: 'maintain', 2: 'up' };

// Threshold autoscaler actions: 1 = Scale Up, 0 = Maintain, -1 = Scale Down
export const THRESHOLD_ACTION_MAP = { 1: 'up', 0: 'maintain', '-1': 'down' };

// Canonical action metadata used by every chart/badge.
export const ACTION_META = {
  up: { key: 'up', label: 'Scale Up', color: COLORS.up },
  maintain: { key: 'maintain', label: 'Maintain', color: COLORS.maintain },
  down: { key: 'down', label: 'Scale Down', color: COLORS.down },
};

export const CONTROLLERS = {
  ppo: { id: 'ppo', name: 'PPO Agent', color: COLORS.ppo },
  threshold: { id: 'threshold', name: 'Threshold', color: COLORS.threshold },
};

// Time range options for the Performance Analytics page (5-minute steps).
export const STEP_MINUTES = 5;
export const RANGE_STEPS = { '6h': 72, '12h': 144, '24h': 288 };

// Metrics shown on the comparison page. `direction` tells us what "better" means:
//   lower  -> smaller value wins
//   higher -> larger value wins
//   target -> value closest to `target` wins (CPU utilisation)
//   neutral -> informational only, no better/worse judgement (action counts)
export const COMPARISON_METRICS = [
  { key: 'total_cost', label: 'Total Infrastructure Cost', prefix: '$', decimals: 2, direction: 'lower' },
  { key: 'avg_response_time', label: 'Average Response Time', suffix: ' ms', decimals: 1, direction: 'lower' },
  { key: 'avg_cpu_utilization', label: 'Average CPU Utilization', suffix: '%', decimals: 1, direction: 'target', target: 65 },
  { key: 'sla_violations', label: 'SLA Violations', decimals: 0, direction: 'lower' },
  { key: 'scale_up_actions', label: 'Scale-Up Actions', decimals: 0, direction: 'neutral' },
  { key: 'scale_down_actions', label: 'Scale-Down Actions', decimals: 0, direction: 'neutral' },
  { key: 'maintain_actions', label: 'Maintain Actions', decimals: 0, direction: 'neutral' },
];
