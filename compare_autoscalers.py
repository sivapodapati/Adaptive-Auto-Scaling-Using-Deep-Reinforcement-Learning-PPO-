import numpy as np
import pandas as pd

from stable_baselines3 import PPO

from environment.cloud_simulator import CloudSimulator
from baselines.threshold_autoscaler import ThresholdAutoScaler
from rl_environment.autoscaling_env import AutoScalingEnv


# ==========================================
# EXPERIMENT CONFIGURATION
# ==========================================

EPISODES = 10
MAX_STEPS = 100
INITIAL_SERVERS = 2

SLA_RESPONSE_TIME = 5.0

WORKLOAD_MIN = 50
WORKLOAD_MAX = 400


# ==========================================
# WORKLOAD GENERATION
# ==========================================

def generate_workload(seed, steps):
    """Generate identical reproducible workloads."""

    rng = np.random.default_rng(seed)

    return rng.integers(
        WORKLOAD_MIN,
        WORKLOAD_MAX + 1,
        size=steps,
    ).tolist()


# ==========================================
# THRESHOLD EVALUATION
# ==========================================

def evaluate_threshold(workload):

    simulator = CloudSimulator(
        min_servers=1,
        max_servers=10,
        initial_servers=INITIAL_SERVERS,
        server_capacity=100,
    )

    simulator.reset(initial_servers=INITIAL_SERVERS)

    scaler = ThresholdAutoScaler(
        scale_up_threshold=70,
        scale_down_threshold=30,
    )

    # Match PPO's initial CPU observation.

    previous_cpu = min(
        100.0,
        (
            workload[0]
            / (
                INITIAL_SERVERS
                * simulator.server_capacity
            )
        ) * 100.0,
    )

    total_cost = 0.0
    total_response_time = 0.0
    total_cpu = 0.0
    sla_violations = 0

    scale_up_count = 0
    scale_down_count = 0
    maintain_count = 0

    for requests in workload:

        # Decide action before processing workload.

        action = scaler.decide_action(previous_cpu)

        # Apply scaling action.

        simulator.scale(action)

        # Process workload.

        result = simulator.step(requests)

        total_cost += result["estimated_cost"]
        total_response_time += result["response_time"]
        total_cpu += result["cpu_utilization"]

        if result["response_time"] > SLA_RESPONSE_TIME:
            sla_violations += 1

        # Update CPU for next decision.

        previous_cpu = result["cpu_utilization"]

        if action == 1:
            scale_up_count += 1

        elif action == -1:
            scale_down_count += 1

        else:
            maintain_count += 1

    steps = len(workload)

    return {
        "Method": "Threshold",
        "Total Cost": total_cost,
        "Avg Response Time": total_response_time / steps,
        "Avg CPU Utilization (%)": total_cpu / steps,
        "SLA Violations": sla_violations,
        "Scale Up": scale_up_count,
        "Scale Down": scale_down_count,
        "Maintain": maintain_count,
    }


# ==========================================
# PPO EVALUATION
# ==========================================

def evaluate_ppo(model, workload, seed, method_name):

    env = AutoScalingEnv(max_steps=len(workload))

    obs, info = env.reset(seed=seed)

    total_cost = 0.0
    total_response_time = 0.0
    total_cpu = 0.0
    sla_violations = 0

    scale_up_count = 0
    scale_down_count = 0
    maintain_count = 0

    for step_index, requests in enumerate(workload):

        # Verify identical workload.

        if int(obs[3]) != requests:
            env.close()

            raise ValueError(
                f"Workload mismatch at step {step_index + 1}: "
                f"Expected {requests}, got {int(obs[3])}"
            )

        # Predict action before processing workload.

        action, _ = model.predict(
            obs,
            deterministic=True,
        )

        action = int(action)

        obs, reward, terminated, truncated, info = env.step(
            action
        )

        # Collect performance metrics.

        total_cost += info["estimated_cost"]
        total_response_time += info["response_time"]
        total_cpu += info["cpu_utilization"]

        if info["sla_violation"]:
            sla_violations += 1

        # PPO action mapping:
        # 0 = Scale down
        # 1 = Maintain
        # 2 = Scale up

        if action == 2:
            scale_up_count += 1

        elif action == 0:
            scale_down_count += 1

        else:
            maintain_count += 1

        if terminated or truncated:
            break

    env.close()

    steps = len(workload)

    return {
        "Method": method_name,
        "Total Cost": total_cost,
        "Avg Response Time": total_response_time / steps,
        "Avg CPU Utilization (%)": total_cpu / steps,
        "SLA Violations": sla_violations,
        "Scale Up": scale_up_count,
        "Scale Down": scale_down_count,
        "Maintain": maintain_count,
    }


# ==========================================
# MAIN COMPARISON
# ==========================================

def main():

    print("\n" + "=" * 100)
    print("THRESHOLD VS ORIGINAL PPO VS IMPROVED PPO")
    print("=" * 100)

    # Load original PPO model.

    try:
        original_model = PPO.load("ppo_autoscaler")
        print("\nOriginal PPO model loaded successfully.")

    except Exception as error:
        print(f"\nCould not load original PPO model: {error}")
        return

    # Load improved PPO model.

    try:
        improved_model = PPO.load("ppo_autoscaler_improved")
        print("Improved PPO model loaded successfully.")

    except Exception as error:
        print(f"\nCould not load improved PPO model: {error}")
        return

    episode_results = []

    # Run experiments.

    for episode in range(EPISODES):

        seed = 100 + episode

        # Generate identical workload for all methods.

        workload = generate_workload(
            seed,
            MAX_STEPS,
        )

        # 1. Threshold evaluation.

        threshold_result = evaluate_threshold(workload)

        # 2. Original PPO evaluation.

        original_result = evaluate_ppo(
            original_model,
            workload,
            seed,
            "Original PPO",
        )

        # 3. Improved PPO evaluation.

        improved_result = evaluate_ppo(
            improved_model,
            workload,
            seed,
            "Improved PPO",
        )

        # Store results.

        for result in (
            threshold_result,
            original_result,
            improved_result,
        ):

            result["Episode"] = episode + 1

            episode_results.append(result)

        print(
            f"Episode {episode + 1}/{EPISODES} completed."
        )

    # ======================================
    # EPISODE-WISE RESULTS
    # ======================================

    df = pd.DataFrame(episode_results)

    columns = [
        "Episode",
        "Method",
        "Total Cost",
        "Avg Response Time",
        "Avg CPU Utilization (%)",
        "SLA Violations",
        "Scale Up",
        "Scale Down",
        "Maintain",
    ]

    df = df[columns]

    print("\n" + "=" * 120)
    print("EPISODE-WISE PERFORMANCE RESULTS")
    print("=" * 120)

    print(
        df.round(2).to_string(index=False)
    )

    # Save detailed results.

    df.round(2).to_csv(
        "three_model_comparison.csv",
        index=False,
    )

    # ======================================
    # AVERAGE PERFORMANCE
    # ======================================

    metric_columns = [
        "Total Cost",
        "Avg Response Time",
        "Avg CPU Utilization (%)",
        "SLA Violations",
        "Scale Up",
        "Scale Down",
        "Maintain",
    ]

    summary = (
        df.groupby("Method")[metric_columns]
        .mean()
        .round(2)
        .reindex([
            "Threshold",
            "Original PPO",
            "Improved PPO",
        ])
    )

    print("\n" + "=" * 120)
    print("FINAL AVERAGE PERFORMANCE COMPARISON")
    print("=" * 120)

    print(summary.to_string())

    # Save summary.

    summary.to_csv(
        "three_model_comparison_summary.csv"
    )

    print("\n" + "=" * 100)
    print("COMPARISON COMPLETED SUCCESSFULLY!")
    print("=" * 100)

    print("\nGenerated Files:")

    print("1. three_model_comparison.csv")
    print("2. three_model_comparison_summary.csv")


if __name__ == "__main__":
    main()