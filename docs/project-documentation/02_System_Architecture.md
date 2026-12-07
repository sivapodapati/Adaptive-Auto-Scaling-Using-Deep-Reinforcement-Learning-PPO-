# 02. Complete System Architecture

This document presents the actual, verified architecture of `D:\Adaptive-AutoScaling-DRL` across all code layers, Docker containers, and Kubernetes cluster resources.

> [!IMPORTANT]
> The system currently operates across **two distinct execution environments**: (A) a **Research / Simulation Environment** where the PPO agent runs inside a discrete queuing simulator, and (B) a **Kubernetes / Live Monitoring Environment** where the FastAPI backend collects real CPU, memory, and HTTP request metrics from running Minikube Pods. **Closed-loop PPO control over live Kubernetes Deployment replicas is a planned future integration and is NOT yet implemented.**

---

## 1. Overall System Architecture (Implemented vs. Planned)

```mermaid
flowchart TB
    User["User / Administrator / Examiner"] -->|HTTP :5173 dev or :3000 Docker| UI["React 18 + Vite Dashboard"]

    subgraph UI_Layers["Frontend Data Sources (src/services/api.js)"]
        UI_Mock["Mock Data Builders\n(mockData.js & analyticsMockData.js)\nActive for 6 Overview panels + 5 pages"]
        UI_LiveK8s["LiveKubernetesMetrics Component\nPolls every 5s (VITE_REFRESH_SEC)"]
        UI_SimPages["SimulationRun, PolicyComparison,\nTrainingPerformance Pages"]
    end

    UI --> UI_Mock
    UI --> UI_LiveK8s
    UI --> UI_SimPages

    UI_LiveK8s -->|"GET /api/metrics/live\n(via :8003 port-forward or :8001 Docker)"| FastAPI
    UI_SimPages -->|"POST /api/simulation/run\nGET /api/comparison/*\nGET /api/training/history"| FastAPI

    subgraph EnvA["Environment A: Research & Simulation Pipeline (IMPLEMENTED)"]
        direction TB
        FastAPI["FastAPI Backend (api/main.py)\nPort 8000 (Docker: 8001, K8s: 8003)"]
        ModelFile["ppo_autoscaler.zip\n(Stable-Baselines3 ActorCriticPolicy)"]
        GymEnv["AutoScalingEnv (rl_environment/autoscaling_env.py)\nBox(4,) -> Discrete(3)"]
        Sim["CloudSimulator (environment/cloud_simulator.py)\n1..10 virtual servers, queue & latency math"]
        Baseline["ThresholdAutoScaler (baselines/threshold_autoscaler.py)\nCPU > 70% up / CPU < 30% down"]
        Trainer["Offline Scripts: train.py, evaluate.py,\ncompare_autoscalers.py -> CSVs & JSON"]

        FastAPI -->|"simulation.py loads"| ModelFile
        FastAPI -->|"steps env"| GymEnv
        GymEnv --> Sim
        Trainer --> ModelFile
        Trainer --> GymEnv
        Trainer --> Baseline
    end

    subgraph EnvB["Environment B: Minikube Kubernetes Live Monitoring (IMPLEMENTED)"]
        direction TB
        K8sAPI["Kubernetes API Server\n(apps/v1, core/v1, RBAC: ppo-backend-sa)"]
        MetricsSrv["Kubernetes Metrics Server\n(metrics.k8s.io/v1beta1)"]
        SampleDep["Deployment: sample-workload\n(2 Replicas, port 8090)"]
        Pod1["Pod: sample-workload-...-1\n/work, /metrics, /health"]
        Pod2["Pod: sample-workload-...-2\n/work, /metrics, /health"]
        HostCol["Host Script: controller/metrics_collector.py\n(Manual local CLI via port-forward)"]

        FastAPI -->|"live_metrics.py\nload_incluster_config()\nGET pods & deployment"| K8sAPI
        FastAPI -->|"GET pod usage"| MetricsSrv
        FastAPI -->|"HTTP GET http://<pod_ip>:8090/metrics"| Pod1
        FastAPI -->|"HTTP GET http://<pod_ip>:8090/metrics"| Pod2
        SampleDep --> Pod1
        SampleDep --> Pod2
        MetricsSrv -.->|cAdvisor scrape| Pod1
        MetricsSrv -.->|cAdvisor scrape| Pod2
    end

    subgraph Future["Planned Phase: Autonomous K8s Scaling Loop (PENDING - NOT IMPLEMENTED)"]
        direction LR
        StateMap["Real Metrics -> State Mapper\n[CPU%, Queue?, Replicas, RPS]"] -.->|"Planned"| PPO_Ctrl["PPO K8s Controller Daemon"]
        PPO_Ctrl -.->|"Planned: PATCH deployments/scale\n(Requires RBAC update + cooldowns)"| SampleDep
    end

    EnvB -.->|"Future telemetry feed"| StateMap

    style Future stroke-dasharray: 5 5,fill:#1e293b,stroke:#f59e0b,color:#fef3c7
```

---

## 2. Environment A: Research / Simulation Environment

Environment A runs completely in Python memory using synthetic workloads and deterministic queuing formulas. It is independent of Kubernetes.

| Component | Actual File / Artifact | Responsibility |
| :--- | :--- | :--- |
| **Cloud Simulator** | `environment/cloud_simulator.py` | Simulates discrete-time request arrivals, queue buffering (`queue_length`), server processing (`100` req/server), CPU utilization, response time, and `$0.10/server/step` cost. Explicitly states it does *not* use real AWS/Azure resources. |
| **Gymnasium RL Environment** | `rl_environment/autoscaling_env.py` | Wraps `CloudSimulator` in a `gym.Env` subclass (`AutoScalingEnv`) defining a 4D continuous observation space, 3-action discrete space, uniform random workload generator (`50–400`), and multi-objective reward function. |
| **Threshold Baseline** | `baselines/threshold_autoscaler.py` | Implements `ThresholdAutoScaler`: returns `+1` when CPU > `70%`, `-1` when CPU < `30%`, and `0` otherwise. |
| **PPO Training Pipeline** | `train.py` | Runs `check_env`, wraps `AutoScalingEnv` with `Monitor`, trains `PPO("MlpPolicy")` for `50,000` target timesteps (`50,176` actual due to `n_steps=256` rollout rounding), and saves `ppo_autoscaler.zip` and `training_history.json`. |
| **Evaluation & Comparison** | `evaluate.py`, `compare_autoscalers.py` | Evaluates PPO across 10 seeds (`100–109`), generates identical workloads for Threshold vs. PPO models, and exports CSV reports (`ppo_evaluation_results.csv`, `autoscaler_comparison*.csv`, `three_model_comparison*.csv`). |
| **Simulation & History APIs** | `api/simulation.py`, `api/comparison.py`, `api/training.py` | FastAPI routers allowing the React frontend to run fresh 1–1000 step PPO simulations on demand and inspect logged training curves and comparison CSVs. |

---

## 3. Environment B: Kubernetes / Real Monitoring Environment

Environment B runs inside a live **Minikube (v1.39.0 / Kubernetes v1.37.0)** cluster powered by Docker Desktop / WSL2.

| Component | Actual File / Cluster Resource | Responsibility |
| :--- | :--- | :--- |
| **Minikube Cluster** | Container `minikube` (`kicbase:v0.0.51`) | Single-node Kubernetes control plane + worker running `containerd://2.3.4` on Debian 12. |
| **Sample Workload App** | `workload/app.py`, `workload/Dockerfile` | Python `ThreadingHTTPServer` on port `8090`. Serves `/work` (PBKDF2-HMAC-SHA256 CPU-bound hashing), `/metrics` (thread-safe total, active, and 10s rolling request counts), and `/health`. |
| **Sample Workload Deployment & Service** | `k8s/sample-app-deployment.yaml`, `k8s/sample-app-service.yaml` | Runs `2` replicas of `sample-workload` (`ppo-sample-workload:1.1` live in cluster; YAML specifies `:1.0`), `100m` CPU request / `500m` limit, `64Mi` mem request / `128Mi` limit, ClusterIP `8090`. |
| **Metrics Server** | Minikube addon `metrics-server` | Scrapes real CPU (`millicores`/`nanocores`) and memory (`Ki`/`Mi`) from Kubelet/cAdvisor and exposes `metrics.k8s.io/v1beta1`. |
| **RBAC Security** | `k8s/ppo-backend-rbac.yaml` | Creates `ServiceAccount` `ppo-backend-sa`, `Role` `ppo-backend-role`, and `RoleBinding` `ppo-backend-rolebinding` granting **read-only (`get`, `list`)** permissions on `pods`, `apps/deployments`, and `metrics.k8s.io/pods` in `default` namespace. |
| **PPO Backend Deployment & Service** | `k8s/ppo-backend-deployment.yaml`, `k8s/ppo-backend-service.yaml` | Deploys FastAPI backend (`adaptive-autoscaling-ppo:1.1` live in cluster; YAML specifies `:1.0`) under `serviceAccountName: ppo-backend-sa`, exposed as ClusterIP service `ppo-backend:8000`. |
| **Live Metrics API** | `api/live_metrics.py` | Inside the cluster, uses `config.load_incluster_config()` to read Deployment replica status, Pod list, and Metrics Server usage, and directly calls `http://<pod_ip>:8090/metrics` on each Running Pod, returning aggregated JSON at `GET /api/metrics/live`. |
| **Host CLI Collector (Prototype)** | `controller/metrics_collector.py` | Standalone local Python script using `config.load_kube_config()` and hardcoded `localhost:8092`/`8093` port-forwards for manual terminal inspection. Not used by FastAPI or React. |
| **React Live Cluster Widget** | `src/components/overview/LiveKubernetesMetrics.jsx` | Mounted at the top of `Overview.jsx`. Polls `GET /api/metrics/live` every `settings.refreshIntervalSec` (default `5` seconds) and displays live CPU%, Memory, Replicas, Request counts, and per-Pod stats. |

---

## 4. Connection Between Environment A and Environment B: Implemented vs. Pending

| Integration Link | Current Status | Technical Reality in Codebase |
| :--- | :---: | :--- |
| **Backend Hosting in Kubernetes** | **Implemented** | FastAPI backend + `ppo_autoscaler.zip` run inside Kubernetes Pod `ppo-backend` alongside `sample-workload`. |
| **Kubernetes Metrics -> FastAPI** | **Implemented** | `api/live_metrics.py` successfully reads real Deployment replicas, Pod CPU/memory (`metrics.k8s.io`), and HTTP request counters from `sample-workload` Pods. |
| **FastAPI Live Metrics -> React Dashboard** | **Implemented** | `LiveKubernetesMetrics.jsx` renders real Kubernetes metrics on `Overview.jsx` via `GET /api/metrics/live`. |
| **Shared State Schema (Sim vs. K8s)** | **Pending (Gap)** | `AutoScalingEnv` expects `[last_cpu_util, last_queue_len, server_count, incoming_workload]`. `live_metrics.py` provides `cpu.utilization_percent`, `ready_replicas`, `workload.active_requests`, and `workload.request_rate_per_second`—it does **not** measure `queue_length` or convert `req/s` into equivalent simulator `requests/step`. |
| **PPO Inference -> K8s Replica Actuation** | **Pending (Not Implemented)** | `PPO.predict()` is called *only* inside `api/simulation.py`, `evaluate.py`, `compare_autoscalers.py`, and `check_ppo_model.py`. No module translates PPO predictions into Kubernetes `patch_namespaced_deployment_scale` calls. |
| **RBAC Write Permissions** | **Pending (Read-Only)** | `k8s/ppo-backend-rbac.yaml` grants `verbs: ["get", "list"]` only. Scaling `deployments/scale` requires `["get", "patch", "update"]`. |

---

## 5. Future PPO-to-Kubernetes Control Architecture (Planned)

When the final integration stage is built, the PPO controller will connect the two environments as follows:

```mermaid
flowchart LR
    subgraph LiveCluster["Minikube / Kubernetes Cluster"]
        Metrics["Metrics Server\n(CPU%, Mem)"] --> Collector["State Adapter\n(Normalizes K8s -> 4D Obs)"]
        Pods["sample-workload Pods\n(/metrics: RPS, active reqs, queue)"] --> Collector
        Dep["sample-workload Deployment\n(spec.replicas: 1..10)"]
    end

    Collector -->|"s_t = [CPU%, Queue_est, Replicas, RPS_scaled]"| Agent["PPO Controller Loop\n(Loads retrained PPO model)"]
    Agent -->|"a_t in {0:-1, 1:0, 2:+1}"| Guard["Safety & Cooldown Guard\n- Min/Max bounds (1..10)\n- Cooldown timer (e.g., 30-60s)\n- No concurrent HPA"]
    Guard -->|"AppsV1Api.patch_namespaced_deployment_scale\n(RBAC: deployments/scale patch)"| Dep
    Agent -.->|"Audit Log"| DB["Scaling Action History\n(API -> Dashboard)"]

    style Agent stroke-dasharray: 5 5
    style Guard stroke-dasharray: 5 5
    style Collector stroke-dasharray: 5 5
    style DB stroke-dasharray: 5 5
```

1. **Observation Mapping:** A state-adapter component will sample CPU utilization from `metrics.k8s.io`, current `spec.replicas` from `AppsV1Api`, and request arrival rate / backlog metrics from an HTTP queue or Ingress/Prometheus exporter, scaling them into the exact numerical domain expected by the PPO policy.
2. **Model Calibration / Retraining:** Because real Kubernetes Pods take **seconds** to boot and become `Ready` (unlike `0s` in `CloudSimulator`), and `sample-workload` handles concurrent CPU-bound threads differently from `100 req/server` discrete batches, the PPO model should be retrained or calibrated with provisioning delay and real throughput curves.
3. **RBAC Expansion & Safe Actuation:** `ppo-backend-role` must be granted `patch`/`update` permissions on `apps` -> `deployments/scale`, guarded by `min_replicas=1`, `max_replicas=10`, and a stabilization cooldown period to prevent overlapping actions while new Pods are still starting.
