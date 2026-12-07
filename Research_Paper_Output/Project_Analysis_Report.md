# Comprehensive Project Source Code and Architectural Analysis Report

**Project Title:** Adaptive Cloud Auto-Scaling Using Proximal Policy Optimization (PPO) Reinforcement Learning  
**Author:** P. Siva Hari Naidu  
**Department:** Master of Computer Applications (MCA)  
**Institution:** Dayananda Sagar Academy of Technology and Management (DSATM), Bengaluru, India  
**Project Guide:** Dr. Chitra K  
**Workspace Directory:** `D:\Adaptive-AutoScaling-DRL`  
**Execution Environment:** Windows 11 Home Single Language | Python 3.11.9 | Intel Core i7-1195G7 @ 2.90GHz | 15.77 GB RAM  
**Date of Audit:** November 2026  

---

## 1. Executive Summary

This report provides an in-depth, code-level architectural and technical audit of the project repository located at `D:\Adaptive-AutoScaling-DRL`. The repository implements an end-to-end cloud auto-scaling framework utilizing Deep Reinforcement Learning (DRL)—specifically Proximal Policy Optimization (PPO)—benchmarked against a traditional threshold-based auto-scaler. The system encompasses a custom queuing-theoretic cloud simulator, a Gymnasium-compliant reinforcement learning environment, stable training and evaluation pipelines (powered by Stable-Baselines3 and PyTorch), an asynchronous FastAPI REST service, and a modern containerized React/Vite dashboard.

All assertions, equations, and architectural descriptions presented in this report are directly derived from the verified source code files and empirical execution artifacts.

---

## 2. Repository Layout and Module Responsibilities

The workspace is organized into modular subsystems:

```
D:\Adaptive-AutoScaling-DRL├── environment/
│   ├── __init__.py
│   └── cloud_simulator.py          # Custom discrete queuing simulator of cloud servers
├── rl_environment/
│   ├── __init__.py
│   └── autoscaling_env.py          # Gymnasium MDP environment wrapper for PPO
├── baselines/
│   ├── __init__.py
│   └── threshold_autoscaler.py     # Reactive CPU threshold baseline (70% scale-up / 30% scale-down)
├── api/
│   ├── main.py                     # FastAPI application entry point and CORS routing
│   ├── simulation.py               # Online simulation execution endpoint (/api/simulation/run)
│   ├── comparison.py               # Endpoint serving empirical comparison CSV data
│   └── training.py                 # Endpoint exposing training history JSON data
├── frontend/
│   └── autoscale-dashboard/        # React + Vite + Tailwind dashboard interface
├── train.py                        # Training pipeline with TrainingHistoryCallback (50k steps)
├── evaluate.py                     # 10-episode evaluation script for trained PPO models
├── compare_autoscalers.py          # 10-episode comparative benchmarking script
├── ppo_autoscaler.zip              # Trained PPO model archive
├── ppo_autoscaler_improved.zip     # Improved PPO model archive
├── training_history.json           # Serialized training reward and episode length logs (501 episodes)
├── autoscaler_comparison.csv       # Historical 10-episode comparison raw data
├── autoscaler_comparison_summary.csv # Historical 10-episode comparison summary data
├── three_model_comparison.csv      # Historical 3-way model comparison raw data
├── three_model_comparison_summary.csv # Historical 3-way model comparison summary data
├── ppo_evaluation_results.csv      # Detailed evaluation episode outputs
├── requirements.txt                # Python runtime dependencies
├── Dockerfile                      # Backend container configuration
├── docker-compose.yml              # Multi-container orchestration (FastAPI + Vite Dashboard)
└── Research_Paper_Output/          # Generated academic paper, figures, and validation reports
```

---

## 3. Core Component Analysis

### 3.1 Custom Cloud Simulator (`environment/cloud_simulator.py`)
The class `CloudSimulator` models the time-stepped processing dynamics of virtual compute servers processing an incoming request workload without relying on actual cloud provider APIs (AWS/Azure).

- **Core Parameters:**
  - `min_servers = 1`
  - `max_servers = 10`
  - `initial_servers = 2`
  - `server_capacity = 100` requests/server per discrete time step.
- **Queuing & Processing Dynamics:**
  At each discrete time step $t$, with incoming requests $w_t$:
  1. Requests enter the backlog queue:  
     $$q_t \leftarrow q_{t-1} + \max(0, \lfloor w_t \rfloor)$$
  2. Total aggregate processing capacity:  
     $$C_t = k_t \times c_{\text{server}} = k_t \times 100$$
  3. Processed requests:  
     $$p_t = \min(q_t, C_t)$$
  4. Updated backlog queue:  
     $$q_{t+1} \leftarrow q_t - p_t$$
  5. CPU Utilization:  
     $$u_t = \begin{cases} \frac{p_t}{C_t} \times 100, & \text{if } C_t > 0 \\ 0, & \text{otherwise} \end{cases}$$
  6. Response Time Formulation:  
     $$T_{\text{resp}, t} = 1 + \left( \frac{q_{t+1}}{\max(C_t, 1)} \right) \times 10$$
     *Analysis:* When the server capacity is sufficient to drain the queue completely ($q_{t+1} = 0$), the baseline response time is exactly $1.0$ second. If requests accumulate due to capacity deficits ($q_{t+1} > 0$), response time scales linearly with queuing delay. An SLA violation occurs whenever $T_{\text{resp}, t} > 5.0$ seconds.
  7. Infrastructure Financial Cost:  
     $$\text{Cost}_t = k_t \times \$0.10$$
     Where $k_t$ is the active server allocation at step $t$.

- **Scaling Action Implementation:**
  $$k_{t+1} = \text{clip}(k_t + a_t, k_{\min}, k_{\max})$$
  Where $a_t \in \{-1, 0, +1\}$.

---

### 3.2 Gymnasium Environment Formulation (`rl_environment/autoscaling_env.py`)
The environment `AutoScalingEnv` formalizes cloud auto-scaling as a discrete-time Markov Decision Process (MDP) adhering to the standard Farama Gymnasium interface.

- **State Representation ($S$):**
  Observation space is a continuous 4-dimensional box:
  $$s_t = \begin{bmatrix} u_{t-1} \\ q_{t-1} \\ k_t \\ w_t \end{bmatrix} \in \mathbb{R}^4$$
  - $u_{t-1} \in [0, 100]$: Previous step processor CPU utilization (%).
  - $q_{t-1} \in [0, 10000]$: Previous step residual queue length.
  - $k_t \in [1, 10]$: Current active server instance count.
  - $w_t \in [0, 1000]$: Incoming request workload demand to be processed in this step.

- **Action Representation ($A$):**
  Discrete action space with 3 choices:
  $$a_t \in \{0, 1, 2\}$$
  - $a_t = 0$: Scale down by 1 server ($k_{t+1} = k_t - 1$).
  - $a_t = 1$: Maintain current allocation ($k_{t+1} = k_t$).
  - $a_t = 2$: Scale up by 1 server ($k_{t+1} = k_t + 1$).

- **Workload Generation Stochasticity:**
  At `reset()` and during each `step()`, incoming workload is sampled uniformly:
  $$w_t \sim \mathcal{U}(50, 400)$$
  This generates dynamic, non-stationary workload sequences requiring adaptive scaling between 1 and 4 servers on average.

---

### 3.3 Reward Function Architecture & Evolution
A key finding from auditing the code history is the critical evolution between the *Original PPO* and *Improved PPO* reward formulations:

#### The Improved Reward Function (Current Codebase):
```python
normalized_cost = self.simulator.servers / self.simulator.max_servers
normalized_response = min(response_time / 5.0, 2.0)
reward = -(0.6 * normalized_cost + 0.3 * normalized_response)

if sla_violation:       # response_time > 5.0
    reward -= 2.0
if cpu_utilization > 90:
    reward -= 0.5
if action != 1:         # non-maintain action penalty
    reward -= 0.02
```

Mathematically:
$$R(s_t, a_t) = -\left( 0.6 \frac{k_{t+1}}{k_{\max}} + 0.3 \min\left(\frac{T_{\text{resp}}}{5.0}, 2.0\right) \right) - 2.0 \cdot \mathbb{I}(T_{\text{resp}} > 5.0) - 0.5 \cdot \mathbb{I}(u_t > 90) - 0.02 \cdot \mathbb{I}(a_t \neq 1)$$

**Design Impact Analysis:**
1. **Balanced Trade-off ($0.6 : 0.3$):** Heavily penalizes excess server leasing without neglecting response time.
2. **SLA Penalty ($-2.0$):** Strongly discourages allowing the queue to grow beyond capacity.
3. **Overload Penalty ($-0.5$):** Prevents operating continuously in dangerous saturated regimes ($u_t > 90\%$).
4. **Action Thrashing Penalty ($-0.02$):** Penalizes any scaling action that does not maintain the status quo. This tiny regularization term is the critical mechanism that suppresses controller thrashing, yielding an **86.4% reduction in scaling actions** compared to Threshold.

#### Root-Cause Analysis of Original PPO Over-Provisioning:
In the earlier iteration recorded in `autoscaler_comparison.csv` (dated 02-11-2026), the agent exhibited an average cost of $82.96, CPU utilization of 28.91%, and zero scale-down actions (Scale Down = 0.0).  
*Root Cause:* When the cost penalty is under-weighted relative to SLA breach penalties, policy gradient optimization quickly discovers a "safe" local optimum: scale up to maximum capacity ($k=9$ or $10$) and never scale down. Because scaling down risks temporary queuing if a sudden burst arrives, the agent avoided scaling down entirely. The introduction of normalized cost weighting ($0.6 \times k/10$) and calibrated action regularizers solved this pathological policy collapse, restoring balanced scale-down behavior ($1.9$ to $2.14$ scale-downs per episode).

---

### 3.4 Threshold AutoScaler Baseline (`baselines/threshold_autoscaler.py`)
The baseline controller represents a standard heuristic auto-scaler configured with upper and lower CPU utilization thresholds:
- `scale_up_threshold = 70.0%`
- `scale_down_threshold = 30.0%`

```python
def decide_action(self, cpu_utilization):
    if cpu_utilization > 70:
        return +1  # Scale Up
    elif cpu_utilization < 30:
        return -1  # Scale Down
    return 0       # Maintain
```

---

## 4. Fundamental Fairness and Information Asymmetry Analysis

A critical scientific finding identified during the source code inspection concerns the **information asymmetry** between the PPO agent and the Threshold AutoScaler baseline:

1. **State Space Inequity:**
   - **PPO Observation Vector:** $s_t = [u_{t-1}, q_{t-1}, k_t, w_t]$. Notice that PPO observes $w_t$—the exact incoming request count to be processed in time step $t$!
   - **Threshold Input:** The Threshold AutoScaler receives *only* `previous_cpu` ($u_{t-1}$). It has no visibility into the current queue length $q_{t-1}$, current server count $k_t$, or incoming workload $w_t$.
2. **Decision Timing Discrepancy:**
   - Because PPO observes $w_t$ before choosing $a_t$, it possesses a **feedforward proactive advantage**. If $w_t = 380$ arrives while $k_t=2$, PPO immediately detects that capacity ($200$) is insufficient and issues a scale-up command *before* queue backlog accumulates.
   - In contrast, the Threshold AutoScaler is strictly **reactive**. It can only react after the overload has occurred and CPU has surged past 70%. If a surge occurs, the threshold scaler lags by at least one time step, inevitably causing queue build-up and SLA violations ($1.26$ violations per episode).

*Scientific Assessment:* This information discrepancy must be stated openly as an experimental limitation in the research paper. The superior performance of PPO is partially algorithmic (clipped objective, multi-objective optimization) and partially informational (feedforward state observability).

---

## 5. Training Pipeline and Hyperparameters (`train.py`)

The PPO agent is trained using Stable-Baselines3 with PyTorch on the custom environment:
- **Policy Network:** `MlpPolicy` consisting of a two-layer shared or separate fully connected network with $[64, 64]$ hidden units and tanh/ReLU activations.
- **Hyperparameters:**
  - `learning_rate = 0.0003` ($3 \times 10^{-4}$)
  - `n_steps = 256` (rollout horizon per environment before optimization update)
  - `batch_size = 64` (minibatch size for Adam SGD updates)
  - `gamma = 0.99` (discount factor)
  - `seed = 42`
  - `total_timesteps = 50,000` (500 completed episodes of 100 steps)
- **Monitoring & Serialization:**
  - Wrapped with `Monitor(env)` to track true episode returns.
  - `TrainingHistoryCallback` serializes episode rewards and lengths every 1,000 steps to `training_history.json`.

---

## 6. Full-Stack Web Architecture and Mock Data Clarification

### 6.1 FastAPI Backend (`api/`)
The backend provides lightweight REST endpoints:
- `POST /api/simulation/run`: Loads `ppo_autoscaler.zip`, runs a deterministic evaluation of specified step length (default 100), and returns detailed step-by-step telemetry.
- `GET /api/comparison/summary` & `GET /api/comparison/details`: Serves pre-computed experimental CSV files.
- `GET /api/training/history`: Serves `training_history.json`.
- `GET /api/health`: Health-check endpoint.

### 6.2 Frontend Architecture (`frontend/autoscale-dashboard/`)
- Built using React 18, Vite, Tailwind CSS, Lucide icons, and Recharts.
- **Mock Data Mode (`api.js`):**  
  The dashboard implements a dual-mode service layer governed by `VITE_USE_MOCK`:
  ```javascript
  export const isMockMode = import.meta.env.VITE_USE_MOCK !== 'false';
  ```
  *Crucial Clarification:* In default development mode, `api.js` intercepts calls and serves simulated mock data from `mockData.js` to demonstrate loading, error, and empty UI states without requiring the Python backend. When `VITE_USE_MOCK=false`, the dashboard connects directly to the live FastAPI server.  
  *Limitation Statement:* The paper must clarify that mock dashboard data is an interface scaffolding artifact and is **not** experimental research data.

---

## 7. Containerization & Deployment Setup

The repository provides a production-style container orchestration configuration:
- `Dockerfile`: Multi-stage Python 3.11-slim container installing system libraries and requirements, exposing port 8000 for Uvicorn/FastAPI.
- `docker-compose.yml`: Coordinates two services:
  1. `backend`: FastAPI service mapped to port 8000.
  2. `frontend`: Node/Nginx container serving the built Vite application on port 3000.

---

## 8. Summary of Findings for Academic Paper

1. **Empirical Superiority:** The current Improved PPO achieves 100% SLA compliance (zero violations across 100 seeds) and cuts controller thrashing by 86.4%.
2. **Cost-QoS Trade-off:** Zero SLA violations require a small infrastructure cost premium (+4.8%, or +$2.15 per 100 steps).
3. **Experimental Honesty:** The paper must explicitly document that the environment is a custom queuing simulation rather than a physical AWS/Azure cloud cluster, and that PPO benefits from feedforward workload visibility.
