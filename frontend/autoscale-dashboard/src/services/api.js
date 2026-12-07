
/**
 * API service layer.
 *
 * Legacy dashboard sections use mock data because their backend
 * endpoints are not implemented yet.
 *
 * Actual implemented FastAPI endpoints use the real backend:
 * - PPO Simulation
 * - PPO vs Threshold Comparison
 * - Training History
 * - Backend Health
 * - Live Kubernetes Metrics
 */

import axios from 'axios';
import * as mock from '../data/mockData';
import { DEFAULT_SETTINGS } from '../data/settingsSchema';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export const isMockMode = import.meta.env.VITE_USE_MOCK !== 'false';

const MOCK_LATENCY_MS =
  Number(import.meta.env.VITE_MOCK_LATENCY_MS) || 450;

const SCENARIO_KEY = 'autoscale.mockScenario';
const SETTINGS_KEY = 'autoscale.settings';

/* ---------- Custom API error ---------- */

export class ApiError extends Error {
  constructor(message, { code, status } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

/* ---------- Axios instance ---------- */

const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: { Accept: 'application/json' },
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;

      return Promise.reject(
        new ApiError(
          data?.detail ||
            data?.message ||
            `The server responded with status ${status}.`,
          {
            code: 'HTTP_ERROR',
            status,
          }
        )
      );
    }

    if (error.code === 'ECONNABORTED') {
      return Promise.reject(
        new ApiError('The server took too long to respond.', {
          code: 'TIMEOUT',
        })
      );
    }

    return Promise.reject(
      new ApiError(
        'Cannot reach the autoscaling API. Check that the backend is running.',
        { code: 'NETWORK' }
      )
    );
  }
);

/* ---------- Mock scenarios ---------- */

(function captureScenarioFromUrl() {
  try {
    const param = new URLSearchParams(window.location.search).get('mock');

    if (param === 'off') {
      sessionStorage.removeItem(SCENARIO_KEY);
    } else if (param) {
      sessionStorage.setItem(SCENARIO_KEY, param);
    }
  } catch {
    // Ignore storage errors
  }
})();

export function getMockScenario() {
  try {
    return sessionStorage.getItem(SCENARIO_KEY);
  } catch {
    return null;
  }
}

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function mockRequest(build, params) {
  const scenario = getMockScenario();

  await sleep(
    scenario === 'slow'
      ? 2500
      : MOCK_LATENCY_MS + Math.random() * 250
  );

  if (scenario === 'error') {
    throw new ApiError(
      'Cannot reach the autoscaling API. Check that the backend is running.',
      { code: 'NETWORK' }
    );
  }

  return build({
    ...params,
    empty: scenario === 'empty',
  });
}

/* ---------- Legacy dashboard endpoints ---------- */

// These endpoints are not currently implemented in FastAPI.
// Keep them on mock data to avoid 404 errors.

async function get(path, build, params) {
  return mockRequest(build, params);
}

/* ---------- Legacy dashboard data ---------- */

export const getKpis = () =>
  get('/dashboard/kpis', mock.buildKpis);

export const getCpuMetrics = () =>
  get('/metrics/cpu', mock.buildCpuMetrics);

export const getWorkloadMetrics = () =>
  get('/metrics/workload', mock.buildWorkloadMetrics);

export const getScalingActivity = (params) =>
  get('/scaling/activity', mock.buildScalingActivity, params);

export const getActivities = (params) =>
  get('/activities', mock.buildActivities, params);

export const getAgentStatus = () =>
  get('/agent/status', mock.buildAgentStatus);

export const getInfrastructure = () =>
  get('/infrastructure', mock.buildInfrastructure);

export const getPerformanceAnalytics = () =>
  get('/analytics/performance', mock.buildPerformanceAnalytics);

export const getPolicyComparison = () =>
  get('/comparison', mock.buildPolicyComparison);

export const getSystemStatus = () =>
  get('/system/status', mock.buildSystemStatus);

export const getNotifications = () =>
  get('/notifications', mock.buildNotifications);

export const getCurrentUser = () =>
  get('/me', mock.buildCurrentUser);

/* ---------- Settings ---------- */

export function readSettings() {
  try {
    return {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(values) {
  await sleep(250);

  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(values));
  } catch {
    throw new ApiError(
      'Settings could not be saved in this browser.',
      { code: 'STORAGE' }
    );
  }

  return values;
}

/* ---------- REAL BACKEND APIs ---------- */

// Run actual PPO simulation
export async function runPpoSimulation(steps = 100) {
  const { data } = await http.post('/simulation/run', {
    steps,
  });

  return data;
}

// Fetch PPO vs Threshold comparison summary
export async function getComparisonSummary() {
  const { data } = await http.get('/comparison/summary');
  return data;
}

// Fetch episode-wise comparison details
export async function getComparisonDetails() {
  const { data } = await http.get('/comparison/details');
  return data;
}

// Check actual backend connection
export async function checkBackendHealth() {
  try {
    const { data } = await http.get('/health');

    return {
      connected: true,
      status: data.status,
      project: data.project,
    };
  } catch (error) {
    return {
      connected: false,
      message: error.message,
    };
  }
}

// Fetch actual PPO training history
export async function getTrainingHistory() {
  try {
    const { data } = await http.get('/training/history');
    return data;
  } catch (error) {
    console.error('Training history API error:', error);
    throw error;
  }
}

// Fetch actual Kubernetes cluster metrics
export async function getLiveKubernetesMetrics() {
  const { data } = await http.get('/metrics/live');
  return data;
}
