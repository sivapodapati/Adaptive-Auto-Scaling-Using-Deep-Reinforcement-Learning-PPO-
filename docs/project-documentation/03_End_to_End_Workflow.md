# 03. End-to-End Project Workflows

This document traces every operational workflow present in the repository step by step, verified directly against the Python and JavaScript source code.

---

## A. PPO Training Workflow (`train.py`)

```mermaid
flowchart TD
    Start(["Start: python train.py"]) --> InitEnv["Initialize AutoScalingEnv(max_steps=100)\nCloudSimulator(min=1, max=10, init=2, cap=100)"]
    InitEnv --> Check["check_env(env, warn=True)\nValidate Gymnasium spaces"]
    Check --> Wrap["Wrap with Monitor(env)\nTracks episode reward & length"]
    Wrap --> InitPPO["Initialize PPO('MlpPolicy', env,\nlr=0.0003, n_steps=256, batch_size=64,\ngamma=0.99, seed=42)"]
    InitPPO --> Reset["env.reset() -> sample w_0 in [50, 400]\nCompute initial s_0 = [u_0, 0, 2, w_0]"]

    subgraph Loop["Rollout & Optimization Loop (target 50,000 -> actual 50,176 timesteps)"]
        Reset --> Predict["PPO Actor selects action a_t in {0, 1, 2}"]
        Predict --> Scale["simulator.scale(-1, 0, or +1)\nClipped to [1, 10] servers"]
        Scale --> SimStep["simulator.step(processed_workload)\nQueue, CPU%, Response Time, Cost"]
        SimStep --> Reward["Compute Multi-Objective Reward R(s_t, a_t)"]
        Reward --> SampleNext["Sample next workload w_{t+1} ~ U(50, 400)\nBuild next observation s_{t+1}"]
        SampleNext -->|"step < 100"| Predict
        SampleNext -->|"step == 100 (truncated)"| LogEp["TrainingHistoryCallback logs episode\nSaves training_history.json every 1000 calls"]
        LogEp -->|"Every 256 steps"| Update["PPO Critic & Actor Update\nGAE + Clipped Surrogate Loss (10 epochs)"]
        Update --> Reset
    end

    Loop -->|"Timesteps >= 50,000"| Save["model.save('ppo_autoscaler')\nWrites ppo_autoscaler.zip & final JSON"]
    Save --> End(["Training Complete (501 episodes)"])
```

### Step-by-Step Code Walkthrough

1. **Workload Generation (`rl_environment/autoscaling_env.py`):**  
   Inside both `reset()` and `step()`, incoming request volume is generated uniformly at random:
   ```python
   self.current_workload = int(self.np_random.integers(50, 401))
   ```
   This yields integer request counts from `50` to `400` inclusive per step.
2. **Environment Initialization (`train.py` lines 76–82):**  
   Instantiates `AutoScalingEnv(max_steps=100)` which builds `CloudSimulator(min_servers=1, max_servers=10, initial_servers=2, server_capacity=100)`. It runs Stable-Baselines3 `check_env(env, warn=True)` and wraps `env` with `Monitor(env)` so episode rewards and lengths appear in `info["episode"]`.
3. **Observation Generation (`_get_observation`):**  
   Builds a `float32` NumPy vector matching `spaces.Box(low=[0, 0, 1, 0], high=[100, 10000, 10, 1000])`:
   - `obs[0]`: `last_cpu_utilization` clipped to `[0, 100]` (%)
   - `obs[1]`: `last_queue_length` clipped to `[0, 10000]` (queued requests)
   - `obs[2]`: `simulator.servers` (`1` to `10`)
   - `obs[3]`: `current_workload` (`50` to `400` in standard runs, bounded up to `1000`)
4. **PPO Agent Receives Observation & Selects Action:**  
   `PPO("MlpPolicy", ...)` passes the 4D vector through a two-layer `[64, 64]` MLP (`ActorCriticPolicy`) and samples an action $a_t \in \{0, 1, 2\}$ during training (`0 = Scale Down`, `1 = Maintain`, `2 = Scale Up`).
5. **Action Application & Simulator Update (`step()`):**  
   Before processing `processed_workload = self.current_workload`:
   - `action == 0` calls `simulator.scale(-1)`
   - `action == 1` maintains current servers
   - `action == 2` calls `simulator.scale(1)`  
   Then `simulator.step(processed_workload)` updates the queue, processes `min(queue_length, servers * 100)` requests, and calculates CPU utilization, response time, and cost.
6. **Exact Reward Calculation (`autoscaling_env.py` lines 169–203):**
   ```python
   normalized_cost = self.simulator.servers / self.simulator.max_servers
   normalized_response = min(response_time / 5.0, 2.0)

   reward = -(0.6 * normalized_cost + 0.3 * normalized_response)

   if sla_violation:          # response_time > 5.0
       reward -= 2.0
   if cpu_utilization > 90:
       reward -= 0.5
   if action != 1:            # non-Maintain action
       reward -= 0.02
   ```
   Mathematically:
   $$R(s_t, a_t) = -\left(0.6 \cdot \frac{k_{t+1}}{10} + 0.3 \cdot \min\left(\frac{T_{\text{resp},t}}{5.0}, 2.0\right)\right) - 2.0\,\mathbb{I}(T_{\text{resp},t} > 5.0) - 0.5\,\mathbb{I}(u_t > 90) - 0.02\,\mathbb{I}(a_t \neq 1)$$
7. **Environment State Update:**  
   Saves `last_cpu_utilization` and `last_queue_length`, samples the next workload `current_workload`, sets `truncated = (self.current_step >= 100)`, and returns `(observation, float(reward), False, truncated, info)`.
8. **Training Over Multiple Timesteps:**  
   PPO collects rollouts of `n_steps = 256` steps, computes GAE advantages (`gamma=0.99`, `gae_lambda=0.95`), and runs `10` optimization epochs with `batch_size=64`, `learning_rate=0.0003`, and `clip_range=0.2`. Because `50,000 / 256 = 195.3125`, Stable-Baselines3 executes `196` rollouts = **`50,176` total timesteps** (`501` full 100-step episodes).
9. **Model Saving & History Logging:**  
   `TrainingHistoryCallback` writes `training_history.json` every `1,000` calls and on training end; `model.save()` exports `ppo_autoscaler.zip`.
10. **Model Evaluation (`evaluate.py` / `check_ppo_model.py`):**  
    `evaluate.py` loads `ppo_autoscaler`, runs 10 deterministic episodes (`deterministic=True`) across seeds `100–109`, and outputs `ppo_evaluation_results.csv`.

---

## B. Simulation Evaluation Workflow (`compare_autoscalers.py` & `api/simulation.py`)

```mermaid
flowchart LR
    Load["Load PPO Checkpoints\nppo_autoscaler.zip\nppo_autoscaler_improved.zip"] --> Gen["generate_workload(seed, 100)\nUniform ints [50, 400]\nSeeds 100..109"]
    Gen --> EvalThresh["evaluate_threshold(workload)\nThresholdAutoScaler(70%, 30%)\non CloudSimulator"]
    Gen --> EvalPPO["evaluate_ppo(model, workload, seed)\nAutoScalingEnv + model.predict(det=True)\nAsserts obs[3] == workload[i]"]
    EvalThresh --> Collect["Aggregate 10-Episode Metrics\nCost, Resp Time, CPU%, SLA, Actions"]
    EvalPPO --> Collect
    Collect --> SaveCSV["Export CSV Reports\nthree_model_comparison.csv\nthree_model_comparison_summary.csv"]
```

### Key Details Verified in Code

1. **Online Simulation via FastAPI (`api/simulation.py`):**  
   When the user triggers `POST /api/simulation/run` with `{"steps": N}` (`1 <= N <= 1000`), FastAPI loads `ppo_autoscaler.zip`, creates `AutoScalingEnv(max_steps=N)`, resets with fixed **`seed=42`**, and runs deterministic PPO predictions step by step, returning summary KPIs, action distribution percentages, and the full step-by-step `history` array.
2. **Offline Evaluation (`evaluate.py`):**  
   Tests `ppo_autoscaler` across `10` episodes (`seed=100+episode`) and writes `ppo_evaluation_results.csv`.
3. **Head-to-Head Baseline Comparison (`compare_autoscalers.py`):**  
   - Generates identical workload lists using `np.random.default_rng(seed)` for `seed in range(100, 110)`.
   - Initializes `ThresholdAutoScaler(70, 30)` with the exact same initial CPU percentage formula used by `AutoScalingEnv.reset()`, ensuring step-0 parity.
   - Asserts `int(obs[3]) == requests` at every step inside `evaluate_ppo()` so PPO and Threshold experience identical traffic.
   - Outputs per-episode rows to `three_model_comparison.csv` and averaged metrics to `three_model_comparison_summary.csv` (earlier version generated `autoscaler_comparison.csv` and `autoscaler_comparison_summary.csv`).

---

## C. Kubernetes Live Monitoring Workflow (`api/live_metrics.py` + `workload/app.py`)

```mermaid
sequenceDiagram
    participant Client as Workload Client / curl / Load Script
    participant Svc as K8s Service: sample-workload:8090
    participant Pods as sample-workload Pods (2 Replicas)
    participant MS as Kubernetes Metrics Server
    participant K8s as Kubernetes API Server
    participant API as FastAPI Pod (ppo-backend:8000)
    participant UI as React Dashboard (Overview.jsx)

    Client->>Svc: HTTP GET /work?iterations=200000
    Svc->>Pods: Load-balances request to Pod IP :8090
    Note over Pods: Increments total_work_requests & active_work_requests<br/>Appends monotonic timestamp to deque(10s)<br/>Runs PBKDF2-HMAC-SHA256 CPU loop<br/>Decrements active_work_requests in finally

    MS-->>Pods: Scrapes cAdvisor CPU & Memory

    loop Every 5 seconds (settings.refreshIntervalSec)
        UI->>API: GET /api/metrics/live
        API->>K8s: in-cluster config (ppo-backend-sa)<br/>read Deployment & list Pods
        API->>MS: list_namespaced_custom_object<br/>(metrics.k8s.io/v1beta1 pods)
        API->>Pods: HTTP GET http://<pod_ip>:8090/metrics (each Running Pod)
        Pods-->>API: JSON {total, active, last_10s, rps}
        API-->>UI: Aggregated Cluster & Per-Pod JSON
        UI->>UI: Updates Live Kubernetes Cluster panel
    end
```

### Technical Breakdown of Every Stage

1. **Sample Workload Receives HTTP Requests (`workload/app.py`):**  
   `ThreadingHTTPServer` listens on `0.0.0.0:8090`. Requests to `GET /work?iterations=200000` (clamped between `10,000` and `1,000,000`) execute CPU-bound `hashlib.pbkdf2_hmac("sha256", ...)`.
2. **Thread-Safe Application Telemetry (`/metrics`):**  
   Protected by `threading.Lock()`:
   - `total_work_requests`: cumulative counter since Pod start.
   - `active_work_requests`: incremented upon entering `/work` and decremented in a `finally:` block upon completion.
   - `requests_last_10_seconds`: count of timestamps retained in a sliding `10`-second monotonic `collections.deque`.
   - `request_rate_per_second`: `round(recent_requests / 10, 2)`.
3. **Kubernetes Runs Workload Pods:**  
   `sample-workload` Deployment manages `2` replicas, each requesting `100m` CPU (`0.1` vCPU) and `64Mi` RAM (`limits: 500m CPU, 128Mi RAM`), verified healthy via `/health` probes.
4. **Metrics Server Collects Resource Usage:**  
   Enabled as a Minikube addon (`metrics-server`), exposing CPU (`n`/`m`) and memory (`Ki`/`Mi`) per container via `metrics.k8s.io/v1beta1`.
5. **FastAPI Connects Using ServiceAccount (`api/live_metrics.py`):**  
   Inside the `ppo-backend` Pod, `config.load_incluster_config()` reads the mounted `ppo-backend-sa` token, authorized by `ppo-backend-role` (`get`, `list` on `pods`, `apps/deployments`, `metrics.k8s.io/pods`).
6. **Retrieving Deployment, Pods, and Resource Metrics:**  
   FastAPI calls `AppsV1Api.read_namespaced_deployment("sample-workload", "default")`, `CoreV1Api.list_namespaced_pod(..., label_selector="app=sample-workload")`, and `CustomObjectsApi.list_namespaced_custom_object("metrics.k8s.io", "v1beta1", "default", "pods")`.
7. **Direct Pod-IP Application Scraping:**  
   For every Pod whose `pod_ip` exists and `phase == "Running"`, FastAPI issues `requests.get(f"http://{pod_ip}:8090/metrics", timeout=2)`. Any unreachable Pod is recorded in `telemetry_errors` without crashing the endpoint.
8. **Metric Aggregation & CPU Utilization Formula:**  
   FastAPI sums CPU (`cpu_to_millicores`), memory (`memory_to_mib`), requested CPU, total requests, active requests, and 10s recent requests across all Pods. CPU utilization percentage is computed relative to **requested CPU** (`200m` for 2 replicas):
   $$\text{utilization\_percent} = \left(\frac{\text{total\_cpu\_millicores}}{\text{total\_cpu\_request\_millicores}}\right) \times 100$$
9. **JSON Response (`GET /api/metrics/live`):**  
   Returns structured cluster, deployment, CPU, memory, workload, per-Pod, and error telemetry.
10. **React Dashboard Polling & Auto-Refresh:**  
    `LiveKubernetesMetrics.jsx` uses `useApi(getLiveKubernetesMetrics, { refreshMs: settings.refreshIntervalSec * 1000 })`. By default, `VITE_REFRESH_SEC=5` (`5000 ms`). Users can adjust this interval (`3s`, `5s`, `10s`, `30s`) on the `Settings` page (`SettingsContext` + `localStorage`). Polling pauses automatically when `document.hidden` is true.

> [!WARNING]
> **Critical Technical Distinction: `active_requests` is NOT `queue_length`!**
> - In `workload/app.py`, `ThreadingHTTPServer` spawns a concurrent thread for every accepted TCP/HTTP connection. `active_work_requests` counts **requests currently executing concurrently across worker threads inside the Pod**, not requests waiting outside in a FIFO buffer before service.
> - By contrast, in `CloudSimulator`, `queue_length` (`q_t`) represents **unprocessed overflow backlog** that exceeded capacity `C_t = servers * 100` during step `t` and was carried over to step `t+1`.
> - Therefore, `active_requests` cannot be plugged directly into PPO's `obs[1]` (`queue_length`) without accounting for thread concurrency vs. backlog queuing semantics.

---

## D. Complete End-to-End Project Workflow Diagram (Implemented vs. Future)

```mermaid
flowchart TB
    subgraph Phase1["1. Offline DRL Development (IMPLEMENTED)"]
        A1["Train PPO in AutoScalingEnv\n(train.py -> 50,176 steps)"] --> A2["Save ppo_autoscaler.zip\n& training_history.json"]
        A2 --> A3["Evaluate & Compare vs Threshold\n(evaluate.py, compare_autoscalers.py)"]
    end

    subgraph Phase2["2. Container & K8s Runtime Hosting (IMPLEMENTED)"]
        B1["Build Images:\nadaptive-autoscaling-ppo\nppo-sample-workload"] --> B2["Deploy to Minikube:\nppo-backend (SA + RBAC)\nsample-workload (2 replicas)"]
        B2 --> B3["Enable Metrics Server\n& Port-Forward 8003:8000"]
    end

    subgraph Phase3["3. Live UI & Telemetry Loop (IMPLEMENTED)"]
        C1["React Dashboard (:5173)\nOverview + SimulationRun +\nPolicyComparison + TrainingPerformance"]
        C1 -->|"5s Polling GET /api/metrics/live"| B2
        C1 -->|"POST /api/simulation/run"| A2
    end

    subgraph Phase4["4. Autonomous K8s Actuation (PLANNED / PENDING)"]
        D1["Map Real Metrics -> 4D Obs\n& Retrain for Pod Startup Lag"] -.-> D2["PPO Controller Daemon\n(Dry-Run + Cooldowns + Limits)"]
        D2 -.->|"PATCH deployments/scale"| B2
        D2 -.-> D3["Load Tests (Locust/k6):\nPPO vs Threshold vs K8s HPA"]
    end

    Phase1 --> Phase2
    Phase2 --> Phase3
    Phase3 -.-> Phase4

    style Phase4 stroke-dasharray: 5 5,fill:#1e293b,stroke:#f59e0b,color:#fef3c7
```
