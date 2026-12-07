# 10. Project Runbook, Live Demo Script & External Viva Guide

This document is a practical handbook for running the entire project on Windows PowerShell, presenting a structured demonstration, and answering examiner questions accurately without exaggerating unimplemented components.

---

## Part A: Verified Step-by-Step Windows PowerShell Run Guide

### 1. Activate Python Virtual Environment
```powershell
cd D:\Adaptive-AutoScaling-DRL
.\.venv\Scripts\Activate.ps1
python --version   # Expected: Python 3.11.9
```

### 2. Start & Verify Minikube Kubernetes Cluster
```powershell
# Start Minikube if not already running (Docker driver)
minikube status
# If stopped, run: minikube start --driver=docker

# Verify node status and Kubernetes server version
kubectl get nodes -o wide
```

### 3. Verify Metrics Server & RBAC Permissions
```powershell
# Confirm metrics-server addon is enabled
minikube addons list | Select-String "metrics-server"

# Verify node and Pod CPU/memory reporting works
kubectl top nodes
kubectl top pods -A

# Verify ServiceAccount, Role, and RoleBinding exist
kubectl get serviceaccount,role,rolebinding
```

### 4. Deploy / Verify Backend and Sample Workload in Minikube
> [!NOTE]
> The manifests in `k8s/` specify `:1.0` images (`adaptive-autoscaling-ppo:1.0`, `ppo-sample-workload:1.0`), while the live Minikube cluster currently runs `:1.1` builds (`adaptive-autoscaling-ppo:1.1`, `ppo-sample-workload:1.1`). When loading fresh local Docker images into Minikube, use `minikube image load <image>:<tag>`.

```powershell
# Inspect current running Pods, Deployments, and Services
kubectl get deployments,pods,services

# (Optional) Re-apply manifests from disk
kubectl apply -f D:\Adaptive-AutoScaling-DRL\k8s\ppo-backend-rbac.yaml
kubectl apply -f D:\Adaptive-AutoScaling-DRL\k8s\ppo-backend-deployment.yaml
kubectl apply -f D:\Adaptive-AutoScaling-DRL\k8s\ppo-backend-service.yaml
kubectl apply -f D:\Adaptive-AutoScaling-DRL\k8s\sample-app-deployment.yaml
kubectl apply -f D:\Adaptive-AutoScaling-DRL\k8s\sample-app-service.yaml

# Wait for Pods to become Ready
kubectl get pods -w
```

### 5. Start FastAPI Backend Port-Forward (`8003 -> 8000`)
In `frontend/autoscale-dashboard/.env`, `VITE_API_BASE_URL` is configured as `http://localhost:8003/api`. Open a dedicated PowerShell terminal and keep this running:
```powershell
kubectl port-forward service/ppo-backend 8003:8000
```

### 6. Verify Live Backend & Kubernetes Metrics Endpoints
In a second PowerShell terminal, verify the tunneled Kubernetes backend:
```powershell
# Health check
curl.exe http://localhost:8003/api/health

# Live Kubernetes + sample-workload metrics
curl.exe http://localhost:8003/api/metrics/live
```

### 7. Start the React Dashboard (`http://localhost:5173`)
Open a third PowerShell terminal:
```powershell
cd D:\Adaptive-AutoScaling-DRL\frontend\autoscale-dashboard
npm run dev
```
Open **`http://localhost:5173`** in your browser.
- On the **Overview** page (`/`), verify the top **Live Kubernetes Cluster** panel shows `"Live data"` with green indicator and updates every `5` seconds (`VITE_REFRESH_SEC=5`).
- In the left **Sidebar** footer, check that **API Health Monitor** displays `"Partial Integration"` (meaning backend is healthy and reachable at `:8003`, while lower Overview widgets remain on `VITE_USE_MOCK=true`).

### 8. Generate Real HTTP Workload on `sample-workload` Pods
To watch **Total Requests**, **Active Requests**, **Request Rate (req/sec)**, and **CPU Utilization (%)** rise live on the React dashboard:

**Terminal A (port-forward sample workload service to `localhost:8090`):**
```powershell
kubectl port-forward service/sample-workload 8090:8090
```

**Terminal B (send concurrent CPU-bound PBKDF2 requests):**
```powershell
# Send 30 requests in parallel bursts using PowerShell background jobs
1..30 | ForEach-Object {
    Start-Job -ScriptBlock {
        Invoke-RestMethod -Uri "http://localhost:8090/work?iterations=400000" | Out-Null
    }
} | Wait-Job | Receive-Job
Get-Job | Remove-Job
```
Immediately watch the **Live Kubernetes Cluster** panel on `http://localhost:5173`: `Total Requests`, `Request Rate`, and Pod `CPU (m)` will update on the next 5-second poll!

### 9. Demonstrate Offline PPO Simulation & ML Pipeline
1. **In the UI:** Open **PPO Simulation** (`/simulation`), set steps to `100`, click **Run PPO Simulation**. Explain the live `POST /api/simulation/run` execution, KPI cards (`Reward: -35.582`, `Cost: 47.4`, `SLA Violations: 0`, `Avg CPU: 49.82%`), Action Distribution donut (`95%` Maintain), CPU/Server/Response Time charts, and Decision Timeline table.
2. **In the UI:** Open **Training Performance** (`/training-performance`) to show the `501`-episode (`50,176`-timestep) learning curve from `training_history.json`, and **PPO vs Threshold** (`/comparison`) to show CSV-backed comparison charts.
3. **In CLI (Optional):**
   ```powershell
   cd D:\Adaptive-AutoScaling-DRL
   .\.venv\Scripts\python.exe .\check_ppo_model.py
   .\.venv\Scripts\python.exe .\compare_autoscalers.py
   ```

### 10. Honest Limitations Statement During Live Demo
When asked about Kubernetes scaling during the demo, state clearly:
> *"Right now, our project successfully demonstrates two connected capabilities: (1) a trained PPO RL agent validated in our Gymnasium CloudSimulator (`0` SLA violations and `>86%` thrashing reduction vs. Threshold), and (2) a live Minikube Kubernetes cluster where FastAPI collects real CPU, memory, and HTTP request metrics from our `sample-workload` Pods via RBAC and streams them live to the React dashboard every 5 seconds. The final closed-loop controller that translates live Kubernetes metrics to patch Pod replicas dynamically is our next scheduled engineering stage."*

---

## Part B: Structured Project Presentation Scripts

### 1. Two-Minute Project Introduction
> "Good morning/afternoon everyone. My MCA final-year project is titled **Adaptive Resource Provisioning in Cloud Computing Using PPO-Based Reinforcement Learning**.
>
> In cloud environments, traffic fluctuates continuously. Static threshold autoscalers—like `scale up at 70% CPU` and `scale down at 30%`—react too late after queues already build up, causing SLA latency breaches and rapid back-and-forth server thrashing.
>
> To solve this, I formulated cloud auto-scaling as a Markov Decision Process inside a custom Gymnasium environment (`AutoScalingEnv` + `CloudSimulator`) and trained a **Proximal Policy Optimization (PPO)** agent using Stable-Baselines3 and PyTorch. Our regularized reward function balances server cost, response time, SLA breaches, CPU overload limits, and a scaling-churn penalty.
>
> In 10-seed and 100-seed simulation comparisons against a 70%/30% threshold baseline, PPO reduced SLA violations to **zero** and cut scaling thrashing by **over 86%** at a small 3–5% cost trade-off. Beyond simulation, I built a full-stack **FastAPI + React + Docker** platform deployed onto **Minikube Kubernetes** with RBAC and Metrics Server, actively streaming real Pod CPU, memory, and request rates onto the dashboard."

### 2. Five-Minute Technical Architecture Explanation
Walk through [`02_System_Architecture.md`](./02_System_Architecture.md) in four steps:
1. **RL & Simulator Core:** Explain `CloudSimulator` (`1–10` servers, `100` req/server, queue $q_t$, latency $T_{\text{resp}} = 1 + 10 \cdot q_{t+1}/C_t$), 4D state vector `[CPU, Queue, Servers, Workload]`, 3 discrete actions `{Scale Down, Maintain, Scale Up}`, and the 5-term reward equation.
2. **Why PPO:** Explain Actor-Critic (`MlpPolicy` `[64, 64]`), GAE ($\lambda=0.95, \gamma=0.99$), and clipped surrogate objective ($\epsilon=0.2$) preventing catastrophic policy collapse.
3. **Backend & Containers:** Explain FastAPI routers (`simulation.py`, `comparison.py`, `training.py`, `live_metrics.py`), CPU-only PyTorch Docker optimization (`adaptive-autoscaling-ppo`), and multi-stage Node-to-Nginx frontend (`adaptive-autoscaling-frontend`).
4. **Minikube Live Monitoring:** Explain `sample-workload` (`/work` PBKDF2 CPU load + `/metrics`), `metrics-server`, `ppo-backend-sa` RBAC (`get`/`list`), and `api/live_metrics.py` aggregating cluster CPU% + Pod HTTP telemetry.

### 3. Five-Minute Dashboard Demonstration
1. Start at **Overview** (`/`): Point to **Live Kubernetes Cluster** at the top (real data from `/api/metrics/live` refreshing every 5s), show Pod rows, trigger `/work` load, watch numbers rise. Openly point out that the lower fleet/KPI cards are mock-backed UI scaffolds (`VITE_USE_MOCK=true`, shown honestly by the Sidebar's *"Partial Integration"* badge).
2. Switch to **PPO Simulation** (`/simulation`): Run `100` steps live, inspect action donut (`95%` Maintain) and Decision Timeline table.
3. Switch to **Training Performance** (`/training-performance`): Show real `501`-episode reward convergence from `training_history.json`.
4. Switch to **PPO vs Threshold** (`/comparison`): Show metric comparison table & Recharts bar charts, noting CSV reconciliation.
5. Open **Settings** (`/settings`): Show refresh interval selector (`3s / 5s / 10s / 30s`) and `.env` connection status.

### 4. Two-Minute Research Results Explanation
Highlight exact verified values from [`07_Research_Methodology_and_Results.md`](./07_Research_Methodology_and_Results.md):
- **10-Seed (`three_model_comparison_summary.csv`):** Threshold (`44.91` cost, `1.22s` latency, `1.5` SLA violations, `49.4` scaling actions) vs. PPO (`46.38` cost, `1.00s` latency, `0.0` SLA violations, `6.3` scaling actions — `87.2%` churn reduction).
- **100-Seed Paired Verification:** Zero SLA violations (`0.00` vs `1.26`), `-14.7%` latency (`1.007s` vs `1.180s`), `-86.4%` thrashing (`7.02` vs `51.46`), `+4.8%` cost (`$46.91` vs `$44.76`). Emphasize honesty: PPO costs slightly more because Threshold under-provisions and drops SLAs.

### 5. Two-Minute Limitations & Future Work
1. Simulation results vs. real Kubernetes Pods (`CloudSimulator` has `0s` boot lag; real Pods need `5–30s`).
2. `active_work_requests` measures concurrent HTTP threads, not `queue_length` backlog.
3. PPO has feedforward `incoming_workload` visibility in `AutoScalingEnv` whereas Threshold uses lagged CPU.
4. Next steps: Build `state_adapter.py`, retrain/calibrate PPO with Pod startup delay, update RBAC (`deployments/scale`), add cooldowns, and benchmark live PPO vs. Kubernetes HPA using Locust/k6.

---

## Part C: Comprehensive Viva Question & Answer Bank (60 Questions)

### Section 1: 20 Important General External Viva Questions

1. **Q: What problem does your project solve in one sentence?**  
   **A:** It uses Proximal Policy Optimization (PPO) reinforcement learning to automatically decide when to scale cloud server capacity up, down, or hold steady—eliminating SLA latency violations and suppressing scaling thrashing compared to static CPU threshold rules.
2. **Q: Does your PPO model currently scale real Kubernetes Pods automatically?**  
   **A:** Not yet. Currently, PPO scales simulated virtual servers inside `CloudSimulator` via `/api/simulation/run`, while our Kubernetes cluster hosts `ppo-backend` and `sample-workload` (2 replicas) and streams real Pod metrics to the dashboard via `/api/metrics/live`. Closed-loop replica patching is the next engineering phase.
3. **Q: What is the difference between `CloudSimulator` and your Minikube Kubernetes deployment?**  
   **A:** `CloudSimulator` is a mathematical Python queuing simulator (`1–10` servers, `100` req/step capacity, `$0.10/step`) used for fast RL training and evaluation. Minikube runs real containerized Pods (`ppo-backend` and `sample-workload`), real Kubernetes APIs, and `metrics-server` for live monitoring.
4. **Q: What is controller thrashing and how did you solve it?**  
   **A:** Thrashing is rapid back-and-forth scaling (`Scale Up -> Scale Down -> Scale Up`) around static threshold boundaries. We added an explicit action penalty (`-0.02` when `action != 1`) in `AutoScalingEnv`, reducing scaling actions from `49.4` (Threshold) to `6.3` (PPO) in the 10-seed benchmark.
5. **Q: Why did PPO cost slightly more than Threshold (`46.38` vs `44.91`)?**  
   **A:** Because Threshold reacts late and under-provisions during spikes, saving a small amount of server cost while suffering `1.5` SLA violations per episode. PPO invests ~`3.3%–4.8%` more capacity to keep utilization near `~48%`, achieving `0.0` SLA violations.
6. **Q: What is an SLA violation in your project?**  
   **A:** In `rl_environment/autoscaling_env.py`, an SLA violation occurs whenever simulated end-to-end `response_time > 5.0` seconds, triggering a `-2.0` reward penalty.
7. **Q: Why does the Overview page have both live Kubernetes cards and mock cards?**  
   **A:** We preserved the full UI layout while incrementally wiring real backends. `LiveKubernetesMetrics.jsx` calls `GET /api/metrics/live` directly regardless of `VITE_USE_MOCK`, whereas lower Overview panels use `mockData.js` because their dedicated historical DB endpoints (`/dashboard/kpis`, `/metrics/cpu`, etc.) are not built yet.
8. **Q: Why does the Sidebar show "Partial Integration"?**  
   **A:** In `Sidebar.jsx`, when `GET /api/health` returns `healthy` (`backendConnected === true`) and `VITE_USE_MOCK=true`, it explicitly labels the status `"Partial Integration"` for transparency.
9. **Q: Are `active_work_requests` in `sample-workload` equal to `queue_length` in PPO?**  
   **A:** No. `ThreadingHTTPServer` handles requests concurrently in threads, so `active_work_requests` counts requests currently executing CPU work, not waiting in a FIFO backlog queue. Mapping that difference is a documented next step.
10. **Q: How does `sample-workload` generate real CPU load?**  
    **A:** Its `/work` endpoint runs `hashlib.pbkdf2_hmac("sha256", ...)` for `10,000` to `1,000,000` iterations (default `200,000`), creating measurable Pod CPU spikes captured by Metrics Server.
11. **Q: What happens if one `sample-workload` Pod fails to respond to `/metrics`?**  
    **A:** In `api/live_metrics.py`, HTTP scraping is wrapped in `try...except requests.RequestException`, logging the Pod error into `telemetry_errors` while still returning Kubernetes API/Metrics Server data and other healthy Pods.
12. **Q: How did you containerize the backend efficiently?**  
    **A:** Using `python:3.11-slim` and installing the CPU-only PyTorch wheel (`https://download.pytorch.org/whl/cpu`), avoiding multi-GB CUDA GPU drivers since MLP inference only needs CPU.
13. **Q: How is the React frontend served in Docker?**  
    **A:** Via a two-stage `Dockerfile`: Stage 1 (`node:20-alpine`) compiles React into `/app/dist`; Stage 2 (`nginx:alpine`) serves static files on port `80` with `nginx.conf` fallback (`try_files $uri $uri/ /index.html`).
14. **Q: Why do `Original PPO` and `Improved PPO` show identical numbers (`46.38`, `0.0` SLA) in `three_model_comparison_summary.csv`?**  
    **A:** Because `train.py` saved the improved reward model directly to `ppo_autoscaler.zip` on Nov 3, overwriting the earlier checkpoint. When `compare_autoscalers.py` ran later, both ZIP files represented the improved policy.
15. **Q: What RBAC permissions does `ppo-backend` currently have?**  
    **A:** `ppo-backend-sa` binds `ppo-backend-role`, which allows `get` and `list` on `pods`, `apps/deployments`, and `metrics.k8s.io/pods` in namespace `default`—read-only by design for safety.
16. **Q: How many timesteps and episodes was the PPO agent trained for?**  
    **A:** `train.py` requested `total_timesteps=50000`, and because `n_steps=256`, SB3 ran `196` rollouts totaling `50,176` timesteps (`501` episodes of `100` steps each, logged in `training_history.json`).
17. **Q: What is the difference between `evaluate.py` and `compare_autoscalers.py`?**  
    **A:** `evaluate.py` tests only PPO across 10 seeds (`100–109`) and writes `ppo_evaluation_results.csv`. `compare_autoscalers.py` generates identical seeded workloads (`rng(seed)`) and tests Threshold, Original PPO, and Improved PPO side by side.
18. **Q: Why is `Streamlit` in `requirements.txt` if the UI is React?**  
    **A:** It was installed in the Python environment during early exploration (`requirements.txt` came from `pip freeze`), but the actual dashboard is 100% React 18 + Vite + Tailwind CSS.
19. **Q: How can a user change the live Kubernetes refresh interval?**  
    **A:** Go to `/settings`, change **Auto-refresh interval** (`3s`, `5s`, `10s`, `30s`), and click **Save changes**. `SettingsContext` updates `localStorage` and `LiveKubernetesMetrics.jsx` immediately polls at the new interval.
20. **Q: What is the single biggest challenge before enabling live PPO pod scaling?**  
    **A:** Bridging the sim-to-real gap: converting real RPS/concurrency telemetry into calibrated observations, accounting for 5–30s Kubernetes Pod startup lag via retraining/cooldowns, and expanding RBAC to patch `deployments/scale`.

---

### Section 2: 10 Technical Questions on PPO & RL

1. **Q: What is the exact 4D observation vector in `AutoScalingEnv`?**  
   **A:** `[last_cpu_utilization (0..100), last_queue_length (0..10000), servers (1..10), current_workload (0..1000)]` as `float32`.
2. **Q: Are observations normalized to `[0, 1]` before entering the neural network?**  
   **A:** No. `_get_observation()` clips values within their physical bounds (`[0..100]`, `[0..10000]`, `[1..10]`, `[0..1000]`) rather than normalizing to `[0, 1]`. Adding `VecNormalize` or min-max scaling is recommended for live K8s integration.
3. **Q: What is the exact discrete action mapping?**  
   **A:** `spaces.Discrete(3)`: `0 = Scale Down (-1)`, `1 = Maintain (0)`, `2 = Scale Up (+1)`.
4. **Q: Write out the exact terms of your reward function.**  
   **A:** `-(0.6 * (servers/10) + 0.3 * min(response_time/5.0, 2.0))`, minus `2.0` if `response_time > 5.0`, minus `0.5` if `cpu > 90`, minus `0.02` if `action != 1`.
5. **Q: Why did you choose `0.6` for cost weight and `0.3` for response weight?**  
   **A:** Giving cost slightly higher baseline weight (`0.6` vs `0.3`) prevents PPO from lazily keeping all `10` servers running forever, while the sharp `-2.0` SLA cliff still forces PPO to scale up whenever queue delay threatens `5.0s`.
6. **Q: What neural network architecture does SB3 `PPO("MlpPolicy")` use here?**  
   **A:** Stable-Baselines3's default `ActorCriticPolicy` with separate `64 -> 64` `Tanh` MLP feature extractors for policy (actor) and value (critic) heads.
7. **Q: What hyperparameters were set in `train.py`?**  
   **A:** `learning_rate=0.0003`, `n_steps=256`, `batch_size=64`, `gamma=0.99`, `seed=42`, plus SB3 defaults `n_epochs=10`, `gae_lambda=0.95`, `clip_range=0.2`.
8. **Q: Why does PPO use `deterministic=True` during evaluation and FastAPI simulation?**  
   **A:** During training PPO samples stochastically to explore; during evaluation (`evaluate.py`, `api/simulation.py`), `deterministic=True` selects `argmax` over action probabilities for reproducible, optimal control.
9. **Q: Why does `truncated=True` end episodes instead of `terminated=True`?**  
   **A:** Following Gymnasium v1.x standards, reaching `max_steps=100` is a time-limit truncation (`truncated=True, terminated=False`), not a terminal failure state, allowing proper value bootstrapping at step 100.
10. **Q: What happens in `AutoScalingEnv.reset()` for initial CPU?**  
    **A:** It samples `current_workload` in `[50, 400]` and computes `last_cpu_utilization = min(100.0, (workload / (2 * 100)) * 100.0)` with `last_queue_length = 0.0`, matching `compare_autoscalers.py`'s `ThresholdAutoScaler` initialization.

---

### Section 3: 10 Questions on Kubernetes & Docker

1. **Q: What Kubernetes version and Minikube driver are running?**  
   **A:** Kubernetes `v1.37.0` inside Minikube `v1.39.0` using the `docker` driver (`kicbase:v0.0.51`, `containerd://2.3.4`).
2. **Q: Why does `api/live_metrics.py` call `config.load_incluster_config()` instead of `load_kube_config()`?**  
   **A:** Because `ppo-backend` runs *inside* a Kubernetes Pod, where Kubernetes automatically mounts the ServiceAccount token and CA cert at `/var/run/secrets/kubernetes.io/serviceaccount/`. `load_kube_config()` is used only by host scripts like `controller/metrics_collector.py`.
3. **Q: Why are `ppo-backend` and `sample-workload` both `ClusterIP` Services?**  
   **A:** `ClusterIP` exposes services strictly inside the cluster network (`10.101.151.184:8000` and `10.100.48.205:8090`). During local Windows development we access them securely via `kubectl port-forward`.
4. **Q: How does `api/live_metrics.py` fetch application metrics from individual Pods?**  
   **A:** It lists Pods matching `label_selector="app=sample-workload"`, reads each Pod's internal `pod.status.pod_ip`, and queries `http://<pod_ip>:8090/metrics` directly so per-Pod request counts are separated.
5. **Q: Why did `sample-workload` deployment specify `cpu: "100m"` request?**  
   **A:** Without `resources.requests.cpu`, `metrics.k8s.io` still reports raw millicores, but Kubernetes cannot calculate `%` utilization (`utilization_percent = total_cpu / requested_cpu * 100`). Setting `100m` per Pod gives `200m` total for 2 replicas.
6. **Q: What is the difference between `readinessProbe` and `livenessProbe` in your YAMLs?**  
   **A:** `readinessProbe` checks `/api/health` (or `/health`) before routing traffic to a Pod; `livenessProbe` restarts the container if the process deadlocks and stops responding.
7. **Q: Why did `docker-compose.yml` use port `8001:8000` while Minikube port-forward uses `8003:8000`?**  
   **A:** Docker Compose runs the backend on host port `8001` (`frontend` on `3000`) alongside the containerized stack, whereas local Vite dev (`npm run dev` on `:5173`) targets `:8003` via `.env` (`VITE_API_BASE_URL=http://localhost:8003/api`) to avoid port conflicts with Docker Compose!
8. **Q: Why does `/api/metrics/live` fail if called on the Docker Compose `:8001` backend?**  
   **A:** Because `docker-compose` runs outside Kubernetes without a mounted ServiceAccount token, so `config.load_incluster_config()` raises an exception (`HTTP 500`).
9. **Q: What does `.dockerignore` exclude and why?**  
   **A:** Root `.dockerignore` excludes `.venv/`, `__pycache__/`, `frontend/`, `.git/`, and `.env` so the backend image (`2.37 GB`) doesn't copy huge Windows virtual environments or React `node_modules`.
10. **Q: What happens when you run `kubectl top pods`?**  
    **A:** `kubectl` queries the aggregated API `metrics.k8s.io/v1beta1`, which is served by the `metrics-server` Pod in `kube-system` using data scraped from node Kubelet/cAdvisor.

---

### Section 4: 10 Questions on Dashboard & Backend APIs

1. **Q: Which React pages call the real FastAPI backend regardless of `VITE_USE_MOCK=true`?**  
   **A:** `LiveKubernetesMetrics` on `Overview`, `SimulationRun` (`/simulation`), `PolicyComparison` (`/comparison`), `TrainingPerformance` (`/training-performance`), and the `Sidebar` health badge.
2. **Q: What happens inside `useApi.js` when a background poll fails after an earlier success?**  
   **A:** It sets `error`, stops `refreshing`, and deliberately preserves the previous `data` (`"stale"` display) rather than wiping charts blank—visible in `LiveKubernetesMetrics.jsx` as `"Connection issue"` while keeping last known metrics readable.
3. **Q: How does `LiveKubernetesMetrics.jsx` pause polling when the user switches browser tabs?**  
   **A:** `useApi.js` checks `if (!document.hidden) load({ silent: true })` inside `setInterval`, saving unnecessary cluster API traffic when the tab isn't visible.
4. **Q: Why does `PPOPerformance` (`/ppo-performance`) show mock data while `TrainingPerformance` (`/training-performance`) shows real data?**  
   **A:** `PPOPerformance` belongs to the standalone `src/analytics/` module controlled by `analyticsConfig.useMock = true` in `analyticsService.js`, whereas `TrainingPerformance` calls `getTrainingHistory()` (`GET /api/training/history`) in `src/services/api.js`.
5. **Q: What validation does `POST /api/simulation/run` enforce?**  
   **A:** Pydantic `SimulationRequest` enforces `steps: int = Field(default=100, ge=1, le=1000)`, returning HTTP `422` for out-of-range inputs and HTTP `404` if `ppo_autoscaler.zip` is missing.
6. **Q: Does `POST /api/simulation/run` randomize workloads on every click?**  
   **A:** No—line 38 of `api/simulation.py` calls `env.reset(seed=42)` so every `100`-step run reproduces the exact verified baseline (`reward: -35.582`, `cost: 47.4`, `0` SLA violations) cleanly during demos.
7. **Q: What CORS origins are allowed in `api/main.py`?**  
   **A:** `http://localhost:5173` (Vite dev server) and `http://localhost:3000` (Docker Nginx frontend).
8. **Q: How does `workload/app.py` calculate `request_rate_per_second` safely across threads?**  
   **A:** It records `time.monotonic()` timestamps in a `deque` protected by `threading.Lock()`, pops entries older than `10` seconds upon each `/metrics` scrape, and divides `len(request_timestamps)` by `10`.
9. **Q: Where are Settings stored in the UI?**  
   **A:** In browser `localStorage` under key `autoscale.settings` (`api.js` notes there is no backend `/settings` endpoint yet).
10. **Q: Why does `PolicyComparison.jsx` show `82.96` cost for PPO instead of `46.38`?**  
    **A:** Because `PolicyComparison.jsx` calls `GET /api/comparison/summary`, which reads `autoscaler_comparison_summary.csv` (from Nov 2), whereas the improved comparison (`46.38`) was written to `three_model_comparison_summary.csv`. Updating `api/comparison.py` or regenerating `autoscaler_comparison_summary.csv` resolves this immediately.

---

### Section 5: 10 Questions on Research Methodology & Results

1. **Q: How did you ensure fairness when comparing PPO and Threshold in `compare_autoscalers.py`?**  
   **A:** Both controllers started at `2` servers, received identical integer arrays from `generate_workload(seed, 100)`, initialized CPU identically from `workload[0]`, and `evaluate_ppo` asserted `int(obs[3]) == requests` at every step.
2. **Q: What unfairness or asymmetry still exists between PPO and Threshold?**  
   **A:** PPO's state vector contains `obs[3]` (the current step's incoming workload `w_t`) before scaling, giving PPO feedforward visibility, whereas `ThresholdAutoScaler` only sees `previous_cpu` from the prior step.
3. **Q: How is CPU utilization converted to response time in `CloudSimulator`?**  
   **A:** Response time depends on remaining queue backlog: `response_time = 1 + (queue_length / max(total_capacity, 1)) * 10`. As long as `total_capacity >= queue + incoming`, backlog stays `0` and response time stays at `1.0s`.
4. **Q: How was infrastructure cost modeled in experiments?**  
   **A:** Linearly at `$0.10` per active server per simulation step (`estimated_cost = self.servers * 0.10`), summed over `100` steps.
5. **Q: How much did PPO improve total scaling stability in the 10-seed `three_model_comparison_summary.csv`?**  
   **A:** Total scaling actions dropped from `49.4` per episode (`26.0` up + `23.4` down) for Threshold to `6.3` per episode (`4.4` up + `1.9` down) for PPO—an **87.2% reduction**, with PPO maintaining steady capacity on `93.7%` of steps.
6. **Q: What happened in the 100-seed verification experiment?**  
   **A:** Across seeds `100–199` (`evaluation_100seeds_summary.csv`), PPO achieved `-34.99 ± 0.86` reward vs `-43.08 ± 3.96` for Threshold, `0.00` vs `1.26 ± 1.39` SLA violations, `1.007s` vs `1.180s` response time, `7.02` vs `51.46` scaling actions (`-86.4%`), and `$46.91` vs `$44.76` cost (`+4.8%`).
7. **Q: Why is a paired statistical test preferred over an independent-samples test for these seeds?**  
   **A:** Because both PPO and Threshold ran on the exact same workload sequences generated by each seed `s`, creating matched pairs where paired differences isolate algorithmic performance from workload variance.
8. **Q: What happened during training from Episode 1 to Episode 501 in `training_history.json`?**  
   **A:** Episode 1 started at reward `-149.7218` during random exploration, and by Episode 501 converged cleanly to `-34.58` across `100`-step episodes.
9. **Q: Why wasn't `check_ppo_model.py` affected by simulation randomness?**  
   **A:** It passes a fixed NumPy test vector `[50.0, 0.0, 2.0, 100.0]` (`50%` CPU, `0` queue, `2` servers, `100` workload) directly into `model.predict(..., deterministic=True)`, verifying the model loads and outputs action `2` (`SCALE UP`).
10. **Q: How will you evaluate PPO on real Kubernetes workloads once the controller is built?**  
    **A:** By running identical Locust/k6 traffic curves against four configurations—Fixed Replicas (`2`), Threshold Controller, Kubernetes Native HPA, and PPO Controller—measuring CPU%, memory, p50/p95 HTTP latency, SLA violations, pod-hours cost proxy, and scaling frequency.
