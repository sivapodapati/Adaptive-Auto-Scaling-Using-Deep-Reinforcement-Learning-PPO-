# 06. Backend API Documentation

This document specifies all HTTP endpoints exposed by both the **FastAPI Backend (`api/main.py`)** and the **Sample Workload Application (`workload/app.py`)**, verified directly from source code and live cluster responses.

---

## 1. FastAPI Backend Endpoints (`api/`)

- **Application Title:** `Adaptive AutoScaling API` (`version="1.0.0"`)
- **CORS Allowed Origins:** `http://localhost:5173`, `http://localhost:3000`
- **Container Port:** `8000` (mapped to host `:8001` in `docker-compose.yml`, or `:8003` via `kubectl port-forward service/ppo-backend 8003:8000`)

### Summary API Reference Table

| Method | Endpoint | Router File | Purpose | Request Input | Data Source | Status |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: |
| `GET` | `/` | `api/main.py` | Root service verification ping. | None | Static JSON | **Implemented & Verified** |
| `GET` | `/api/health` | `api/main.py` | Liveness & readiness probe endpoint. | None | Static JSON | **Implemented & Verified** |
| `POST` | `/api/simulation/run` | `api/simulation.py` | Executes an online PPO simulation episode inside `AutoScalingEnv`. | JSON body `{"steps": int}` (`1–1000`, default `100`) | `ppo_autoscaler.zip` + `AutoScalingEnv` (`seed=42`) | **Implemented & Verified** |
| `GET` | `/api/comparison/summary` | `api/comparison.py` | Returns averaged PPO vs. Threshold benchmark table. | None | `autoscaler_comparison_summary.csv` | **Implemented & Verified** |
| `GET` | `/api/comparison/details` | `api/comparison.py` | Returns episode-by-episode PPO vs. Threshold rows. | None | `autoscaler_comparison.csv` | **Implemented & Verified** |
| `GET` | `/api/training/history` | `api/training.py` | Returns logged training episodes and rewards. | None | `training_history.json` | **Implemented & Verified** |
| `GET` | `/api/metrics/live` | `api/live_metrics.py` | Collects live Kubernetes resource metrics and Pod HTTP workload telemetry. | None | In-cluster K8s API + `metrics.k8s.io` + Pod `:8090/metrics` | **Implemented & Verified** |

---

### Detailed Endpoint Specifications

#### 1. `GET /` and `GET /api/health`
- **Purpose:** Verify API availability (used by Docker Compose `healthcheck`, Kubernetes `readinessProbe`/`livenessProbe`, and React Sidebar connection monitor).
- **Verified Live Response (`/api/health`):**
  ```json
  {
    "status": "healthy",
    "project": "Adaptive AutoScaling Using PPO"
  }
  ```

#### 2. `POST /api/simulation/run`
- **Request Body (`SimulationRequest`):**
  ```json
  {
    "steps": 100
  }
  ```
  - `steps`: Integer (`ge=1`, `le=1000`, default `100`).
- **Response Fields:**
  - `status` (`"success"`), `algorithm` (`"PPO"`), `total_steps`, `total_reward`, `total_cost`, `sla_violations`, `average_cpu`, `average_response_time`.
  - `action_distribution`: Object containing `scale_down`, `maintain`, `scale_up` (each with `count` and `percentage`).
  - `history`: List of per-step dicts (`step`, `servers`, `cpu`, `queue`, `response_time`, `cost`, `action`, `action_label`, `incoming_workload`, `next_workload`, `sla_violation`, `reward`).
- **Errors:** `404` if `ppo_autoscaler.zip` is missing; `422` if `steps` is outside `[1, 1000]`.
- **Verified Output (`steps=100` inside K8s Pod):** `total_steps=100`, `total_reward=-35.582`, `total_cost=47.4`, `sla_violations=0`, `average_cpu=49.82`, `average_response_time=1.007`.

#### 3. `GET /api/comparison/summary` & `GET /api/comparison/details`
- **Purpose:** Reads `autoscaler_comparison_summary.csv` and `autoscaler_comparison.csv` via `csv.DictReader`.
- **Verified Response (`/api/comparison/summary`):**
  ```json
  {
    "summary": [
      {
        "Method": "PPO",
        "Total Cost": "82.96",
        "Avg Response Time": "1.04",
        "Avg CPU Utilization (%)": "28.91",
        "SLA Violations": "0.5",
        "Scale Up": "8.7",
        "Scale Down": "0.0",
        "Maintain": "91.3"
      },
      {
        "Method": "Threshold",
        "Total Cost": "44.91",
        "Avg Response Time": "1.22",
        "Avg CPU Utilization (%)": "51.7",
        "SLA Violations": "1.5",
        "Scale Up": "26.0",
        "Scale Down": "23.4",
        "Maintain": "50.6"
      }
    ]
  }
  ```
  > [!NOTE]
  > `/api/comparison/*` currently reads `autoscaler_comparison_summary.csv` (generated before the improved PPO comparison was saved to `three_model_comparison_summary.csv`). Refer to [`07_Research_Methodology_and_Results.md`](./07_Research_Methodology_and_Results.md) for the full reconciliation.

#### 4. `GET /api/training/history`
- **Purpose:** Streams `training_history.json`.
- **Response Fields:** `algorithm` (`"PPO"`), `total_timesteps` (`50176`), `total_episodes` (`501`), `episodes` (array of `{episode, timesteps, reward, length}`).

#### 5. `GET /api/metrics/live` (Kubernetes In-Cluster Endpoint)
- **Important Requirement:** Calls `config.load_incluster_config()`. Therefore, this endpoint **works inside a Kubernetes Pod** with `ppo-backend-sa` RBAC permissions, and will return HTTP `500` if run outside Kubernetes (e.g., standalone Docker Compose without cluster credentials).
- **Verified Live JSON Response (Captured Directly From Running Minikube Pod `ppo-backend`):**
  ```json
  {
    "status": "success",
    "source": "Kubernetes Metrics API and sample workload",
    "deployment": "sample-workload",
    "desired_replicas": 2,
    "ready_replicas": 2,
    "current_pods": 2,
    "cpu": {
      "total_millicores": 0.82,
      "requested_millicores": 200.0,
      "utilization_percent": 0.41
    },
    "memory": {
      "total_mib": 27.55
    },
    "workload": {
      "total_requests": 180,
      "active_requests": 0,
      "requests_last_10_seconds": 0,
      "request_rate_per_second": 0.0
    },
    "pods": [
      {
        "pod_name": "sample-workload-d5f965995-4s2ml",
        "pod_ip": "10.244.0.8",
        "phase": "Running",
        "ready": true,
        "cpu_millicores": 0.447,
        "memory_mib": 13.71,
        "cpu_request_millicores": 100.0,
        "application": {
          "total_work_requests": 70,
          "active_work_requests": 0,
          "requests_last_10_seconds": 0,
          "request_rate_per_second": 0.0
        }
      },
      {
        "pod_name": "sample-workload-d5f965995-c6gxv",
        "pod_ip": "10.244.0.7",
        "phase": "Running",
        "ready": true,
        "cpu_millicores": 0.373,
        "memory_mib": 13.84,
        "cpu_request_millicores": 100.0,
        "application": {
          "total_work_requests": 110,
          "active_work_requests": 0,
          "requests_last_10_seconds": 0,
          "request_rate_per_second": 0.0
        }
      }
    ],
    "telemetry_errors": []
  }
  ```
- **Error Handling:** Returns `503` on Kubernetes `ApiException`, `500` on general failures, and populates `telemetry_errors` per Pod if HTTP scraping on `:8090/metrics` times out (`timeout=2`).

---

## 2. Sample Workload Endpoints (`workload/app.py`, Port `8090`)

| Method | Endpoint | Purpose | Parameters / Output |
| :---: | :--- | :--- | :--- |
| `GET` | `/health` | K8s `readinessProbe` / `livenessProbe`. | Returns `{"status": "healthy"}`. |
| `GET` | `/metrics` | Exposes thread-safe HTTP workload counters. | Returns `total_work_requests`, `active_work_requests`, `requests_last_10_seconds`, `request_rate_per_second`. |
| `GET` | `/work` | Executes CPU-intensive SHA-256 PBKDF2 hashing. | Query `?iterations=200000` (clamped `[10000, 1000000]`). Returns `application`, `status`, `iterations`, `processing_time_seconds`, `result_hash`. |

---

## 3. Frontend-Referenced Endpoints Not Yet Implemented on Backend

While `src/services/api.js` lists paths for `getKpis`, `getCpuMetrics`, `getWorkloadMetrics`, `getScalingActivity`, `getActivities`, `getAgentStatus`, `getInfrastructure`, `getPerformanceAnalytics`, `getPolicyComparison`, `getSystemStatus`, `getNotifications`, and `getCurrentUser`, **none of those routes exist in `api/` yet**. They currently resolve via `src/data/mockData.js`.
