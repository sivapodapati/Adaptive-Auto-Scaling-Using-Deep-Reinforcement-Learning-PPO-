# 01. Project Overview

**Project Title:** Adaptive Resource Provisioning in Cloud Computing Using PPO-Based Reinforcement Learning  
**Domain:** Cloud Computing, Elastic Resource Management, Deep Reinforcement Learning (DRL), Kubernetes  

---

## 1. Project Introduction

Modern cloud applications experience continuously shifting traffic—ranging from steady baseline usage to sudden bursts caused by flash sales, batch jobs, or viral user activity. **Elasticity** (the ability to automatically add or remove compute instances in response to demand) is one of the defining promises of cloud computing.

This project designs, trains, evaluates, and monitors an intelligent cloud auto-scaling framework powered by **Proximal Policy Optimization (PPO)**, a state-of-the-art Deep Reinforcement Learning algorithm. Rather than relying on fixed human-written `if CPU > 70%` rules, the system trains a neural decision agent inside a custom Markov Decision Process (MDP) cloud simulation environment (`AutoScalingEnv` + `CloudSimulator`), benchmarks its performance against a traditional threshold auto-scaler, and exposes an operational **FastAPI + React + Docker + Kubernetes** platform capable of running live PPO simulations and collecting real-time metrics from Kubernetes workload Pods in Minikube.

---

## 2. Problem Statement

Cloud infrastructure operators face a continuous two-sided optimization dilemma when provisioning compute servers or containers:

1. **Under-Provisioning (SLA Violations & Poor QoS):**  
   If fewer servers are running than incoming traffic requires, requests wait in a backlog queue, CPU saturates toward 100%, and application response times spike past Service Level Agreement (SLA) limits (modeled as `> 5.0` seconds in the simulator). This degrades user experience and triggers contractual SLA penalties.
2. **Over-Provisioning (Wasted Cost & Resource Inefficiency):**  
   Keeping maximum capacity running permanently eliminates latency spikes, but forces cloud tenants to pay for idle servers during low-traffic periods.
3. **Controller Thrashing (Oscillatory Scaling):**  
   Naive reactive controllers frequently add and remove instances back-to-back as CPU fluctuates around threshold boundaries, creating instability, wasted provisioning overhead, and unnecessary churn.

**Core Research Problem:**  
*How can an autonomous decision-making agent dynamically select horizontal scaling actions (`Scale Down`, `Maintain`, or `Scale Up`) over discrete time steps so as to eliminate SLA violations, keep response latency near the minimum service baseline, minimize infrastructure leasing cost, and suppress excessive scaling churn—and how can this architecture be bridged toward real Kubernetes cluster telemetry?*

---

## 3. Why Traditional Cloud Auto-Scaling is Insufficient

Most commercial cloud auto-scalers (such as basic AWS Auto Scaling policies, Azure Monitor autoscale rules, and default CPU-based Kubernetes Horizontal Pod Autoscaler configurations) rely on **reactive static thresholds**—for example, scaling up when CPU exceeds `70%` and scaling down when CPU drops below `30%` (implemented in this project's `baselines/threshold_autoscaler.py`).

Static threshold controllers suffer from four structural weaknesses:

| Limitation | Technical Explanation | Observed Impact in This Project |
| :--- | :--- | :--- |
| **Reactive Control Lag** | They only react *after* CPU utilization has already crossed an upper threshold. By then, excess requests have already entered the queue. | Threshold baseline averages **1.5 SLA violations per 10-episode benchmark** (`1.26 ± 1.39` over 100 seeds). |
| **Thrashing / Oscillation** | When a single scale-up drops CPU below `30%`, the controller immediately scales back down, pushing CPU back above `70%`. | Threshold baseline executes **49.4 to 51.46 scaling actions per 100 steps** (changing capacity on ~50% of steps). |
| **Single-Metric Blindness** | Standard thresholds inspect only CPU (or memory) and ignore request arrival rates, queue backlogs, and economic cost trade-offs. | Threshold cannot balance cost against latency beyond rigid upper/lower cutoffs. |
| **Manual Tuning Burden** | Static thresholds (`70%` / `30%`) must be hand-tuned for every workload profile and break down when traffic distributions shift. | Fails to adapt across sudden uniform workload jumps (`50` to `400` req/step). |

---

## 4. Why Reinforcement Learning Is Suitable for Adaptive Resource Provisioning

Adaptive resource provisioning is naturally formulated as a sequential decision-making problem under uncertainty, matching the **Markov Decision Process (MDP)** framework:

- **Sequential Consequences:** Scaling up or down at step $t$ does not just affect step $t$—it alters active capacity $k_{t+1}$, which carries forward into queue drain and response times at steps $t+1, t+2, \dots$.
- **Multi-Objective Optimization:** Instead of hard-coded `if/else` rules, Reinforcement Learning optimizes a cumulative discounted scalar **reward function** $R(s_t, a_t)$ that simultaneously encodes cost, response latency, SLA penalties, CPU overload boundaries, and action churn regularization.
- **Data-Driven Policy Learning:** Through 50,000+ simulated interactions (`train.py`), the agent discovers *when to scale early*, *when to absorb short fluctuations without scaling*, and *how to keep utilization in a safe operating corridor* without human rules.
- **No Exact Traffic Model Required:** Model-free RL learns directly from environment feedback without assuming analytical Poisson or Gaussian traffic models.

---

## 5. Why PPO (Proximal Policy Optimization) Was Selected

Several DRL families exist (e.g., DQN, A2C, REINFORCE, TRPO, PPO). **PPO** (`stable_baselines3.PPO`) was specifically chosen for the following engineering and mathematical reasons:

1. **Training Stability via Clipped Objective:**  
   Standard policy gradient methods (like REINFORCE) can take destructively large policy update steps when an unusual batch of rewards arrives, causing policy collapse. PPO prevents this by clipping the probability ratio $r_t(\theta) = \frac{\pi_\theta(a_t|s_t)}{\pi_{\text{old}}(a_t|s_t)}$ within $[1-\epsilon, 1+\epsilon]$ ($\epsilon = 0.2$).
2. **Actor-Critic Advantage over Value-Based DQN:**  
   DQN estimates Q-values and is prone to overestimation bias and oscillation in continuous state spaces. PPO uses an **Actor-Critic (`MlpPolicy`)** architecture with **Generalized Advantage Estimation (GAE, $\lambda=0.95$)**, yielding smoother convergence across continuous observations like CPU% and queue length.
3. **Simpler Implementation than TRPO:**  
   Trust Region Policy Optimization (TRPO) offers similar monotonic improvement guarantees but requires expensive second-order conjugate-gradient Hessian approximations. PPO achieves comparable stability using standard first-order Adam optimization (`lr = 0.0003`).
4. **Fast, Lightweight CPU Inference:**  
   With a `[64, 64]` Multi-Layer Perceptron (`ActorCriticPolicy`), trained PPO checkpoints (`~142 KB`) run deterministic action predictions on CPU in sub-millisecond time—ideal for containerized FastAPI microservices without requiring GPUs.

---

## 6. Main Objectives

1. **Design a Cloud Auto-Scaling Simulator & MDP Environment:** Build `CloudSimulator` and a Gymnasium-compliant `AutoScalingEnv` modeling servers, queues, CPU utilization, response latency, SLA violations, and operational cost.
2. **Train & Regularize a PPO Auto-Scaling Agent:** Train a PPO model with a multi-objective reward function explicitly designed to eliminate SLA violations and suppress scaling thrashing.
3. **Benchmark Against a Traditional Threshold Baseline:** Compare PPO against a static `70%/30%` CPU `ThresholdAutoScaler` using identical seeded workloads across multiple metrics.
4. **Build an Interactive Monitoring & Simulation Web Platform:** Develop a FastAPI backend and React + Vite + Tailwind CSS dashboard to run live simulations, inspect training curves, and review comparison results.
5. **Containerize & Deploy on Kubernetes with Live Telemetry:** Package the backend and a real CPU-bound sample workload application (`workload/app.py`) into Docker images, deploy them on Minikube Kubernetes with RBAC and Metrics Server, and stream real Pod/cluster metrics to the dashboard (`GET /api/metrics/live`).
6. **Prepare for Closed-Loop Kubernetes Auto-Scaling:** Establish the architectural bridge and roadmap needed to transition from simulation-only PPO decisions to live Kubernetes Deployment replica control.

---

## 7. Scope of the Project

### In Scope (Current Repository)
- Custom discrete-time cloud request queuing simulation (`1` to `10` virtual servers, `100` req/step per server).
- PPO policy training (`50,176` timesteps, `501` episodes) and reproducible multi-seed evaluation (`10`-seed repository scripts + `100`-seed verification logs).
- Full-stack REST API (`FastAPI`) and interactive web UI (`React + Vite`).
- Docker and Docker Compose multi-container packaging.
- Minikube Kubernetes deployment of `ppo-backend` (with RBAC `ServiceAccount`) and `sample-workload` (2 replicas), plus live Kubernetes + application telemetry aggregation via `/api/metrics/live` and the Overview dashboard's **Live Kubernetes Cluster** widget.

### Out of Scope / Pending Future Phase (Explicitly Disclosed)
- Autonomous PPO actuation of live Kubernetes Deployment replicas (currently PPO runs in `AutoScalingEnv` simulation only; `ppo-backend-role` is read-only).
- Production multi-node cloud clusters (AWS EKS / GKE / AKS)—current cluster is local single-node Minikube.
- Automated Kubernetes HPA vs. PPO head-to-head load testing on live Pods.

---

## 8. Research Contribution and Novelty

1. **Action-Churn Regularization in Reward Design:**  
   Many naive RL auto-scalers learn unstable policies that constantly toggle server counts. The environment (`rl_environment/autoscaling_env.py`) incorporates an explicit scaling penalty (`-0.02` when `action != 1`) alongside SLA (`-2.0`) and overload (`-0.5` for CPU `> 90%`) penalties. In verified 10-seed comparisons (`three_model_comparison_summary.csv`), this reduced total scaling actions from **49.4** (Threshold: 26.0 up + 23.4 down) down to **6.3** (Improved PPO: 4.4 up + 1.9 down)—an **87.2% reduction** in scaling churn (`86.4%` in the 100-seed benchmark).
2. **Fairness Transparency & Seed-Matched Evaluation:**  
   `compare_autoscalers.py` explicitly verifies step-by-step (`if int(obs[3]) != requests: raise ValueError(...)`) that both Threshold and PPO receive identical workload trajectories, while openly documenting that PPO's state vector includes incoming workload `obs[3]` (feedforward visibility) whereas Threshold observes lagged CPU.
3. **Hybrid Research-to-Kubernetes Telemetry Platform:**  
   Rather than leaving the DRL model purely in Jupyter notebooks or CLI scripts, the project delivers a containerized microservice architecture already authenticated with Kubernetes RBAC (`ServiceAccount` + `Role` + `RoleBinding`) and scraping live Pod metrics alongside simulation tools.

---

## 9. Real-World Applications

Once extended with closed-loop Kubernetes actuation (see [`09_Remaining_Work_Roadmap.md`](./09_Remaining_Work_Roadmap.md)), this architecture applies directly to:

- **E-Commerce & Flash-Sale Portals:** Preemptively scaling checkout and catalog microservices ahead of traffic surges without over-paying during off-peak hours.
- **SaaS Multi-Tenant APIs & Microservices:** Maintaining strict p95 response latency SLAs under unpredictable tenant workloads.
- **FinTech & Payment Gateways:** Avoiding scaling thrashing and cold-start instability while keeping CPU within safe thermal/overload thresholds.
- **AI/ML Inference Serving Clusters:** Managing stateless model-serving containers where request bursts quickly accumulate request queues.

---

## 10. Expected Outcomes

| Outcome Area | Simulation / Current Verified Result | Target Production / Final Phase Outcome |
| :--- | :--- | :--- |
| **SLA Compliance** | **0.0 SLA violations** across 10-seed (`three_model_comparison_summary.csv`) and 100-seed PPO evaluations vs. 1.5 / 1.26 for Threshold. | Maintain zero or near-zero HTTP latency SLA breaches under real Locust/k6 load tests on Kubernetes. |
| **Response Latency** | Reduced average simulated response time from **1.22 s** (Threshold) to **1.00 s** (`1.007 s` over 100 seeds). | Lower p95 HTTP response latency compared to static HPA during burst traffic. |
| **Scaling Stability** | Reduced scaling actions by **86.4%–87.2%** (`93.7%` Maintain actions in 10-seed benchmark). | Smooth Pod replica transitions without rapid scale-out/scale-in thrashing. |
| **Cost Trade-Off** | Slight **+3.3% to +4.8%** cost increase (`46.38` vs `44.91` in 10-seed; `46.91` vs `44.76` in 100-seed) to buy complete SLA elimination. | Predictable pod-hour cost efficiency relative to over-provisioned static pools and reactive HPA. |
| **Operational Observability** | Unified React dashboard combining live Minikube Pod telemetry (`/api/metrics/live`), interactive simulations, training plots, and policy comparison. | Complete live Kubernetes dashboard with real PPO scaling decision logs and HPA comparison panels. |
