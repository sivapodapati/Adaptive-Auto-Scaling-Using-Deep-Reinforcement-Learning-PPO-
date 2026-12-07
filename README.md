# Adaptive Auto-Scaling Using Deep Reinforcement Learning (PPO)

An intelligent cloud resource auto-scaling system built using **Deep Reinforcement Learning** and the **Proximal Policy Optimization (PPO)** algorithm. The system learns to dynamically scale computing resources according to workload demand, helping maintain application performance while reducing unnecessary infrastructure cost.

## Overview

Traditional auto-scaling systems commonly rely on fixed threshold rules, such as scaling up when CPU utilization exceeds a specific percentage. While simple, these rules may react slowly to sudden workload changes and can lead to over-provisioning or under-provisioning.

This project formulates auto-scaling as a reinforcement learning problem. An intelligent agent observes the current infrastructure state—such as workload, CPU utilization, response time, and active resources—and decides whether to scale resources up, down, or keep them unchanged.

The PPO agent is trained to maximize a reward function that balances:

- High application performance
- Low response latency
- Efficient resource utilization
- Reduced cloud infrastructure cost
- Fewer unnecessary scaling operations

## Key Features

- Dynamic resource scaling using PPO-based reinforcement learning
- Automated scale-up, scale-down, and no-action decisions
- Workload-aware resource allocation
- Cost and performance optimization
- Reward-based learning for improved scaling strategies
- Simulation environment for training and evaluation
- Performance comparison against conventional threshold-based auto-scaling approaches

## How It Works

The auto-scaling problem is modeled as a Markov Decision Process (MDP).

| Component | Description |
|---|---|
| **State** | Current system metrics such as workload, CPU utilization, response time, queue length, and number of active instances |
| **Actions** | Scale up, scale down, or maintain the current number of instances |
| **Reward** | Encourages low latency, efficient resource use, and reduced operating cost |
| **Agent** | PPO reinforcement learning agent that learns the best scaling strategy |
| **Environment** | Simulated cloud infrastructure that responds to workload and scaling actions |

### Auto-Scaling Flow

```text
Workload Metrics
      ↓
Environment State
      ↓
PPO Agent Decision
      ↓
Scale Up / Scale Down / Maintain
      ↓
Updated Resource Allocation
      ↓
Reward Calculation
      ↓
Agent Learns Better Scaling Policy
```

## PPO Algorithm

Proximal Policy Optimization (PPO) is a policy-gradient reinforcement learning algorithm designed to provide stable and efficient training.

In this project, PPO learns an optimal policy for deciding the number of resources required for the current workload. PPO is selected because it:

- Provides stable policy updates
- Handles continuous learning effectively
- Balances exploration and exploitation
- Performs well in dynamic decision-making environments
- Is suitable for cloud resource management problems

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/sivapodapati/Adaptive-Auto-Scaling-Using-Deep-Reinforcement-Learning-PPO-.git
cd Adaptive-Auto-Scaling-Using-Deep-Reinforcement-Learning-PPO-
```

### 2. Create a Virtual Environment

**Windows**

```powershell
python -m venv .venv
.venv\Scripts\activate
```

**macOS / Linux**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

If `requirements.txt` is not available, install the required libraries manually:

```bash
pip install torch numpy pandas matplotlib gymnasium stable-baselines3
```

## Usage

Run the main training script:

```bash
python main.py
```

Depending on the project structure, the workflow may include:

```bash
# Train the PPO agent
python train.py

# Evaluate the trained model
python evaluate.py

# Run the auto-scaling simulation
python simulation.py
```

> Update the command names above to match the Python files in this repository.

## Performance Metrics

The system can be evaluated using the following metrics:

- Average response time
- CPU utilization
- Number of active instances
- Resource utilization efficiency
- Scaling actions performed
- Total infrastructure cost
- SLA violations
- Cumulative reward

## Expected Outcome

After training, the PPO agent should learn to:

- Add resources during increasing workload periods
- Remove idle resources during low-demand periods
- Reduce response-time violations
- Avoid unnecessary over-provisioning
- Minimize infrastructure cost while maintaining application performance

## Project Structure

```text
Adaptive-Auto-Scaling-Using-Deep-Reinforcement-Learning-PPO/
│
├── data/                 # Input workload data or generated datasets
├── models/               # Saved PPO models
├── results/              # Training logs, plots, and evaluation results
├── src/                  # Source code files
├── main.py               # Main execution script
├── train.py              # PPO model training script
├── evaluate.py           # Model evaluation script
├── requirements.txt      # Python dependencies
├── README.md             # Project documentation
└── .gitignore            # Files excluded from Git tracking
```

## Future Improvements

- Integrate with real cloud services such as AWS, Azure, or Google Cloud
- Add Kubernetes-based container auto-scaling
- Include real-time monitoring using Prometheus and Grafana
- Compare PPO with DQN, A2C, SAC, and rule-based approaches
- Support multi-service and multi-cluster auto-scaling
- Add a web dashboard for visualizing resource allocation decisions

## Technologies Used

- Python
- PyTorch
- Proximal Policy Optimization (PPO)
- Reinforcement Learning
- NumPy
- Pandas
- Matplotlib
- Gymnasium / OpenAI Gym
- Stable-Baselines3

## License

This project is intended for educational and research purposes.

## Author

**Siva Podapati**

If you found this project useful, please consider giving it a star.
