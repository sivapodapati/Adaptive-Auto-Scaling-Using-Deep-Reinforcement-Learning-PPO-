# 07. Research Methodology and Results

This section documents the exact experimental methodology, mathematical formulation, training hyperparameters, and verified benchmark results found in the repository—clearly separating simulation experiments from the live Kubernetes deployment.

---

## 1. Simulation & Reinforcement Learning Design

### A. Cloud Simulation Model (`environment/cloud_simulator.py`)
`CloudSimulator` is an abstract discrete-time queuing simulator (explicitly noted in its docstring: *"This simulator does not use real AWS or Azure resources"*):
- **Server Bounds:** $k_t \in [k_{\min}=1, \, k_{\max}=10]$, initialized at $k_0 = 2$.
- **Per-Server Capacity:** $c_{\text{server}} = 100$ requests/step $\implies$ total cluster capacity $C_t = k_{t+1} \times 100$.
- **Discrete Queuing Equations (executed per step):**
  $$q_{\text{total}} = q_t + \max(0, w_t)$$
  $$p_t = \min(q_{\text{total}}, C_t), \qquad q_{t+1} = q_{\text{total}} - p_t$$
  $$u_t = \begin{cases} \frac{p_t}{C_t} \times 100 & \text{if } C_t > 0 \\ 0 & \text{otherwise} \end{cases}$$
  $$T_{\text{resp}, t} = 1.0 + \left(\frac{q_{t+1}}{\max(C_t, 1)}\right) \times 10.0 \quad (\text{seconds})$$
  $$\text{Cost}_t = k_{t+1} \times \$0.10$$
- **SLA Threshold:** Violation occurs when $T_{\text{resp}, t} > 5.0$ seconds.

### B. MDP Formulation (`rl_environment/autoscaling_env.py`)
- **State / Observation Space (`spaces.Box`, `float32`, shape `(4,)`):**
  $$s_t = \begin{bmatrix} u_{t-1} \\ q_{t-1} \\ k_t \\ w_t \end{bmatrix} \in \begin{bmatrix} [0, 100] \\ [0, 10000] \\ [1, 10] \\ [0, 1000] \end{bmatrix}$$
  *(Observations are clipped to these physical bounds in `_get_observation()`, not normalized to `[0, 1]`.)*
- **Action Space (`spaces.Discrete(3)`):**
  - `0`: Scale Down (`simulator.scale(-1)`)
  - `1`: Maintain (no change)
  - `2`: Scale Up (`simulator.scale(+1)`)
- **Reward Function (`autoscaling_env.py` lines 169–203):**
  $$R(s_t, a_t) = -\left( 0.6 \cdot \frac{k_{t+1}}{10} + 0.3 \cdot \min\left(\frac{T_{\text{resp},t}}{5.0}, 2.0\right) \right) - 2.0\,\mathbb{I}(T_{\text{resp},t} > 5.0) - 0.5\,\mathbb{I}(u_t > 90) - 0.02\,\mathbb{I}(a_t \neq 1)$$

### C. Workload & Baseline Assumptions
- **Workload Generation:** Uniform random integers $w_t \sim \mathcal{U}\{50, 400\}$ generated independently at each step for `max_steps = 100` steps per episode.
- **Baseline (`baselines/threshold_autoscaler.py`):** Reactive CPU threshold rule:
  - Scale Up (`+1`) if `cpu_utilization > 70%`
  - Scale Down (`-1`) if `cpu_utilization < 30%`
  - Maintain (`0`) otherwise.

---

## 2. PPO Training Configuration & Convergence (`train.py` & `training_history.json`)

| Parameter | Verified Value | Source |
| :--- | :--- | :--- |
| **Algorithm & Policy** | `PPO("MlpPolicy")` (`ActorCriticPolicy`) | `train.py` & `.zip` inspection |
| **Learning Rate** | `0.0003` | `train.py` & `.zip` |
| **Rollout Buffer (`n_steps`)** | `256` | `train.py` & `.zip` |
| **Minibatch Size (`batch_size`)** | `64` | `train.py` & `.zip` |
| **Epochs (`n_epochs`)** | `10` (SB3 default) | Verified in `.zip` |
| **Discount Factor ($\gamma$)** | `0.99` | `train.py` & `.zip` |
| **GAE Smoothing ($\lambda$)** | `0.95` (SB3 default) | Verified in `.zip` |
| **Clip Range ($\epsilon$)** | `0.2` (SB3 default) | Verified in `.zip` |
| **Training Seed** | `42` | `train.py` |
| **Target / Actual Timesteps** | `50,000` requested $\rightarrow$ **`50,176` executed** (196 rollouts $\times$ 256) | `training_history.json` & `.zip` |
| **Completed Training Episodes** | **`501` episodes** (100 steps each) | `training_history.json` |
| **Episode 1 -> Episode 501 Reward** | `-149.7218` $\rightarrow$ `-34.58` | `training_history.json` |

---

## 3. Verified Experimental Results & Honest CSV Reconciliation

Inspection of the actual CSV files in `D:\Adaptive-AutoScaling-DRL` reveals **three distinct evaluation datasets** across project history. Understanding all three is essential for presenting honestly:

### Dataset A: `autoscaler_comparison_summary.csv` (Older 10-Seed Run — Currently Served by `/api/comparison/summary`)
*File timestamp: `2026-11-02 10:11`. Reflects the earlier PPO checkpoint before `ppo_autoscaler.zip` was retrained on `2026-11-03`.*

| Method | Total Cost | Avg Response Time (s) | Avg CPU (%) | SLA Violations | Scale Up | Scale Down | Maintain |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Threshold** | `44.91` | `1.22` | `51.7%` | `1.5` | `26.0` | `23.4` | `50.6` |
| **PPO (Earlier Run)** | `82.96` | `1.04` | `28.91%` | `0.5` | `8.7` | `0.0` | `91.3` |

*(Note: `ppo_evaluation_results.csv` also matches that earlier model, where PPO never scaled down (`Scale Down = 0`) and over-provisioned servers to an average cost of `~83.55`.)*

### Dataset B: `three_model_comparison_summary.csv` (Current Checkpoints, 10 Seeds `100–109`)
*File timestamp: `2026-11-23 13:16`. Verified directly from `compare_autoscalers.py` running on the current `ppo_autoscaler.zip` and `ppo_autoscaler_improved.zip`.*

| Method | Total Cost | Avg Response Time (s) | Avg CPU (%) | SLA Violations | Scale Up | Scale Down | Maintain |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Threshold** | `44.91` | `1.22` | `51.7%` | `1.5` | `26.0` | `23.4` | `50.6` |
| **Original PPO (`ppo_autoscaler.zip`)** | **`46.38`** | **`1.00`** | `47.84%` | **`0.0`** | `4.4` | `1.9` | `93.7` |
| **Improved PPO (`ppo_autoscaler_improved.zip`)** | **`46.38`** | **`1.00`** | `47.84%` | **`0.0`** | `4.4` | `1.9` | `93.7` |

> [!IMPORTANT]
> **Why `Original PPO` and `Improved PPO` Have Identical Numbers in `three_model_comparison_summary.csv`:**
> On `2026-11-03 10:05`, `train.py` (which carries the banner `"IMPROVED PPO AUTO-SCALER TRAINING"`) saved its newly trained checkpoint directly to `ppo_autoscaler.zip`, overwriting the old un-regularized model. Although `ppo_autoscaler.zip` and `ppo_autoscaler_improved.zip` have distinct ZIP SHA-256 hashes (different saved metadata/timestamps), both were trained on the same improved environment and yield identical deterministic trajectories on seeds `100–109`. Therefore, `Original PPO` and `Improved PPO` in `three_model_comparison_summary.csv` should be presented honestly as equivalent improved checkpoints, **not** as two fundamentally different algorithms.

### Dataset C: 100-Seed Paired Verification (`Research_Paper_Output/evaluation_100seeds_summary.csv`)
*Evaluated across 100 matched seeds (`100–199`) with paired comparisons:*

| Metric | Threshold (Mean ± SD) | PPO (Mean ± SD) | Difference ($\Delta$) |
| :--- | :---: | :---: | :---: |
| **Total Reward** | `-43.08 ± 3.96` | **`-34.99 ± 0.86`** | `+8.09` (+18.8%) |
| **Total Cost ($)** | **`44.76 ± 2.24`** | `46.91 ± 1.37` | `+2.15` (+4.8%) |
| **Avg Response Time (s)** | `1.180 ± 0.137` | **`1.007 ± 0.012`** | `-0.173 s` (-14.7%) |
| **Avg CPU Utilization (%)** | `52.43 ± 1.32%` | `47.91 ± 2.02%` | `-4.52%` |
| **SLA Violations / Episode** | `1.26 ± 1.39` | **`0.00 ± 0.00`** | `-1.26` (-100% elimination) |
| **Total Scaling Actions (Churn)** | `51.46 ± 5.35` | **`7.02 ± 2.24`** | `-44.44` (-86.4% reduction) |

### Dataset D: Live FastAPI Single-Episode Run (`POST /api/simulation/run`, `steps=100`, `seed=42`)
- Verified inside the running Minikube `ppo-backend` Pod:
  - `total_steps`: `100`
  - `total_reward`: `-35.582`
  - `total_cost`: `$47.40`
  - `sla_violations`: `0`
  - `average_cpu`: `49.82%`
  - `average_response_time`: `1.007 s`

---

## 4. Honest Trade-Off & Limitation Analysis

1. **Cost vs. QoS Trade-Off (PPO is NOT cheaper than Threshold):**  
   PPO costs **3.3% more** in the 10-seed run (`46.38` vs. `44.91`) and **4.8% more** in the 100-seed run (`$46.91` vs. `$44.76`). Why? Threshold under-provisions during bursts—saving money briefly while dropping requests into the queue and triggering `1.26–1.5` SLA violations per episode. PPO intentionally invests slightly more server capacity to hold CPU around `~47.8%` and completely eliminate SLA violations (`0.0`).
2. **Feedforward Workload Visibility Advantage (`obs[3]`):**  
   In `compare_autoscalers.py`, `AutoScalingEnv` passes `current_workload` (`obs[3]`) directly to PPO *before* processing requests at step $t$, whereas `ThresholdAutoScaler` only sees `previous_cpu` from step $t-1$. Thus, PPO enjoys a one-step feedforward signal that a pure CPU threshold lacks.
3. **Simulation vs. Real Kubernetes Cluster:**  
   All numeric performance metrics in the CSVs above come from `CloudSimulator`, **not** from real Kubernetes Pod load tests. Real Kubernetes clusters introduce Pod scheduling/startup delays (`15–90s`), non-linear CPU contention, and lack direct queue-length metrics without an Ingress buffer.
