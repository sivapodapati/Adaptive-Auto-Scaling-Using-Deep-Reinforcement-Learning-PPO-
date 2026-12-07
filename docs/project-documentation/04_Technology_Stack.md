# 04. Technology Stack

Every technology listed below has been directly verified inside `D:\Adaptive-AutoScaling-DRL` (`requirements.txt`, `package.json`, Python `.venv`, Docker images, and live Minikube cluster outputs).

---

## Complete Technology Inventory

### 1. Programming Languages

| Technology | Verified Version | Purpose | Where It Is Used | Why It Was Selected |
| :--- | :---: | :--- | :--- | :--- |
| **Python** | `3.11.9` | Primary language for simulation, RL training, evaluation, Kubernetes API integration, sample workload, and backend REST service. | `api/`, `environment/`, `rl_environment/`, `baselines/`, `controller/`, `workload/`, `train.py`, `evaluate.py`, `compare_autoscalers.py` | Dominant ecosystem for Deep Reinforcement Learning (`PyTorch`, `Stable-Baselines3`, `Gymnasium`) and cloud automation (`kubernetes`, `FastAPI`). |
| **JavaScript (ES Modules)** | ES2022+ (`type: "module"`) | Client-side state management, API polling, data transformation, and mock fallback logic. | `frontend/autoscale-dashboard/src/services/`, `hooks/`, `context/`, `data/`, `utils/` | Native browser execution language powering React and Vite toolchains. |
| **JSX** | React 18 JSX | Declarative UI syntax combining HTML-like markup with JavaScript logic inside React components. | `frontend/autoscale-dashboard/src/pages/*.jsx`, `components/**/*.jsx`, `layouts/` | Standard React authoring pattern for maintainable, modular dashboard views. |

---

### 2. Backend & Telemetry Services

| Technology | Verified Version | Purpose | Where It Is Used | Why It Was Selected |
| :--- | :---: | :--- | :--- | :--- |
| **FastAPI** | `0.162.0` | High-performance Python REST API framework exposing simulation, benchmark, training, and live Kubernetes telemetry endpoints. | `api/main.py`, `api/simulation.py`, `api/comparison.py`, `api/training.py`, `api/live_metrics.py` | Built-in Pydantic validation, automatic `/docs` OpenAPI schema generation, and lightweight ASGI execution. |
| **Uvicorn** | `0.54.0` | ASGI web server executing the FastAPI application inside containers and local development. | `Dockerfile` (`CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]`) | Production-grade, fast event-loop server recommended for FastAPI microservices. |
| **Pydantic** | `2.14.2` | Request body validation and serialization (`SimulationRequest` enforcing `1 <= steps <= 1000`). | `api/simulation.py` | Eliminates invalid inputs cleanly with automatic HTTP 422 validation errors. |
| **Requests** | `2.34.2` | Synchronous HTTP client used by FastAPI and host collector scripts to scrape `/metrics` from workload Pods. | `api/live_metrics.py`, `controller/metrics_collector.py` | Simple, reliable HTTP client with timeout controls (`timeout=2`) for scraping Pod IPs. |
| **Kubernetes Python Client** | `37.0.3` | Official Python client library for querying Kubernetes APIs (`CoreV1Api`, `AppsV1Api`, `CustomObjectsApi`). | `api/live_metrics.py` (`load_incluster_config`), `controller/metrics_collector.py` (`load_kube_config`) | Enables programmatic reading of Deployments, Pods, and `metrics.k8s.io/v1beta1` custom objects from Python. |
| **Python `http.server` (`ThreadingHTTPServer`)** | Python 3.11 Stdlib | Multi-threaded HTTP server powering the sample CPU-bound workload Pods. | `workload/app.py` | Zero external dependencies, lightweight (`187 MB` container), and supports concurrent `/work` threads with thread-safe `Lock` telemetry. |

---

### 3. Reinforcement Learning & Data Science

| Technology | Verified Version | Purpose | Where It Is Used | Why It Was Selected |
| :--- | :---: | :--- | :--- | :--- |
| **Stable-Baselines3** | `2.9.0` | Production-grade PyTorch reinforcement learning library implementing PPO, `Monitor`, and `check_env`. | `train.py`, `evaluate.py`, `compare_autoscalers.py`, `check_ppo_model.py`, `api/simulation.py` | Reliable, benchmarked PPO implementation with clean `.save()` / `.load()` zip serialization and callback hooks. |
| **PPO (Proximal Policy Optimization)** | SB3 `PPO("MlpPolicy")` | Actor-Critic on-policy RL algorithm learning discrete scaling decisions from 4D environment observations. | Trained in `train.py`; stored in `ppo_autoscaler.zip` and `ppo_autoscaler_improved.zip` | Clipped surrogate objective ($\epsilon=0.2$) guarantees stable monotonic policy improvements without TRPO's second-order complexity. |
| **Gymnasium** | `1.4.0` | Standard RL environment interface defining `reset()`, `step()`, `spaces.Box`, and `spaces.Discrete`. | `rl_environment/autoscaling_env.py` | Active successor to OpenAI Gym natively supported by Stable-Baselines3 v2.x. |
| **PyTorch (CPU Build)** | `2.14.1+cpu` | Deep learning tensor engine running the `[64, 64]` MLP Actor and Critic neural networks. | Underlying engine for SB3 PPO training & inference; explicitly installed from CPU wheel index in `Dockerfile` | Eliminates multi-GB CUDA dependencies while delivering sub-millisecond MLP inference inside containers. |
| **NumPy** | `2.4.6` | Vector math, observation array clipping (`np.float32`), and seeded random workload generation (`default_rng`). | `environment/cloud_simulator.py`, `rl_environment/autoscaling_env.py`, `compare_autoscalers.py` | Fast, deterministic numerical array handling required by Gymnasium and SB3. |
| **Pandas** | `3.0.6` | Tabular aggregation and CSV output generation for evaluation and benchmark reports. | `evaluate.py`, `compare_autoscalers.py` | Clean DataFrame aggregation (`groupby`, `mean`) and CSV export. |

---

### 4. Frontend Web Dashboard

| Technology | Verified Version | Purpose | Where It Is Used | Why It Was Selected |
| :--- | :---: | :--- | :--- | :--- |
| **React** | `^18.3.1` (`18.3.1` spec) | Component-based UI library rendering interactive monitoring, simulation, and analytics pages. | `frontend/autoscale-dashboard/src/` | Industry-standard reactive UI library supporting custom hooks (`useApi`) and clean state separation. |
| **React Router DOM** | `^6.28.0` | Client-side multi-page SPA routing across all dashboard views. | `src/routes/AppRoutes.jsx`, `src/components/Sidebar.jsx` | Enables seamless navigation without full page reloads. |
| **Vite** | `^5.4.11` | Frontend development server (`:5173`) and Rollup production bundler (`dist/`). | `frontend/autoscale-dashboard/vite.config.js`, `Dockerfile` | Fast HMR during development and optimized static asset bundling for Nginx. |
| **Tailwind CSS** | `^3.4.17` | Utility-first CSS styling framework for dark-slate and light-card dashboard layouts. | `tailwind.config.js`, `postcss.config.js`, JSX classNames | Rapid, responsive grid and card styling without custom stylesheet bloat. |
| **Axios** | `^1.7.9` | Promise-based HTTP client with response error interceptors (`ApiError`) talking to FastAPI. | `src/services/api.js` | Cleaner timeout handling (`10000 ms`), JSON parsing, and centralized HTTP error normalization than raw `fetch`. |
| **Recharts** | `^2.15.4` | SVG charting library rendering line, area, bar, pie, and composed dual-axis charts. | `SimulationRun.jsx`, `PolicyComparison.jsx`, `TrainingPerformance.jsx`, `ChartPanel.jsx` | Native React declarative components for responsive telemetry visualization. |
| **Lucide React** | `^0.468.0` | Clean vector icon set for navigation, KPI tiles, and status indicators. | Across `components/` and `pages/` | Lightweight, tree-shakable SVG icons. |

---

### 5. Cloud, Containers & DevOps

| Technology | Verified Version | Purpose | Where It Is Used | Why It Was Selected |
| :--- | :---: | :--- | :--- | :--- |
| **Node.js / npm** | Node `v24.15.0` (host) / `node:20-alpine` (Docker), npm `11.12.1` | JavaScript runtime and package manager executing Vite dev server and Docker build stage. | Host frontend dev & `frontend/autoscale-dashboard/Dockerfile` | Required to install NPM packages and compile React JSX bundles. |
| **Docker** | `29.9.2` | Container build and runtime engine packaging backend (`2.37 GB`), frontend (`94.7 MB`), and workload (`187 MB`). | `Dockerfile`, `frontend/autoscale-dashboard/Dockerfile`, `workload/Dockerfile` | Guarantees reproducible OS and dependency isolation across dev, Compose, and Minikube. |
| **Docker Compose** | `v5.6.1` | Local multi-container orchestrator linking backend (`8001:8000`) and frontend (`3000:80`) with healthchecks. | `docker-compose.yml` | Single-command local stack startup (`docker compose up -d`). |
| **Nginx** | `nginx:alpine` | Production static web server serving compiled React `dist/` assets with SPA fallback routing. | `frontend/autoscale-dashboard/Dockerfile`, `nginx.conf` | High-performance, minimal container footprint for serving static frontend assets. |
| **Minikube** | `v1.39.0` | Local single-node Kubernetes cluster running via Docker driver (`kicbase:v0.0.51`). | Local Kubernetes host environment | Enables realistic Kubernetes API, RBAC, Metrics Server, and Pod networking verification on Windows. |
| **Kubernetes** | Server `v1.37.0` | Container orchestrator managing `ppo-backend`, `sample-workload` (2 replicas), ClusterIP Services, and RBAC. | `k8s/*.yaml` | Target cloud-native orchestration platform for live telemetry and future PPO replica control. |
| **Kubernetes Metrics Server** | Minikube Addon (`metrics.k8s.io/v1beta1`) | In-cluster resource metrics pipeline exposing real Pod/Node CPU and memory usage. | Enabled in `kube-system`, queried by `api/live_metrics.py` & `kubectl top` | Standard lightweight Kubernetes metrics provider without needing full Prometheus upfront for basic CPU/RAM. |
| **kubectl** | Client `v1.36.1` | Kubernetes CLI used for deploying manifests, inspecting Pods, checking metrics, and running `port-forward`. | PowerShell operator workflow (`kubectl port-forward service/ppo-backend 8003:8000`) | Essential administration tool for inspecting and tunneling cluster services to localhost. |

> [!NOTE]
> **Unused Package Observation:** `requirements.txt` includes `streamlit==1.66.0`, `altair==6.3.0`, and `pydeck==0.9.3` in the Python virtual environment, but **no Streamlit files or imports exist** anywhere in the application codebase (`React + Vite` is the sole UI).
