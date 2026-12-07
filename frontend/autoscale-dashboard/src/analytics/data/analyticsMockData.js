// Structured mock data shaped like the backend comparison script output.
//
// mockComparisonRows          -> autoscaler_comparison.csv
// mockComparisonSummaryRows   -> autoscaler_comparison_summary.csv
//
// Assumed CSV columns (adjust the normalisers in analyticsService.js if yours differ):
//   step, timestamp, requests,
//   ppo_servers, ppo_cpu, ppo_response_time, ppo_cost, ppo_sla_violation, ppo_action, ppo_reward,
//   threshold_servers, threshold_cpu, threshold_response_time, threshold_cost,
//   threshold_sla_violation, threshold_action
//
// The data is generated once, deterministically (seeded), by simulating a 24h workload
// at 5-minute steps against both autoscaling policies. Nothing is hardcoded per chart.

import { SLA_RESPONSE_TIME_MS, STEP_MINUTES } from '../constants';
import { round, summarizeRows, ppoActionToKey } from '../utils';

const TOTAL_STEPS = 288; // 24h * 12
const SERVER_CAPACITY_RPS = 120;
const MIN_SERVERS = 2;
const MAX_SERVERS = 20;
const START_SERVERS = 4;
const COST_PER_SERVER_HOUR = 0.4;
const COST_PER_SERVER_STEP = (COST_PER_SERVER_HOUR * STEP_MINUTES) / 60;

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function buildWorkload(rand) {
  return Array.from({ length: TOTAL_STEPS }, (_, step) => {
    const daily = 450 + 250 * Math.sin(((step - 84) / TOTAL_STEPS) * 2 * Math.PI);
    let spike = 0;
    if (step >= 40 && step < 48) spike += 300 * Math.sin(((step - 40) / 8) * Math.PI);
    if (step >= 118 && step < 130) spike += 750 * Math.sin(((step - 118) / 12) * Math.PI);
    if (step >= 206 && step < 220) spike += 750 * Math.sin(((step - 206) / 14) * Math.PI);
    const noise = (rand() - 0.5) * 70;
    return Math.max(80, daily + spike + noise);
  });
}

function stepMetrics(servers, requests, rand) {
  const rho = requests / (servers * SERVER_CAPACITY_RPS);
  const cpu = clamp(rho * 100 + (rand() - 0.5) * 4, 2, 100);
  const queuePenalty = rho > 0.75 ? 2500 * (rho - 0.75) ** 2 : 0;
  const responseTime = clamp(80 + 60 * Math.min(rho, 1.6) + queuePenalty + (rand() - 0.5) * 8, 40, 2500);
  return {
    cpu,
    responseTime,
    cost: servers * COST_PER_SERVER_STEP,
    sla: responseTime > SLA_RESPONSE_TIME_MS ? 1 : 0,
  };
}

function formatClock(step) {
  const minutes = step * STEP_MINUTES;
  const hh = String(Math.floor(minutes / 60) % 24).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function simulate() {
  const rand = mulberry32(2026);
  const load = buildWorkload(rand);
  const last = TOTAL_STEPS - 1;

  let ppoServers = START_SERVERS;
  let thrServers = START_SERVERS;
  let cooldown = 0;
  const rows = [];

  for (let step = 0; step < TOTAL_STEPS; step += 1) {
    const requests = load[step];
    const p = stepMetrics(ppoServers, requests, rand);
    const t = stepMetrics(thrServers, requests, rand);

    // PPO policy (mock): anticipates demand a few steps ahead, with small exploration noise.
    const forecast = Math.max(requests, load[Math.min(step + 3, last)]);
    const desired = clamp(Math.ceil(forecast / (SERVER_CAPACITY_RPS * 0.74)), MIN_SERVERS, MAX_SERVERS);
    let ppoAction = desired > ppoServers ? 2 : desired < ppoServers - 1 ? 0 : 1;
    if (rand() < 0.01) ppoAction = Math.floor(rand() * 3);
    if (ppoAction === 2 && ppoServers >= MAX_SERVERS) ppoAction = 1;
    if (ppoAction === 0 && ppoServers <= MIN_SERVERS) ppoAction = 1;

    // Threshold policy: reactive on current CPU (up > 80%, down < 25%), with a 3-step cooldown.
    let thrAction = 0;
    if (cooldown > 0) cooldown -= 1;
    else if (t.cpu > 80 && thrServers < MAX_SERVERS) thrAction = 1;
    else if (t.cpu < 25 && thrServers > MIN_SERVERS) thrAction = -1;
    if (thrAction !== 0) cooldown = 3;

    const reward = -(ppoServers * 0.15) - p.responseTime / 150 - p.sla * 4;

    rows.push({
      step,
      timestamp: formatClock(step),
      requests: round(requests, 1),
      ppo_servers: ppoServers,
      ppo_cpu: round(p.cpu, 1),
      ppo_response_time: round(p.responseTime, 1),
      ppo_cost: round(p.cost, 4),
      ppo_sla_violation: p.sla,
      ppo_action: ppoAction,
      ppo_reward: round(reward, 3),
      threshold_servers: thrServers,
      threshold_cpu: round(t.cpu, 1),
      threshold_response_time: round(t.responseTime, 1),
      threshold_cost: round(t.cost, 4),
      threshold_sla_violation: t.sla,
      threshold_action: thrAction,
    });

    ppoServers = clamp(ppoServers + (ppoAction - 1), MIN_SERVERS, MAX_SERVERS);
    thrServers = clamp(thrServers + thrAction, MIN_SERVERS, MAX_SERVERS);
  }
  return rows;
}

export const mockComparisonRows = simulate();
export const mockComparisonSummaryRows = summarizeRows(mockComparisonRows);

// ---------------------------------------------------------------------------
// PPO training history (produced by the training script, not the comparison script)
// ---------------------------------------------------------------------------

const TRAINING_EPISODES = 300;
const evalReward = mockComparisonRows.reduce((acc, r) => acc + r.ppo_reward, 0);

function buildTrainingEpisodes() {
  const rand = mulberry32(7);
  return Array.from({ length: TRAINING_EPISODES }, (_, i) => {
    const episode = i + 1;
    const trend = evalReward * (1 + 0.9 * Math.exp(-episode / 65));
    const noiseScale = 0.12 * Math.abs(evalReward) * Math.exp(-episode / 150) + 0.02 * Math.abs(evalReward);
    return {
      episode,
      reward: round(trend + (rand() - 0.5) * 2 * noiseScale, 2),
      episode_length: TOTAL_STEPS,
    };
  });
}

export const mockTrainingEpisodes = buildTrainingEpisodes();

// Share of each action (percent) taken by the agent during each training phase.
function buildActionPhases() {
  const finalCounts = { down: 0, maintain: 0, up: 0 };
  mockComparisonRows.forEach((r) => {
    finalCounts[ppoActionToKey(r.ppo_action)] += 1;
  });
  const total = mockComparisonRows.length;
  const final = {
    scale_down: (finalCounts.down / total) * 100,
    maintain: (finalCounts.maintain / total) * 100,
    scale_up: (finalCounts.up / total) * 100,
  };
  const start = { scale_down: 33.3, maintain: 33.4, scale_up: 33.3 };
  const phases = 6;
  return Array.from({ length: phases }, (_, b) => {
    const t = (b / (phases - 1)) ** 0.7;
    const mix = (k) => start[k] + (final[k] - start[k]) * t;
    const down = mix('scale_down');
    const maintain = mix('maintain');
    const up = 100 - down - maintain;
    const from = (TRAINING_EPISODES / phases) * b + 1;
    const to = (TRAINING_EPISODES / phases) * (b + 1);
    return {
      phase: `Ep ${from}-${to}`,
      scale_down: round(down, 1),
      maintain: round(maintain, 1),
      scale_up: round(up, 1),
    };
  });
}

export const mockActionPhases = buildActionPhases();

export const mockTrainingConfig = [
  { label: 'Algorithm', value: 'PPO (clipped surrogate)' },
  { label: 'Policy network', value: 'MLP 64 x 64' },
  { label: 'Learning rate', value: '3e-4' },
  { label: 'Discount (gamma)', value: '0.99' },
  { label: 'GAE lambda', value: '0.95' },
  { label: 'Clip range', value: '0.2' },
  { label: 'Steps per episode', value: String(TOTAL_STEPS) },
  { label: 'Action space', value: '0 Scale Down / 1 Maintain / 2 Scale Up' },
];
