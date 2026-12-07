import pandas as pd
from stable_baselines3 import PPO

from rl_environment.autoscaling_env import AutoScalingEnv


def evaluate_ppo(episodes=10):
    print("\n" + "=" * 90)
    print("PPO AUTO-SCALER EVALUATION")
    print("=" * 90)

    # Load trained PPO model
    try:
        model = PPO.load("ppo_autoscaler")
        print("\nTrained PPO model loaded successfully!")
    except Exception as error:
        print(f"\nError loading PPO model: {error}")
        return

    env = AutoScalingEnv(max_steps=100)
    results = []

    for episode in range(episodes):
        obs, info = env.reset(seed=100 + episode)

        total_reward = 0.0
        total_cost = 0.0
        total_response_time = 0.0
        total_cpu = 0.0
        total_sla_violations = 0

        # Count actions selected by PPO
        scale_down_count = 0
        maintain_count = 0
        scale_up_count = 0

        terminated = False
        truncated = False
        steps = 0

        while not (terminated or truncated):
            action, _ = model.predict(obs, deterministic=True)
            action = int(action)

            obs, reward, terminated, truncated, info = env.step(action)

            total_reward += float(reward)
            total_cost += float(info["estimated_cost"])
            total_response_time += float(info["response_time"])
            total_cpu += float(info["cpu_utilization"])
            total_sla_violations += int(info["sla_violation"])

            # Action mapping:
            # 0 = Scale Down
            # 1 = Maintain
            # 2 = Scale Up

            if action == 0:
                scale_down_count += 1

            elif action == 1:
                maintain_count += 1

            elif action == 2:
                scale_up_count += 1

            steps += 1

        total_scaling_actions = scale_down_count + scale_up_count

        results.append({
            "Episode": episode + 1,
            "Steps": steps,
            "Total Reward": round(total_reward, 2),
            "Total Cost": round(total_cost, 2),
            "Avg Response Time": round(
                total_response_time / steps, 2
            ) if steps else 0,
            "Avg CPU Utilization (%)": round(
                total_cpu / steps, 2
            ) if steps else 0,
            "SLA Violations": total_sla_violations,
            "Scale Down": scale_down_count,
            "Maintain": maintain_count,
            "Scale Up": scale_up_count,
            "Scaling Actions": total_scaling_actions,
        })

        print(
            f"Episode {episode + 1}/{episodes} completed | "
            f"Reward: {total_reward:.2f} | "
            f"Cost: {total_cost:.2f}"
        )

    env.close()

    # Convert results into a DataFrame
    df = pd.DataFrame(results)

    # Display episode-wise results
    print("\n" + "=" * 120)
    print("EPISODE-WISE EVALUATION RESULTS")
    print("=" * 120)
    print(df.to_string(index=False))

    # Display average performance metrics
    metric_columns = [
        "Total Reward",
        "Total Cost",
        "Avg Response Time",
        "Avg CPU Utilization (%)",
        "SLA Violations",
        "Scale Down",
        "Maintain",
        "Scale Up",
        "Scaling Actions",
    ]

    print("\n" + "=" * 90)
    print("AVERAGE PERFORMANCE METRICS")
    print("=" * 90)
    print(df[metric_columns].mean().round(2).to_string())

    # Save detailed episode results
    output_file = "ppo_evaluation_results.csv"
    df.to_csv(output_file, index=False)

    print("\n" + "=" * 90)
    print("ACTION DISTRIBUTION")
    print("=" * 90)

    total_down = int(df["Scale Down"].sum())
    total_maintain = int(df["Maintain"].sum())
    total_up = int(df["Scale Up"].sum())
    total_actions = total_down + total_maintain + total_up

    print(f"Total steps evaluated : {total_actions}")
    print(
        f"Scale Down            : {total_down} "
        f"({total_down / total_actions * 100:.2f}%)"
        if total_actions else "Scale Down: 0"
    )
    print(
        f"Maintain              : {total_maintain} "
        f"({total_maintain / total_actions * 100:.2f}%)"
        if total_actions else "Maintain: 0"
    )
    print(
        f"Scale Up              : {total_up} "
        f"({total_up / total_actions * 100:.2f}%)"
        if total_actions else "Scale Up: 0"
    )

    print(f"\nDetailed results saved to: {output_file}")
    print("\nPPO evaluation completed successfully!")


if __name__ == "__main__":
    evaluate_ppo(episodes=10)