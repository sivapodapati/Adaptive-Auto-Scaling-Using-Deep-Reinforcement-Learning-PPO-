# 05. React Dashboard User Guide & Data-Source Audit

This guide documents every page, route, widget, chart, and data source in `frontend/autoscale-dashboard`.

> [!IMPORTANT]
> **Real Data vs. Mock Data Architecture (Crucial for Demo & Viva):**
> In `frontend/autoscale-dashboard/.env`, `VITE_USE_MOCK=true` and `VITE_API_BASE_URL=http://localhost:8003/api`.
> - **`api.js`** defines a `get(path, build, params)` wrapper that **returns mock data from `src/data/mockData.js` whenever `VITE_USE_MOCK !== 'false'`**.
> - **However**, five specialized Axios functions at the bottom of `api.js` **bypass `isMockMode` and ALWAYS call the real FastAPI backend**:
>   1. `getLiveKubernetesMetrics()` $\rightarrow$ `GET /api/metrics/live` (powers the **Live Kubernetes Cluster** panel at the top of `Overview`)
>   2. `runPpoSimulation(steps)` $\rightarrow$ `POST /api/simulation/run` (powers `SimulationRun.jsx`)
>   3. `getComparisonSummary()` $\rightarrow$ `GET /api/comparison/summary` (powers `PolicyComparison.jsx`)
>   4. `getTrainingHistory()` $\rightarrow$ `GET /api/training/history` (powers `TrainingPerformance.jsx`)
>   5. `checkBackendHealth()` $\rightarrow$ `GET /api/health` (powers the **API Health Monitor** badge in `Sidebar.jsx`)
> - Meanwhile, the `src/analytics/` module (`PPOPerformance.jsx` at `/ppo-performance`) uses its own `analyticsConfig.useMock = true` flag inside `analyticsService.js` and renders mock data from `analyticsMockData.js`.

---

## 1. React Dashboard Data Flow Diagram

```mermaid
flowchart LR
    subgraph EnvConfig[".env Configuration"]
        EnvURL["VITE_API_BASE_URL=http://localhost:8003/api"]
        EnvMock["VITE_USE_MOCK=true"]
        EnvRef["VITE_REFRESH_SEC=5"]
    end

    subgraph Pages["React Routes (AppRoutes.jsx)"]
        OvTop["Overview Page (Top):\nLiveKubernetesMetrics.jsx"]
        OvBot["Overview Page (Lower 7 Panels):\nKPIs, Fleet, Agent, CPU, Workload, Scaling, Feed"]
        SimPage["/simulation\nSimulationRun.jsx"]
        CmpPage["/comparison\nPolicyComparison.jsx"]
        TrnPage["/training-performance\nTrainingPerformance.jsx"]
        MockPages["/performance, /auto-scaling,\n/infrastructure, /activity-logs"]
        PpoMock["/ppo-performance\nPPOPerformance.jsx"]
        SetPage["/settings\nSettings.jsx"]
    end

    OvTop -->|"Direct Axios\n(5s Poll via useApi)"| API_Live["GET /api/metrics/live\n(REAL K8s + Workload Pods)"]
    SimPage -->|"Direct Axios"| API_Sim["POST /api/simulation/run\n(REAL In-Memory PPO Sim)"]
    CmpPage -->|"Direct Axios"| API_Cmp["GET /api/comparison/summary\n(REAL CSV via Backend)"]
    TrnPage -->|"Direct Axios"| API_Trn["GET /api/training/history\n(REAL training_history.json)"]

    OvBot -->|"isMockMode === true"| MockJS["src/data/mockData.js\n(Deterministic Mock Sim)"]
    MockPages -->|"isMockMode === true"| MockJS
    PpoMock -->|"analyticsConfig.useMock === true"| AnalyticsMock["src/analytics/data/analyticsMockData.js\n(Mock Analytics Data)"]
    SetPage -->|"localStorage"| BrowserStore["Browser localStorage\n(autoscale.settings)"]
```

---

## 2. Sidebar Navigation & Backend Status Indicator (`Sidebar.jsx`)

- **Navigation Links:** Overview (`/`), Performance Analytics (`/performance`), Auto Scaling Monitor (`/auto-scaling`), Server Infrastructure (`/infrastructure`), PPO vs Threshold (`/comparison`), Activity Logs (`/activity-logs`), Settings (`/settings`), PPO Agent Performance (`/ppo-performance`), PPO Simulation (`/simulation`), and Training Performance (`/training-performance`).
- **API Health Monitor Card (Sidebar Footer):** Polls `GET /api/health` every `15` seconds:
  - Backend healthy + `VITE_USE_MOCK=true`: displays **"Partial Integration"** (amber dot — accurately reflecting that live and mock sections coexist).
  - Backend healthy + `VITE_USE_MOCK=false`: displays **"Connected to live API"** (green dot).
  - Backend offline + `VITE_USE_MOCK=true`: displays **"Demo Mode - API Offline"**.
  - Backend offline + `VITE_USE_MOCK=false`: displays **"Backend Disconnected"** (red dot).
- **Topbar (`Topbar.jsx`):** Shows application title, `SystemStatus` badge (mock-backed when `VITE_USE_MOCK=true`), current date, `NotificationMenu` (mock-backed), and `ProfileLink` (mock-backed link to `/settings`).

---

## 3. Live Kubernetes Cluster Section (`LiveKubernetesMetrics.jsx` on `Overview`)

Placed directly beneath the `Overview` header (`Overview.jsx` line 47), this panel operates independently of `VITE_USE_MOCK` and fetches real-time telemetry from the running Minikube cluster via `GET /api/metrics/live`.

### What the User Sees
1. **Header & Connection Indicator:** Title `"Live Kubernetes Cluster"`, subtitle `"Actual metrics from Kubernetes Metrics API and sample workload"`, and a live status indicator (`Live data` with green dot, `Updating...` during background silent refresh, or `Connection issue` with red dot on API failure).
2. **8 Live Cluster Metric Cards:**

| Card Label | JSON Path in `/api/metrics/live` | Unit | Technical Meaning |
| :--- | :--- | :---: | :--- |
| **CPU Utilization** | `data.cpu.utilization_percent` | `%` | Sum of actual Pod CPU (`total_millicores`) divided by sum of Pod CPU requests (`requested_millicores`, e.g., `200m` for 2 replicas) $\times 100$. |
| **Memory Usage** | `data.memory.total_mib` | `MiB` | Total live RAM usage across all `sample-workload` Pods from Metrics Server. |
| **Ready Replicas** | `${ready_replicas} / ${desired_replicas}` | count | Ready Pods vs. desired Deployment replica count (e.g., `2 / 2`). |
| **Total Requests** | `data.workload.total_requests` | count | Cumulative `/work` HTTP requests served across all Running `sample-workload` Pods since Pod startup. |
| **Active Requests** | `data.workload.active_requests` | count | Number of `/work` HTTP requests currently executing inside Pod handler threads (not queued requests). |
| **Request Rate** | `data.workload.request_rate_per_second` | `req/sec` | Total `/work` requests observed over the last 10 seconds divided by 10. |
| **Running Pods** | `data.current_pods` | count | Total number of Kubernetes Pods matching label `app=sample-workload`. |
| **CPU Consumption** | `data.cpu.total_millicores` | `m` | Raw aggregated CPU consumption in millicores across all `sample-workload` Pods. |

3. **Individual Kubernetes Pods Table:** Displays each Pod's `pod_name`, `Status` (`Ready` in green or `phase` in amber), `CPU (m)`, `Memory (MiB)`, and per-Pod `Requests` (`pod.application.total_work_requests`).
4. **Footer & Telemetry Warning:** Displays `Source: Kubernetes Metrics API and sample workload · Deployment: sample-workload · Updated: <HH:MM:SS>`, plus an amber warning if any Pod's `/metrics` endpoint failed (`telemetry_errors.length > 0`).

### How the 5-Second Auto-Refresh Works
- `frontend/autoscale-dashboard/.env` defines `VITE_REFRESH_SEC=5`, which initializes `DEFAULT_SETTINGS.refreshIntervalSec = 5` in `src/data/settingsSchema.js`.
- `LiveKubernetesMetrics.jsx` reads `settings.refreshIntervalSec` from `SettingsContext` and passes `refreshMs: settings.refreshIntervalSec * 1000` (`5000 ms`) to `useApi()`.
- Inside `src/hooks/useApi.js`, a `setInterval` fires every `refreshMs` when `!document.hidden` (pausing when the browser tab is in the background) and performs a silent background refetch (`loading` remains false, keeping existing numbers visible while updating).
- **Changing Refresh Interval:** Users can navigate to `/settings`, choose **Every 3 seconds**, **Every 5 seconds**, **Every 10 seconds**, or **Every 30 seconds**, and click **Save changes**. `SettingsContext` updates `localStorage` (`autoscale.settings`) and immediately propagates the new interval to `LiveKubernetesMetrics`, `Overview`, and `AutoScalingMonitor`.

---

## 4. Complete Page-by-Page Audit

| Page Name & Route | Purpose | What the User Sees (Cards / Charts / Tables) | Data Source & Backend API | Data Type | Implementation Status |
| :--- | :--- | :--- | :--- | :---: | :---: |
| **Overview**<br>`/` | Unified landing view combining live K8s telemetry and cluster overview widgets. | **Top:** `LiveKubernetesMetrics` (8 cards + Pod table).<br>**Below:** 6 KPI cards (`MetricCard`), `InfrastructureOverview` grid (`prod-web-cluster`, 2–20 slots), `PPOAgentStatus` action probabilities, `CpuUtilizationChart`, `WorkloadChart`, `ScalingActivity`, `ActivityFeed`. | **Top:** `GET /api/metrics/live`.<br>**Below:** `mock.build*` functions (`getKpis`, `getInfrastructure`, etc.). | **Mixed:** Top section **REAL**; lower 7 sections **MOCK** | **Partially Integrated** (Live K8s panel complete; lower Overview awaits backend endpoints). |
| **PPO Simulation**<br>`/simulation` | Interactive execution of the trained PPO policy inside `AutoScalingEnv`. | Step input (`1–1000`, default `100`), Run button, 6 KPI cards (`Total Steps`, `Total Reward`, `Total Cost`, `SLA Violations`, `Average CPU`, `Average Response Time`), Action Distribution Donut (`PieChart`), CPU `AreaChart`, Server Scaling `LineChart`, Workload vs. Servers `ComposedChart`, Response Time `LineChart`, and step-by-step Decision Timeline table. | `POST /api/simulation/run` (`runPpoSimulation`). | **REAL Simulated** (Live PPO inference inside `AutoScalingEnv`, `seed=42`). | **Fully Implemented & Integrated** |
| **PPO vs Threshold**<br>`/comparison` | Evaluates PPO policy improvements against the static `70%/30%` CPU threshold baseline. | Win summary banner (`PPO performs better on X of 4 evaluated metrics`), 4-row Comparison Table (`Total Cost`, `Avg Response Time`, `Avg CPU Utilization`, `SLA Violations`) with Winner badges, and 4 side-by-side Recharts `BarChart` panels. | `GET /api/comparison/summary` (`getComparisonSummary` reading `autoscaler_comparison_summary.csv`). | **REAL Backend CSV** *(Caveat: serves `autoscaler_comparison_summary.csv` containing earlier PPO run `82.96` cost / `0.5` SLA, not `three_model_comparison_summary.csv`)* | **Fully Implemented & Integrated** (CSV pointer update recommended). |
| **Training Performance**<br>`/training-performance` | Displays convergence metrics from the 50,000-step PPO training run. | 4 KPI cards (`Total Episodes: 501`, `Total Timesteps: 50,176`, `Average Reward`, `Best Episode Reward`), `Episode-wise Reward` `LineChart`, and `Episode Length Analysis` `LineChart`. | `GET /api/training/history` (`getTrainingHistory` reading `training_history.json`). | **REAL Backend JSON** | **Fully Implemented & Integrated** |
| **Performance Analytics**<br>`/performance` | Long-window hourly QoS and cost telemetry trends. | 4 summary KPI cards + 4 Recharts panels: Response time (`p50`/`p95` vs. SLA), SLA violations bar chart, Infrastructure cost (`$/hr`), and CPU utilization vs. target. | `getPerformanceAnalytics` $\rightarrow$ `mock.buildPerformanceAnalytics` (when `VITE_USE_MOCK=true`). | **MOCK** (`mockData.js`) | **UI Complete / Backend Pending** |
| **Auto Scaling Monitor**<br>`/auto-scaling` | Detailed view of policy guardrails and chronological scaling events. | Active servers chart (`ScalingActivity`), `Policy limits` card (`Policy`, `Min/Max servers`, `Target CPU`, `Interval`, `Cool-down`), and `Scaling decisions` table (`Time`, `Action`, `Servers from -> to`, `CPU`, `Reason`, `Confidence`). | `getScalingActivity` $\rightarrow$ `mock.buildScalingActivity`. | **MOCK** (`mockData.js`) | **UI Complete / Backend Pending** (No live K8s controller scaling events yet). |
| **Server Infrastructure**<br>`/infrastructure` | Server fleet status breakdown and per-instance resource table. | `InfrastructureOverview` tile grid + filterable `Servers` table (`All`, `Running`, `Starting`, `Draining`) showing ID, State, Zone, Instance type, CPU%, Memory%, Uptime. | `getInfrastructure` $\rightarrow$ `mock.buildInfrastructure`. | **MOCK** (`mockData.js`) | **UI Complete / Backend Pending** |
| **Activity Logs**<br>`/activity-logs` | Searchable audit log of scaling, agent, cost, and system alerts. | Severity filter pills (`All`, `Info`, `Success`, `Warning`, `Critical`), search box, paginated event table (`15` per page). | `getActivities` $\rightarrow$ `mock.buildActivities`. | **MOCK** (`mockData.js`) | **UI Complete / Backend Pending** |
| **PPO Agent Performance**<br>`/ppo-performance` | Legacy analytics view from `src/analytics/` covering training curve, action phases, and decision logs. | 5 StatCards (`Training Episodes`, `Best Episode Reward`, `Final Avg Reward`, `Cumulative Reward`, `Converged At`), 4 charts (Reward + Moving Avg, Cumulative Reward, Action Donut, Stacked Action Mix), Decisions table, and Hyperparameter grid. | `analyticsService.js` (`analyticsConfig.useMock = true`) $\rightarrow$ `analyticsMockData.js`. | **MOCK** (`analyticsMockData.js`) | **UI Complete / Disconnected** (Redundant with `/training-performance` & `/simulation`; uses mock flag). |
| **Settings**<br>`/settings` | Configures dashboard polling rate, alert indicator, and shows API mode. | Auto-refresh dropdown (`3s`, `5s`, `10s`, `30s`), alert toggle, Save/Restore buttons, and `API connection` panel (`Mock data` vs `Live API` + `API_BASE_URL`). | `readSettings()` / `saveSettings()` via browser `localStorage` (`autoscale.settings`). | **Browser Local Storage** | **Implemented (Client-Side Only)** |
| **NotFound**<br>`*` | Fallback 404 route. | Simple not-found message and return link. | None | **Static UI** | **Implemented** |

> [!TIP]
> **Note on `src/data/mockData.js`:** Notice in `Overview.jsx` that the mock simulation models `prod-web-cluster` (`ap-south-1`, `2–20` servers, `800 rps/server`, `250 ms` SLA), whereas the actual Python RL simulator models `1–10` servers (`100 req/step`, `5.0 s` SLA) and the actual Minikube cluster runs `sample-workload` (`2` replicas). Keeping these three scopes distinct during a presentation avoids confusing examiners.
