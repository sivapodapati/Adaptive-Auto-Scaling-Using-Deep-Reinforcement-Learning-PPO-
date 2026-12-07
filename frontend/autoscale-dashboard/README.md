# Adaptive AutoScaling Using Deep Reinforcement Learning (PPO) - Frontend

React dashboard that monitors a simulated cloud cluster scaled by a PPO agent and compares it with a threshold-based policy.
The backend (Python, Gymnasium, Stable-Baselines3, CloudSimulator) is not part of this project. The UI runs on structured mock data until you connect it.

## Run it

Requires Node.js 18 or newer.

    npm install
    npm run dev          # http://localhost:5173
    npm run build        # production build in dist/

## Pages

| Route | Page |
|---|---|
| `/` | Overview (KPIs, fleet, PPO agent, live charts, scaling activity, activity feed) |
| `/performance` | Performance Analytics |
| `/auto-scaling` | Auto Scaling Monitor |
| `/infrastructure` | Server Infrastructure |
| `/comparison` | PPO vs Threshold |
| `/activity-logs` | Activity Logs |
| `/settings` | Settings |

## Try the loading, error and empty states

Open any page with a query parameter. It is remembered for the browser tab.

- `/?mock=slow`  slow responses (loading skeletons)
- `/?mock=error` every request fails (error state with retry)
- `/?mock=empty` every request returns no data (empty states)
- `/?mock=off`   back to normal

## Project structure

    src/
      components/   reusable UI (MetricCard, Panel, ChartPanel, TimeSeriesChart, AsyncBoundary, Sidebar, Topbar ...)
        overview/   Overview dashboard sections
      layouts/      DashboardLayout (sidebar + topbar + page outlet)
      pages/        one file per route
      routes/       AppRoutes.jsx
      services/     api.js  (the only place that talks to axios or mock data)
      hooks/        useApi (loading/error/polling), useNow, useDismiss, usePageTitle
      context/      SettingsContext
      data/         mockData.js, navigation.js, settingsSchema.js
      utils/        format.js, tones.js
      assets/       logo.svg

## Connecting the real backend

1. Copy `.env.example` to `.env`, set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL` (default `http://localhost:8000/api`).
2. Expose these `GET` endpoints. Each must return the same JSON shape as the matching `build*()` function in `src/data/mockData.js`.

| Endpoint | api.js function | Mock builder |
|---|---|---|
| `/dashboard/kpis` | `getKpis` | `buildKpis` |
| `/metrics/cpu` | `getCpuMetrics` | `buildCpuMetrics` |
| `/metrics/workload` | `getWorkloadMetrics` | `buildWorkloadMetrics` |
| `/scaling/activity?limit=` | `getScalingActivity` | `buildScalingActivity` |
| `/activities?limit=` | `getActivities` | `buildActivities` |
| `/agent/status` | `getAgentStatus` | `buildAgentStatus` |
| `/infrastructure` | `getInfrastructure` | `buildInfrastructure` |
| `/analytics/performance` | `getPerformanceAnalytics` | `buildPerformanceAnalytics` |
| `/comparison` | `getPolicyComparison` | `buildPolicyComparison` |
| `/system/status` | `getSystemStatus` | `buildSystemStatus` |
| `/notifications` | `getNotifications` | `buildNotifications` |
| `/me` | `getCurrentUser` | `buildCurrentUser` |

If your backend uses different paths or field names, change them only in `src/services/api.js` (add a small mapping function there). No component needs to change.

Settings are stored in the browser (`localStorage`) until you add a settings endpoint.

## Tech

React 18, Vite 5, Tailwind CSS 3, React Router 6, Recharts, Lucide React, Axios.
