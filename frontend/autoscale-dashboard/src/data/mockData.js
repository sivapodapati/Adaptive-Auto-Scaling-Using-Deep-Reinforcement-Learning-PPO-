/**
 * Structured mock data for the dashboard.
 *
 * Every export named build*() returns the exact JSON shape the UI expects, so
 * the real backend only needs to return the same shapes (see README → "API contract").
 * Values come from one small deterministic simulation, so charts, KPI cards and the
 * server fleet always agree with each other and move smoothly while polling.
 */

export const CLUSTER = {
  name: 'prod-web-cluster',
  region: 'ap-south-1',
  minServers: 2,
  maxServers: 20,
  serverCapacityRps: 800,
  costPerServerHour: 0.096,
  slaResponseMs: 250,
  targetCpu: 65,
  warnCpu: 80,
  stepSeconds: 30,
  windowPoints: 30,
};

const MOCK_STEP_MS = 5000; // one simulated 30 s step per 5 s of real time
const SESSION_START = Date.now();
const BASE_INDEX = 4000;

/* ---------- helpers ---------- */

const rand = (n) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;
const pad2 = (n) => String(n).padStart(2, '0');
const fmtTime = (ms) => new Date(ms).toLocaleTimeString('en-GB', { hour12: false });
const currentTick = () => Math.floor((Date.now() - SESSION_START) / MOCK_STEP_MS);

/* ---------- tiny cloud simulation (PPO-controlled cluster) ---------- */

function workloadAt(i) {
  const wave = 4600 + 2800 * Math.sin(i / 16) + 1200 * Math.sin(i / 5.5);
  const burst = i % 53 < 4 ? 2600 : 0;
  const noise = (rand(i) - 0.5) * 500;
  return Math.max(900, Math.round(wave + burst + noise));
}

function serversAt(i) {
  // PPO looks slightly ahead, so it blends the current and upcoming load.
  const blended = 0.6 * workloadAt(i) + 0.4 * workloadAt(i + 2);
  return clamp(Math.round(blended / (CLUSTER.serverCapacityRps * 0.62)), CLUSTER.minServers, CLUSTER.maxServers);
}

function cpuAt(i) {
  const raw = (workloadAt(i) / (serversAt(i) * CLUSTER.serverCapacityRps)) * 100;
  return clamp(raw + (rand(i + 7) - 0.5) * 4, 5, 99);
}

function responseAt(i) {
  const c = cpuAt(i) / 100;
  return Math.round(82 + Math.pow(c, 4) * 420 + rand(i + 3) * 14);
}

function samples(points = CLUSTER.windowPoints) {
  const end = BASE_INDEX + currentTick();
  const now = Date.now();
  return Array.from({ length: points }, (_, k) => {
    const i = end - (points - 1 - k);
    return {
      i,
      ts: now - (points - 1 - k) * CLUSTER.stepSeconds * 1000,
      workload: workloadAt(i),
      servers: serversAt(i),
      cpu: cpuAt(i),
      responseMs: responseAt(i),
    };
  });
}

/* ---------- KPI cards ---------- */

const isViolation = (p) => p.responseMs > CLUSTER.slaResponseMs;

const KPI_DEFINITIONS = [
  {
    id: 'activeServers',
    label: 'Active servers',
    icon: 'servers',
    format: 'integer',
    unit: '',
    polarity: 'neutral',
    deltaType: 'absolute',
    read: (p) => p.servers,
    caption: () => `Allowed range ${CLUSTER.minServers}–${CLUSTER.maxServers}`,
  },
  {
    id: 'cpuUtilization',
    label: 'CPU utilization',
    icon: 'cpu',
    format: 'percent',
    unit: '%',
    decimals: 1,
    polarity: 'neutral',
    deltaType: 'percent',
    read: (p) => p.cpu,
    caption: () => `Target ${CLUSTER.targetCpu}%`,
    status: (v) => (v > 92 ? 'critical' : v > CLUSTER.warnCpu ? 'warn' : 'ok'),
  },
  {
    id: 'incomingRequests',
    label: 'Incoming requests',
    icon: 'requests',
    format: 'integer',
    unit: 'req/s',
    polarity: 'neutral',
    deltaType: 'percent',
    read: (p) => p.workload,
    caption: (p) => `Capacity ${(p.servers * CLUSTER.serverCapacityRps).toLocaleString('en-US')} req/s`,
  },
  {
    id: 'responseTime',
    label: 'Avg. response time',
    icon: 'responseTime',
    format: 'integer',
    unit: 'ms',
    polarity: 'up-bad',
    deltaType: 'percent',
    read: (p) => p.responseMs,
    caption: () => `SLA limit ${CLUSTER.slaResponseMs} ms`,
    status: (v) => (v > CLUSTER.slaResponseMs ? 'critical' : v > CLUSTER.slaResponseMs * 0.8 ? 'warn' : 'ok'),
  },
  {
    id: 'infrastructureCost',
    label: 'Estimated infrastructure cost',
    icon: 'cost',
    format: 'currency',
    unit: '/hr',
    decimals: 2,
    polarity: 'up-bad',
    deltaType: 'percent',
    read: (p) => p.servers * CLUSTER.costPerServerHour,
    caption: (p) => `About $${(p.servers * CLUSTER.costPerServerHour * 24).toFixed(0)} per day at this size`,
  },
  {
    id: 'slaViolations',
    label: 'SLA violations',
    icon: 'sla',
    format: 'integer',
    unit: 'in 15 min',
    polarity: 'up-bad',
    deltaType: 'absolute',
    windowed: true,
    caption: () => `Responses slower than ${CLUSTER.slaResponseMs} ms`,
    status: (v) => (v > 5 ? 'critical' : v > 0 ? 'warn' : 'ok'),
  },
];

export function buildKpis({ empty = false } = {}) {
  const all = samples(60);
  const earlierWindow = all.slice(0, 30);
  const recent = all.slice(30);
  const last = recent[recent.length - 1];
  const fiveMinAgo = recent[recent.length - 11];

  return KPI_DEFINITIONS.map((def) => {
    const base = {
      id: def.id,
      label: def.label,
      icon: def.icon,
      format: def.format,
      unit: def.unit,
      decimals: def.decimals,
      polarity: def.polarity,
    };
    if (empty) {
      return { ...base, value: null, delta: null, deltaLabel: '', caption: '', status: 'ok', sparkline: [] };
    }

    let value;
    let previous;
    let sparkline;
    let deltaLabel = 'vs 5 min ago';

    if (def.windowed) {
      value = recent.filter(isViolation).length;
      previous = earlierWindow.filter(isViolation).length;
      sparkline = recent.map((_, k) => recent.slice(0, k + 1).filter(isViolation).length);
      deltaLabel = 'vs previous 15 min';
    } else {
      value = def.read(last);
      previous = def.read(fiveMinAgo);
      sparkline = recent.slice(-24).map((p) => round2(def.read(p)));
    }

    const diff = value - previous;
    const deltaValue = def.deltaType === 'percent' ? (previous ? (diff / previous) * 100 : 0) : diff;

    return {
      ...base,
      value: def.format === 'currency' ? round2(value) : round1(value),
      delta: { value: round1(deltaValue), type: def.deltaType },
      deltaLabel,
      caption: def.caption(last),
      status: def.status ? def.status(value) : 'ok',
      sparkline,
    };
  });
}

/* ---------- time series ---------- */

export function buildCpuMetrics({ empty = false } = {}) {
  return {
    meta: { unit: '%', target: CLUSTER.targetCpu, warnAt: CLUSTER.warnCpu, intervalSeconds: CLUSTER.stepSeconds },
    points: empty ? [] : samples().map((p) => ({ time: fmtTime(p.ts), value: round1(p.cpu) })),
  };
}

export function buildWorkloadMetrics({ empty = false } = {}) {
  return {
    meta: { unit: 'req/s', intervalSeconds: CLUSTER.stepSeconds },
    points: empty
      ? []
      : samples().map((p) => ({
          time: fmtTime(p.ts),
          requests: p.workload,
          capacity: p.servers * CLUSTER.serverCapacityRps,
        })),
  };
}

/* ---------- scaling activity ---------- */

export function buildScalingActivity({ empty = false, limit = 8 } = {}) {
  const config = {
    minServers: CLUSTER.minServers,
    maxServers: CLUSTER.maxServers,
    targetCpu: CLUSTER.targetCpu,
    cooldownSeconds: CLUSTER.stepSeconds,
    decisionIntervalSeconds: CLUSTER.stepSeconds,
    policy: 'PPO',
  };
  if (empty) return { config, series: [], events: [] };

  const history = samples(150);
  const events = [];
  for (let k = history.length - 1; k > 0 && events.length < limit; k--) {
    const cur = history[k];
    const prev = history[k - 1];
    if (cur.servers === prev.servers) continue;
    const out = cur.servers > prev.servers;
    events.push({
      id: `evt-${cur.i}`,
      timestamp: new Date(cur.ts).toISOString(),
      action: out ? 'scale_out' : 'scale_in',
      from: prev.servers,
      to: cur.servers,
      delta: cur.servers - prev.servers,
      cpu: round1(cur.cpu),
      reason: out
        ? cur.cpu > CLUSTER.targetCpu
          ? 'CPU above target'
          : 'Predicted traffic increase'
        : 'Spare capacity can be released',
      confidence: round2(0.62 + rand(cur.i + 11) * 0.34),
      policy: 'PPO',
    });
  }

  return {
    config,
    series: history.slice(-CLUSTER.windowPoints).map((p) => ({ time: fmtTime(p.ts), servers: p.servers })),
    events,
  };
}

/* ---------- activity feed / logs ---------- */

const pick = (n, a, b) => a + Math.floor(rand(n) * (b - a + 1));

const LOG_TEMPLATES = [
  (n) => {
    const from = pick(n, 3, 12);
    return {
      type: 'scaling',
      severity: 'info',
      title: `Scaled out from ${from} to ${from + pick(n + 1, 1, 3)} servers`,
      description: 'PPO agent added capacity ahead of a predicted traffic increase.',
    };
  },
  (n) => {
    const from = pick(n, 6, 16);
    return {
      type: 'scaling',
      severity: 'info',
      title: `Scaled in from ${from} to ${from - pick(n + 1, 1, 2)} servers`,
      description: 'Sustained low utilization. Spare capacity was released to cut cost.',
    };
  },
  (n) => ({
    type: 'alert',
    severity: 'warning',
    title: `CPU above ${CLUSTER.warnCpu}% on ${pick(n, 2, 5)} servers`,
    description: 'Load is rising faster than capacity. The agent is evaluating a scale-out.',
  }),
  (n) => ({
    type: 'alert',
    severity: 'critical',
    title: 'Response time exceeded SLA',
    description: `p95 reached ${pick(n, 262, 318)} ms for ${pick(n + 1, 1, 3)} minutes (limit ${CLUSTER.slaResponseMs} ms).`,
  }),
  () => ({
    type: 'agent',
    severity: 'info',
    title: 'Policy checkpoint loaded',
    description: 'ppo_autoscaler_v3 is serving scaling decisions.',
  }),
  (n) => ({
    type: 'cost',
    severity: 'info',
    title: 'Hourly cost estimate updated',
    description: `Projected spend is $${(pick(n, 8, 19) / 10 + 0.4).toFixed(2)} per hour at the current fleet size.`,
  }),
  () => ({
    type: 'system',
    severity: 'success',
    title: 'Health checks passed',
    description: 'All running servers reported healthy.',
  }),
];

export function buildActivities({ empty = false, limit = 8 } = {}) {
  if (empty) return [];
  const now = Date.now();
  return Array.from({ length: limit }, (_, n) => {
    const template = LOG_TEMPLATES[(n * 5 + Math.floor(rand(n) * 3)) % LOG_TEMPLATES.length];
    const minutesAgo = Math.round(n * 7 + rand(n + 9) * 5) + 1;
    return {
      id: `act-${n}`,
      ...template(n * 13 + 5),
      timestamp: new Date(now - minutesAgo * 60 * 1000).toISOString(),
    };
  });
}

/* ---------- PPO agent ---------- */

const ACTION_LABELS = { scale_in: 'Scale in', hold: 'Hold', scale_out: 'Scale out' };

export function buildAgentStatus({ empty = false } = {}) {
  if (empty) return null;
  const [prev, last] = samples(2);
  const delta = last.servers - prev.servers;
  const action = delta > 0 ? 'scale_out' : delta < 0 ? 'scale_in' : 'hold';

  const logits = {
    scale_in: (CLUSTER.targetCpu - last.cpu) / 10 + (action === 'scale_in' ? 1.4 : 0),
    hold: 1.1 - Math.abs(last.cpu - CLUSTER.targetCpu) / 18 + (action === 'hold' ? 1.4 : 0),
    scale_out: (last.cpu - CLUSTER.targetCpu) / 10 + (action === 'scale_out' ? 1.4 : 0),
  };
  const exps = Object.fromEntries(Object.entries(logits).map(([k, v]) => [k, Math.exp(v)]));
  const total = Object.values(exps).reduce((a, b) => a + b, 0);
  const actionProbabilities = ['scale_in', 'hold', 'scale_out'].map((id) => ({
    id,
    label: ACTION_LABELS[id],
    probability: round2(exps[id] / total),
  }));

  return {
    status: 'active',
    statusLabel: 'Serving decisions',
    mode: 'Inference',
    modelVersion: 'ppo_autoscaler_v3',
    algorithm: 'PPO · Stable-Baselines3',
    lastDecision: {
      action,
      label: ACTION_LABELS[action],
      delta,
      confidence: actionProbabilities.find((a) => a.id === action).probability,
      timestamp: new Date(last.ts).toISOString(),
    },
    actionProbabilities,
    stats: [
      { label: 'Training timesteps', value: '2,000,000' },
      { label: 'Mean episode reward', value: '+184.6' },
      { label: 'Decision interval', value: `${CLUSTER.stepSeconds} s` },
      { label: 'Inference latency', value: '4 ms' },
      { label: 'Observation features', value: '8' },
    ],
  };
}

/* ---------- infrastructure ---------- */

export function buildInfrastructure({ empty = false } = {}) {
  const cluster = { name: CLUSTER.name, region: CLUSTER.region };
  const summary = (servers) => ({
    running: servers.filter((s) => s.state === 'running').length,
    provisioning: servers.filter((s) => s.state === 'provisioning').length,
    draining: servers.filter((s) => s.state === 'draining').length,
    min: CLUSTER.minServers,
    max: CLUSTER.maxServers,
  });
  if (empty) return { cluster, summary: summary([]), servers: [] };

  const [prev, last] = samples(2);
  const delta = last.servers - prev.servers;
  const provisioning = delta > 0 ? delta : 0;
  const draining = delta < 0 ? -delta : 0;
  const zones = ['a', 'b', 'c'].map((z) => `${CLUSTER.region}${z}`);

  const make = (n, state) => {
    const cpu =
      state === 'running'
        ? clamp(last.cpu + (rand(last.i * 31 + n) - 0.5) * 14, 4, 99)
        : state === 'draining'
          ? 3 + rand(n + 2) * 8
          : 1 + rand(n + 3) * 6;
    return {
      id: `srv-${pad2(n + 1)}`,
      state,
      zone: zones[n % zones.length],
      instanceType: 'm5.large',
      cpu: round1(cpu),
      memory: round1(clamp(cpu * 0.78 + 12 + rand(n + 5) * 8, 8, 96)),
      uptimeMinutes: state === 'provisioning' ? 0 : Math.round(25 + rand(n + 17) * 900),
    };
  };

  const servers = [
    ...Array.from({ length: last.servers }, (_, n) => make(n, n >= last.servers - provisioning ? 'provisioning' : 'running')),
    ...Array.from({ length: draining }, (_, n) => make(last.servers + n, 'draining')),
  ];
  return { cluster, summary: summary(servers), servers };
}

/* ---------- top bar ---------- */

export function buildSystemStatus() {
  const last = samples(1)[0];
  const degraded = last.responseMs > CLUSTER.slaResponseMs;
  return {
    state: degraded ? 'degraded' : 'operational',
    label: degraded ? 'Degraded performance' : 'All systems operational',
    checks: [
      { name: 'Cloud simulator', status: 'ok' },
      { name: 'PPO inference', status: 'ok' },
      { name: 'Metrics pipeline', status: degraded ? 'warn' : 'ok' },
    ],
  };
}

export function buildNotifications({ empty = false } = {}) {
  if (empty) return [];
  const now = Date.now();
  const minutes = (m) => new Date(now - m * 60000).toISOString();
  return [
    { id: 'n1', severity: 'critical', title: 'Response time exceeded SLA', timestamp: minutes(6), read: false },
    { id: 'n2', severity: 'warning', title: 'CPU above 80% on 3 servers', timestamp: minutes(19), read: false },
    { id: 'n3', severity: 'info', title: 'Policy checkpoint loaded', timestamp: minutes(54), read: true },
    { id: 'n4', severity: 'success', title: 'Daily cost report is ready', timestamp: minutes(180), read: true },
  ];
}

export function buildCurrentUser() {
  return { name: 'Admin User', role: 'Cloud operator', initials: 'AU' };
}

/* ---------- analytics (24 hours) ---------- */

const hourlyWorkload = (h) => Math.max(1200, 4300 + 3000 * Math.sin(((h - 7) / 24) * 2 * Math.PI) + (rand(h + 40) - 0.5) * 700);

function hourLabels() {
  const nowHour = new Date().getHours();
  return Array.from({ length: 24 }, (_, k) => (nowHour - 23 + k + 24) % 24);
}

export function buildPerformanceAnalytics({ empty = false } = {}) {
  const meta = { rangeLabel: 'Last 24 hours', slaMs: CLUSTER.slaResponseMs, targetCpu: CLUSTER.targetCpu };
  if (empty) return { meta, summary: [], points: [] };

  const points = hourLabels().map((h) => {
    const w = hourlyWorkload(h);
    const servers = clamp(Math.round(w / (CLUSTER.serverCapacityRps * 0.62)), CLUSTER.minServers, CLUSTER.maxServers);
    const cpu = clamp((w / (servers * CLUSTER.serverCapacityRps)) * 100 + (rand(h + 5) - 0.5) * 6, 10, 98);
    const p50 = Math.round(82 + Math.pow(cpu / 100, 4) * 420);
    return {
      time: `${pad2(h)}:00`,
      requests: Math.round(w),
      cpu: round1(cpu),
      p50,
      p95: Math.round(p50 * (1.45 + rand(h + 9) * 0.3)),
      cost: round2(servers * CLUSTER.costPerServerHour),
      violations: p50 * 1.6 > CLUSTER.slaResponseMs ? Math.round(rand(h + 21) * 6) : 0,
    };
  });

  const avg = (key) => points.reduce((s, p) => s + p[key], 0) / points.length;
  const totalViolations = points.reduce((s, p) => s + p.violations, 0);

  const card = (id, label, icon, value, format, unit, polarity, caption, decimals) => ({
    id, label, icon, value, format, unit, polarity, decimals, caption, delta: null, deltaLabel: '', status: 'ok', sparkline: [],
  });

  return {
    meta,
    summary: [
      card('avgResponse', 'Avg. response time (p50)', 'responseTime', round1(avg('p50')), 'integer', 'ms', 'up-bad', `SLA limit ${CLUSTER.slaResponseMs} ms`),
      card('p95Response', 'p95 response time', 'responseTime', round1(avg('p95')), 'integer', 'ms', 'up-bad', 'Average across 24 hours'),
      card('avgCost', 'Avg. infrastructure cost', 'cost', round2(avg('cost')), 'currency', '/hr', 'up-bad', `About $${(avg('cost') * 24).toFixed(0)} per day`, 2),
      card('totalViolations', 'SLA violations', 'sla', totalViolations, 'integer', 'in 24 h', 'up-bad', 'Responses slower than the SLA limit'),
    ],
    points,
  };
}

/* ---------- PPO vs threshold ---------- */

export function buildPolicyComparison({ empty = false } = {}) {
  const chartViews = [
    { id: 'cost', label: 'Cost', unit: '$/hr', ppoKey: 'ppoCost', thresholdKey: 'thresholdCost', format: 'currency', decimals: 2 },
    { id: 'servers', label: 'Active servers', unit: 'servers', ppoKey: 'ppoServers', thresholdKey: 'thresholdServers', format: 'integer' },
    { id: 'response', label: 'Response time', unit: 'ms', ppoKey: 'ppoResponse', thresholdKey: 'thresholdResponse', format: 'integer' },
  ];
  if (empty) return { metrics: [], chartViews, points: [] };

  const metrics = [
    { id: 'cost', label: 'Avg. infrastructure cost', unit: '/hr', format: 'currency', decimals: 2, ppo: 1.18, threshold: 1.46, lowerIsBetter: true },
    { id: 'response', label: 'Avg. response time', unit: 'ms', format: 'integer', ppo: 148, threshold: 191, lowerIsBetter: true },
    { id: 'p95', label: 'p95 response time', unit: 'ms', format: 'integer', ppo: 231, threshold: 342, lowerIsBetter: true },
    { id: 'sla', label: 'SLA violations', unit: 'per day', format: 'integer', ppo: 6, threshold: 31, lowerIsBetter: true },
    { id: 'actions', label: 'Scaling actions', unit: 'per day', format: 'integer', ppo: 74, threshold: 112, lowerIsBetter: true },
    { id: 'utilization', label: 'Capacity utilization', unit: '%', format: 'percent', decimals: 1, ppo: 63.4, threshold: 55.1, lowerIsBetter: false },
  ];

  const points = hourLabels().map((h, k, all) => {
    const w = hourlyWorkload(h);
    const wPrev = hourlyWorkload(all[Math.max(0, k - 1)]);
    const cap = CLUSTER.serverCapacityRps;
    const ppoServers = clamp(Math.round(w / (cap * 0.62)), CLUSTER.minServers, CLUSTER.maxServers);
    const thresholdServers = clamp(Math.ceil(wPrev / (cap * 0.5)), CLUSTER.minServers, CLUSTER.maxServers);
    const response = (servers) => Math.round(82 + Math.pow(clamp(w / (servers * cap), 0.05, 1.1), 4) * 420);
    return {
      time: `${pad2(h)}:00`,
      ppoServers,
      thresholdServers,
      ppoCost: round2(ppoServers * CLUSTER.costPerServerHour),
      thresholdCost: round2(thresholdServers * CLUSTER.costPerServerHour),
      ppoResponse: response(ppoServers),
      thresholdResponse: response(thresholdServers),
    };
  });

  return { metrics, chartViews, points };
}
