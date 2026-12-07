// Analytics service layer.
//
// Components never touch mock data or fetch() directly; they call the three public
// functions at the bottom (getPerformanceAnalytics, getComparisonData, getPPOPerformance).
//
// TO CONNECT THE REAL BACKEND:
//   1. Set analyticsConfig.useMock = false.
//   2. Point analyticsConfig.endpoints at wherever you serve the two CSVs
//      (autoscaler_comparison.csv, autoscaler_comparison_summary.csv) and the PPO
//      training history. Only the four `fetch*` loaders below need to change.

import {
  mockActionPhases,
  mockComparisonRows,
  mockComparisonSummaryRows,
  mockTrainingConfig,
  mockTrainingEpisodes,
} from '../data/analyticsMockData';
import { COMPARISON_METRICS, RANGE_STEPS } from '../constants';
import {
  computeImprovement,
  mean,
  movingAverage,
  ppoActionToKey,
  round,
  sum,
  summarizeRows,
  thresholdActionToKey,
  toNumber,
} from '../utils';

export const analyticsConfig = {
  useMock: true,
  baseUrl: '/api/analytics',
  mockLatencyMs: 350,
  endpoints: {
    comparisonCsv: '/autoscaler_comparison.csv',
    summaryCsv: '/autoscaler_comparison_summary.csv',
    trainingEpisodes: '/ppo/training-episodes', // JSON: [{ episode, reward, episode_length }]
    actionPhases: '/ppo/action-phases', // JSON: [{ phase, scale_down, maintain, scale_up }]
    trainingConfig: '/ppo/config', // JSON: [{ label, value }]
  },
};

// ---------------------------------------------------------------------------
// Low-level loaders (swap these for real API calls)
// ---------------------------------------------------------------------------

const delay = (ms = analyticsConfig.mockLatencyMs) => new Promise((resolve) => setTimeout(resolve, ms));
const url = (path) => `${analyticsConfig.baseUrl}${path}`;

async function fetchJson(path) {
  const res = await fetch(url(path));
  if (!res.ok) throw new Error(`Request failed (${res.status}) for ${path}`);
  return res.json();
}

// Minimal CSV parser (no quoted fields). Values stay strings; normalisers convert them.
export function parseCsv(text) {
  const [headerLine, ...lines] = text.trim().split(/\r?\n/);
  const headers = headerLine.split(',').map((h) => h.trim());
  return lines
    .filter((l) => l.trim().length > 0)
    .map((line) => {
      const cells = line.split(',');
      return headers.reduce((row, h, i) => ({ ...row, [h]: cells[i]?.trim() }), {});
    });
}

async function fetchCsv(path) {
  const res = await fetch(url(path));
  if (!res.ok) throw new Error(`Request failed (${res.status}) for ${path}`);
  return parseCsv(await res.text());
}

export async function fetchComparisonRows() {
  if (analyticsConfig.useMock) {
    await delay();
    return mockComparisonRows;
  }
  return fetchCsv(analyticsConfig.endpoints.comparisonCsv);
}

export async function fetchComparisonSummaryRows() {
  if (analyticsConfig.useMock) {
    await delay();
    return mockComparisonSummaryRows;
  }
  return fetchCsv(analyticsConfig.endpoints.summaryCsv);
}

export async function fetchTrainingEpisodes() {
  if (analyticsConfig.useMock) {
    await delay();
    return mockTrainingEpisodes;
  }
  return fetchJson(analyticsConfig.endpoints.trainingEpisodes);
}

export async function fetchActionPhases() {
  if (analyticsConfig.useMock) {
    await delay();
    return mockActionPhases;
  }
  return fetchJson(analyticsConfig.endpoints.actionPhases);
}

export async function fetchTrainingConfig() {
  if (analyticsConfig.useMock) {
    await delay();
    return mockTrainingConfig;
  }
  return fetchJson(analyticsConfig.endpoints.trainingConfig);
}

// ---------------------------------------------------------------------------
// Normalisers / transformers (pure functions)
// ---------------------------------------------------------------------------

// Raw CSV row -> typed row with canonical action keys.
export function normalizeComparisonRows(rows) {
  return rows.map((r) => ({
    step: toNumber(r.step),
    time: r.timestamp,
    requests: toNumber(r.requests),
    ppoServers: toNumber(r.ppo_servers),
    ppoCpu: toNumber(r.ppo_cpu),
    ppoResponseTime: toNumber(r.ppo_response_time),
    ppoCost: toNumber(r.ppo_cost),
    ppoSla: toNumber(r.ppo_sla_violation),
    ppoAction: ppoActionToKey(r.ppo_action),
    ppoReward: toNumber(r.ppo_reward),
    thresholdServers: toNumber(r.threshold_servers),
    thresholdCpu: toNumber(r.threshold_cpu),
    thresholdResponseTime: toNumber(r.threshold_response_time),
    thresholdCost: toNumber(r.threshold_cost),
    thresholdSla: toNumber(r.threshold_sla_violation),
    thresholdAction: thresholdActionToKey(r.threshold_action),
  }));
}

// Typed rows -> chart points with cumulative cost / SLA violations.
export function buildTimeSeries(rows) {
  let ppoCumCost = 0;
  let thresholdCumCost = 0;
  let ppoCumSla = 0;
  let thresholdCumSla = 0;
  return rows.map((r) => {
    ppoCumCost += r.ppoCost;
    thresholdCumCost += r.thresholdCost;
    ppoCumSla += r.ppoSla;
    thresholdCumSla += r.thresholdSla;
    return {
      ...r,
      ppoCumCost: round(ppoCumCost, 2),
      thresholdCumCost: round(thresholdCumCost, 2),
      ppoCumSla,
      thresholdCumSla,
    };
  });
}

function buildKpis(rows, prefix) {
  const cpu = rows.map((r) => r[`${prefix}Cpu`]);
  const rt = rows.map((r) => r[`${prefix}ResponseTime`]);
  const servers = rows.map((r) => r[`${prefix}Servers`]);
  return {
    avgCpu: round(mean(cpu), 1),
    avgResponseTime: round(mean(rt), 1),
    avgServers: round(mean(servers), 1),
    totalCost: round(sum(rows.map((r) => r[`${prefix}Cost`])), 2),
    slaViolations: sum(rows.map((r) => r[`${prefix}Sla`])),
  };
}

const rowsToSummaryMap = (summaryRows) =>
  summaryRows.reduce((acc, r) => ({ ...acc, [r.metric]: { ppo: toNumber(r.ppo), threshold: toNumber(r.threshold) } }), {});

// ---------------------------------------------------------------------------
// Public API used by the pages
// ---------------------------------------------------------------------------

export async function getPerformanceAnalytics({ range = '24h' } = {}) {
  const raw = await fetchComparisonRows();
  const all = normalizeComparisonRows(raw);
  const steps = RANGE_STEPS[range] ?? all.length;
  const rows = all.slice(-steps);
  return {
    range,
    series: buildTimeSeries(rows),
    kpis: {
      ppo: { ...buildKpis(rows, 'ppo'), peakRequests: Math.round(Math.max(...rows.map((r) => r.requests))) },
      threshold: { ...buildKpis(rows, 'threshold'), peakRequests: Math.round(Math.max(...rows.map((r) => r.requests))) },
    },
  };
}

export async function getComparisonData() {
  const [summaryRaw, rowsRaw] = await Promise.all([fetchComparisonSummaryRows(), fetchComparisonRows()]);
  const summaryRows = summaryRaw?.length ? summaryRaw : summarizeRows(rowsRaw);
  const map = rowsToSummaryMap(summaryRows);

  const metrics = COMPARISON_METRICS.map((m) => {
    const values = map[m.key] ?? { ppo: 0, threshold: 0 };
    return { ...m, ...values, improvement: computeImprovement(m, values.ppo, values.threshold) };
  });

  const scored = metrics.filter((m) => m.improvement.status !== 'neutral');
  return {
    metrics,
    byKey: metrics.reduce((acc, m) => ({ ...acc, [m.key]: m }), {}),
    wins: scored.filter((m) => m.improvement.status === 'better').length,
    totalScored: scored.length,
    steps: rowsRaw.length,
  };
}

export async function getPPOPerformance() {
  const [episodesRaw, phases, config, rowsRaw] = await Promise.all([
    fetchTrainingEpisodes(),
    fetchActionPhases(),
    fetchTrainingConfig(),
    fetchComparisonRows(),
  ]);

  const rewards = episodesRaw.map((e) => toNumber(e.reward));
  const avg = movingAverage(rewards, 10);
  let running = 0;
  const episodes = episodesRaw.map((e, i) => {
    running += rewards[i];
    return {
      episode: toNumber(e.episode),
      reward: rewards[i],
      movingAvg: avg[i],
      cumulativeReward: round(running, 2),
    };
  });

  const finalAvg = avg[avg.length - 1];
  const improvement = finalAvg - avg[0];
  const convergedAt = episodes.find((e) => e.movingAvg >= finalAvg - 0.05 * improvement)?.episode ?? episodes.length;

  const evalRows = normalizeComparisonRows(rowsRaw);
  const counts = { up: 0, maintain: 0, down: 0 };
  evalRows.forEach((r) => {
    counts[r.ppoAction] += 1;
  });

  return {
    episodes,
    kpis: {
      totalEpisodes: episodes.length,
      bestReward: Math.max(...rewards),
      finalAvgReward: finalAvg,
      cumulativeReward: episodes[episodes.length - 1].cumulativeReward,
      convergedAt,
    },
    actionDistribution: [
      { key: 'up', value: counts.up },
      { key: 'maintain', value: counts.maintain },
      { key: 'down', value: counts.down },
    ],
    phases,
    decisions: evalRows.map((r) => ({
      step: r.step,
      time: r.time,
      requests: r.requests,
      cpu: r.ppoCpu,
      servers: r.ppoServers,
      responseTime: r.ppoResponseTime,
      action: r.ppoAction,
      reward: r.ppoReward,
    })),
    config,
  };
}
