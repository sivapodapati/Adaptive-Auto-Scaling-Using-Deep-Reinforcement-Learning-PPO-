# 09. Remaining Work & Engineering Development Roadmap

This roadmap details the remaining engineering stages required to transition `D:\Adaptive-AutoScaling-DRL` from a **simulation-verified PPO + live Kubernetes telemetry prototype** into a **closed-loop PPO-driven Kubernetes auto-scaling system**.

> [!CAUTION]
> **Do Not Deploy `ppo_autoscaler.zip` Directly to Patch Live Kubernetes Replicas Unmodified!**
> Auditing `rl_environment/autoscaling_env.py` proves three structural mismatches between the simulator-trained policy and live Kubernetes Pods:
> 1. **Instant Scaling Assumption:** `CloudSimulator` applies scaling in `0` seconds; real Kubernetes Pods take `5–30+` seconds to schedule, start, and pass `/health` readiness probes.
> 2. **Queue Length Missing:** `obs[1]` expects `queue_length` (`0..10000`), which `sample-workload` does not measure (`active_work_requests` is concurrent threads, not queued backlog).
> 3. **Throughput Units Mismatch:** `obs[3]` was trained on `50–400` requests/step (`server_capacity=100`), whereas `workload/app.py` executes PBKDF2 hashing taking `~0.1–0.5s` per request (`request_rate_per_second` in single digits/tens).
> Therefore, **observation mapping calibration and/or policy retraining is mandatory** before live deployment.

---

## Future Closed-Loop PPO-to-Kubernetes Workflow

```mermaid
flowchart TD
    Start(["Controller Loop Tick (Every 15s)"]) --> Fetch["Query live_metrics / K8s API\nCPU%, Active/RPS, Ready vs Desired Replicas"]
    Fetch --> CheckReady{"Are desired_replicas == ready_replicas?"}
    CheckReady -->|"No (Pods still booting)"| HoldBoot["Safety Hold: Skip scaling\nWait for Pod readiness"]
    CheckReady -->|"Yes"| CheckCool{"Cooldown window elapsed\n(e.g., >= 45s since last scale)?"}
    CheckCool -->|"No"| HoldCool["Cooldown Hold: Action = Maintain"]
    CheckCool -->|"Yes"| MapState["State Adapter:\nConvert K8s metrics -> Calibrated 4D Obs s_t"]
    MapState --> Predict["Calibrated PPO Policy:\nmodel.predict(s_t, deterministic=True)"]
    Predict --> Clamp["Clamp Target Replicas\n[min=1, max=10]"]
    Clamp -->|"target != desired"| Patch["AppsV1Api.patch_namespaced_deployment_scale\n(RBAC: deployments/scale patch)"]
    Clamp -->|"target == desired"| Log["Record Maintain Event -> History Store"]
    Patch --> Log
    HoldBoot --> Log
    HoldCool --> Log
    Log --> Wait(["Sleep 15s -> Next Tick"])

    style Start stroke-dasharray: 5 5
    style Fetch stroke-dasharray: 5 5
    style MapState stroke-dasharray: 5 5
    style Predict stroke-dasharray: 5 5
    style Patch stroke-dasharray: 5 5
```

---

## Detailed Pending Tasks & Technical Challenges

| # | Pending Task / Challenge | Why It Is Required | Priority | Estimated Effort | Expected Output | Dependencies |
| :---: | :--- | :--- | :---: | :---: | :--- | :--- |
| **1** | **PPO Observation Mapping from Real K8s Metrics** | `AutoScalingEnv` expects `[CPU%, queue_len, replicas, workload]`. Kubernetes exposes `cpu.utilization_percent` (`total_millicores / requested_millicores * 100`) and `desired_replicas` / `ready_replicas`. | **High** | 4–6 hours | `controller/state_adapter.py` converting `/api/metrics/live` JSON into scaled `np.float32` `(4,)` observations. | `api/live_metrics.py` |
| **2** | **Queue Length Estimation / Telemetry Enhancement** | `workload/app.py` (`ThreadingHTTPServer`) spawns threads per request, so `active_work_requests` tracks concurrent execution, not waiting queue length. Without queue backlog, PPO cannot detect saturation lag cleanly. | **High** | 6–8 hours | Either implement a bounded worker pool + explicit request queue in `workload/app.py`, or deploy Nginx Ingress / HAProxy queue-depth metrics, or compute a latency-derived backlog proxy. | Task 1 |
| **3** | **Incoming Workload (`obs[3]`) Mapping** | Trained model expects `50–400` workload units/step (`100` capacity/server). Real `sample-workload` handles PBKDF2 requests (`req/sec`). Raw `req/sec` (`e.g., 5.0`) would look like near-zero load to the simulator-trained model (`Scale Down` bias). | **High** | 3–4 hours | Explicit throughput scaling factor calibrated to `sample-workload` capacity (e.g., `1 Pod capacity = C_pod req/s` mapped to `100` simulator units), OR retrained model on real RPS range. | Tasks 1, 2 |
| **4** | **Model Compatibility & Retraining with Startup Lag** | Simulator scales instantaneously (`0s`). Real Pods require `5–20s` startup/readiness delay. Retraining PPO in a modified `CloudSimulator` with `boot_delay=1..2` steps and real latency curves prevents premature double-scaling or SLA misses. | **High** | 6–10 hours | Calibrated/retrained model checkpoint (`ppo_autoscaler_k8s.zip`) validated in delayed simulation first. | Tasks 2, 3 |
| **5** | **PPO Kubernetes Controller Implementation** | `controller/metrics_collector.py` only prints metrics to stdout. An autonomous control service is needed to run the `collect -> predict -> guard -> actuate` loop continuously. | **High** | 6–8 hours | `controller/ppo_controller.py` with `--dry-run` and `--live` modes, deployed as a Pod or sidecar inside Minikube. | Tasks 1, 4 |
| **6** | **RBAC Update & Deployment Replica Patching** | `k8s/ppo-backend-rbac.yaml` currently grants `get`/`list` only. Controller must be permitted to scale `sample-workload`. | **High** | 2–3 hours | Updated `ppo-backend-rbac.yaml` adding `apps` resource `deployments/scale` (`get`, `patch`, `update`) + Python `patch_namespaced_deployment_scale` implementation. | Task 5 |
| **7** | **Scaling Cooldown & Stabilization Guardrails** | Prevents issuing another scale-up while newly created Pods are still in `Pending`/`ContainerCreating`, and prevents rapid scale-down immediately after traffic drops. | **High** | 3–4 hours | Configurable `SCALE_UP_COOLDOWN_SEC` (e.g., `30s`), `SCALE_DOWN_COOLDOWN_SEC` (e.g., `60s`), and readiness gate (`if ready_replicas != desired_replicas: hold`). | Task 5 |
| **8** | **Minimum & Maximum Replica Safety Limits** | Hard cluster bounds protect Minikube from resource exhaustion or zero-replica downtime regardless of neural network outputs. | **High** | 1–2 hours | Enforced `MIN_REPLICAS=1`, `MAX_REPLICAS=8` (sized safely for local Minikube CPU/RAM headroom) inside controller before API patch. | Task 5 |
| **9** | **Preventing Conflicting Scaling Controllers** | Running Kubernetes HPA simultaneously with the PPO controller causes race conditions where both overwrite `spec.replicas`. | **Medium** | 1–2 hours | Operational mutual-exclusion check in controller (`list_namespaced_horizontal_pod_autoscaler`) + clean teardown scripts between HPA and PPO benchmark runs. | Task 6 |
| **10** | **Dashboard Scaling Action History & Live Overview Wiring** | Currently `AutoScalingMonitor.jsx`, `ActivityLogs.jsx`, and lower `Overview.jsx` panels display `mockData.js`. Reviewers expect real controller scaling history. | **Medium** | 6–8 hours | Persist real controller decisions to SQLite/JSON; add `GET /api/scaling/activity`, `GET /api/activities`, and set `VITE_USE_MOCK=false` (mapping remaining panels cleanly). | Task 5 |
| **11** | **Automated Multi-Pattern Load Testing** | Manual `curl` calls cannot verify dynamic scaling over time. Reproducible traffic curves are required for academic validity. | **Medium** | 4–6 hours | Locust or k6 load scripts implementing steady baseline, step surge, sinusoidal wave, and spiky burst workloads targeting `sample-workload:8090/work`. | Stage 2 (`sample-workload`) |
| **12** | **Actual PPO vs. Threshold vs. Kubernetes HPA Evaluation** | Required to validate whether PPO outperforms Kubernetes native HPA on real Pods across p50/p95 latency, CPU%, pod-hours (cost proxy), and scaling churn. | **High** | 8–12 hours | Deploy `k8s/hpa-baseline.yaml`, execute identical Locust/k6 profiles for Fixed (`2`), Threshold, HPA, and PPO; log comparative CSVs. | Tasks 7, 9, 11 |
| **13** | **Final End-to-End Reliability & Reconciliation Validation** | Sync YAML image tags (`:1.0` vs `:1.1`), refresh `autoscaler_comparison_summary.csv`, and run full soak tests without Pod restarts or OOMKills. | **Medium** | 4–6 hours | Clean reproducible `kubectl apply -f k8s/`, refreshed benchmark CSVs, and complete cluster test report. | Tasks 10, 12 |

**Estimated Total Remaining Effort:** ~50–75 engineering hours across all 13 tasks (realistic multi-week sprint before final submission, with Stages 1–8 delivering a functional closed-loop K8s scaler in ~25–35 hours).
