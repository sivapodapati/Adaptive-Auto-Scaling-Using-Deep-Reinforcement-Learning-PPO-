# Project Technical Documentation & Implementation Report

**Project Title:** Adaptive Resource Provisioning in Cloud Computing Using PPO-Based Reinforcement Learning  
**Repository Root:** `D:\Adaptive-AutoScaling-DRL`  
**Documentation Directory:** `docs/project-documentation/`  
**Degree Context:** MCA Final-Year Major Project  

---

## Executive Reality Check (Read Before Presenting)

This documentation suite was authored strictly by inspecting the actual source code, configuration files, CSV outputs, trained model checkpoints, Docker containers, and active Minikube Kubernetes cluster in `D:\Adaptive-AutoScaling-DRL`.

To ensure complete academic integrity during project reviews and external vivas, keep these verified boundaries clear:

1. **What IS Implemented and Working Today:**
   - **Research & Simulation Pipeline:** Custom discrete queuing simulator (`environment/cloud_simulator.py`), Gymnasium RL environment (`rl_environment/autoscaling_env.py`), trained PPO checkpoints (`ppo_autoscaler.zip`, `ppo_autoscaler_improved.zip`), static threshold baseline (`baselines/threshold_autoscaler.py`), and multi-seed evaluation benchmarks (`evaluate.py`, `compare_autoscalers.py`).
   - **Full-Stack Web Application:** FastAPI backend (`api/main.py`) with live simulation, comparison, training history, and live Kubernetes metrics endpoints, paired with a React 18 + Vite + Tailwind CSS dashboard (`frontend/autoscale-dashboard`).
   - **Containerized & Cluster Deployment:** Docker multi-stage images, Docker Compose stack, and a running Minikube Kubernetes cluster hosting `ppo-backend` (with RBAC ServiceAccount `ppo-backend-sa`), `sample-workload` (2 replicas exposing `/metrics` and `/work`), and `metrics-server`.
   - **Real Kubernetes Telemetry:** `GET /api/metrics/live` collects real CPU/memory from Kubernetes `metrics.k8s.io` and live HTTP request telemetry from `sample-workload` Pods, rendered in the **Live Kubernetes Cluster** section at the top of the dashboard's `Overview` page.
2. **What is Partially Implemented or Mock-Backed:**
   - The `Overview` page's lower KPI cards and charts—along with `Performance Analytics`, `Auto Scaling Monitor`, `Server Infrastructure`, `Activity Logs`, and `PPO Agent Performance` (`/ppo-performance`)—currently display deterministic mock data (`mockData.js` / `analyticsMockData.js`) while `VITE_USE_MOCK=true` and `analyticsConfig.useMock=true`.
   - Three full pages (`Simulation Run`, `PPO vs Threshold` Comparison, and `Training Performance`) plus the `Live Kubernetes Cluster` panel on `Overview` and the sidebar health badge call the real FastAPI backend directly.
3. **What is Pending (Not Yet Implemented):**
   - **Automatic PPO-to-Kubernetes Replica Scaling:** Currently, PPO scales *simulated integer servers* inside `CloudSimulator` (`POST /api/simulation/run`). There is **no** live PPO controller loop patching `sample-workload` Deployment replicas in Kubernetes, and `ppo-backend-role` currently only grants read-only (`get`, `list`) RBAC permissions.

---

## Documentation Index

| # | Document | Topics Covered |
| :---: | :--- | :--- |
| **01** | [`01_Project_Overview.md`](./01_Project_Overview.md) | Project introduction, problem statement, why threshold scaling fails, why RL and PPO were chosen, objectives, scope, novelty, real-world use cases, and expected outcomes. |
| **02** | [`02_System_Architecture.md`](./02_System_Architecture.md) | Dual-environment architecture (Simulation vs. Live Kubernetes), component inventory, implemented vs. pending links, future PPO controller integration, and Mermaid architecture diagrams. |
| **03** | [`03_End_to_End_Workflow.md`](./03_End_to_End_Workflow.md) | Step-by-step PPO training workflow, simulation evaluation workflow, Kubernetes live monitoring workflow (`active_requests` vs. `queue_length`), and end-to-end Mermaid flowcharts. |
| **04** | [`04_Technology_Stack.md`](./04_Technology_Stack.md) | Complete verified technology stack table (versions, purpose, repository location, and justification) across Python, FastAPI, RL, React, Docker, and Kubernetes. |
| **05** | [`05_Dashboard_User_Guide.md`](./05_Dashboard_User_Guide.md) | Page-by-page breakdown of every React route, cards/charts, real vs. mock data matrix, `LiveKubernetesMetrics` widget, 5-second polling mechanism, and dashboard data-flow diagram. |
| **06** | [`06_Backend_API_Documentation.md`](./06_Backend_API_Documentation.md) | Complete FastAPI and sample-workload endpoint reference, exact request/response schemas, verified live JSON payloads, and CSV/mock caveats. |
| **07** | [`07_Research_Methodology_and_Results.md`](./07_Research_Methodology_and_Results.md) | MDP formulation, exact reward equation, training/evaluation methodology, verified CSV/JSON results, honest reconciliation of `Original` vs. `Improved` PPO CSVs, trade-offs, and limitations. |
| **08** | [`08_Implementation_Status.md`](./08_Implementation_Status.md) | Granular 23-module implementation audit matrix categorizing **Completed**, **Partially Completed**, **Pending**, and **Needs Validation** items with file/cluster evidence. |
| **09** | [`09_Remaining_Work_Roadmap.md`](./09_Remaining_Work_Roadmap.md) | Practical engineering roadmap covering 13 pending tasks (observation mapping, queue telemetry, retraining for startup lag, RBAC/controller patching, cooldowns, Locust/k6 load tests, HPA comparison). |
| **10** | [`10_Project_Demo_and_Viva_Guide.md`](./10_Project_Demo_and_Viva_Guide.md) | Verified Windows PowerShell demo runbook (`8003:8000` port-forward, Vite `5173`, workload generation), 2-min/5-min presentation scripts, and 60 project-grounded viva Q&As. |

---

## Quick Repository Map

```text
D:\Adaptive-AutoScaling-DRL\
├── api/                        # FastAPI backend (main.py, simulation.py, comparison.py, training.py, live_metrics.py)
├── baselines/                  # ThresholdAutoScaler baseline (70% / 30% CPU rules)
├── controller/                 # Host-side Kubernetes metrics collector prototype (metrics_collector.py)
├── environment/                # Discrete queuing simulation engine (cloud_simulator.py)
├── rl_environment/             # Gymnasium AutoScalingEnv wrapper (autoscaling_env.py)
├── workload/                   # Containerized HTTP CPU workload app (/work, /metrics, /health on :8090)
├── k8s/                        # Kubernetes manifests (RBAC, Deployments, ClusterIP Services)
├── frontend/autoscale-dashboard/ # React 18 + Vite + Tailwind CSS + Recharts web dashboard
├── docs/project-documentation/ # This documentation suite
├── train.py                    # PPO training script (50,000 target timesteps -> 50,176 executed)
├── evaluate.py                 # 10-seed PPO evaluation runner
├── compare_autoscalers.py      # Multi-model comparison runner (Threshold vs PPO)
├── check_ppo_model.py          # Quick model load & single-observation inference sanity check
├── ppo_autoscaler*.zip         # Trained Stable-Baselines3 PPO checkpoints
├── training_history.json       # Logged 501-episode training rewards and lengths
└── *.csv                       # Empirical evaluation & comparison datasets
```
