from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from stable_baselines3 import PPO

from rl_environment.autoscaling_env import AutoScalingEnv


router = APIRouter(prefix="/api/simulation", tags=["Simulation"])

MODEL_PATH = Path(__file__).resolve().parent.parent / "ppo_autoscaler.zip"


ACTION_LABELS = {
    0: "Scale Down",
    1: "Maintain",
    2: "Scale Up",
}


class SimulationRequest(BaseModel):
    steps: int = Field(default=100, ge=1, le=1000)


@router.post("/run")
def run_simulation(request: SimulationRequest):

    if not MODEL_PATH.exists():
        raise HTTPException(
            status_code=404,
            detail="Trained PPO model not found. Train the model first."
        )

    model = PPO.load(str(MODEL_PATH))
    env = AutoScalingEnv(max_steps=request.steps)

    obs, info = env.reset(seed=42)

    history = []

    total_reward = 0.0
    total_cost = 0.0
    sla_violations = 0

    action_counts = {
        "scale_down": 0,
        "maintain": 0,
        "scale_up": 0,
    }

    for step in range(request.steps):

        action, _ = model.predict(
            obs,
            deterministic=True
        )

        obs, reward, terminated, truncated, info = env.step(action)

        total_reward += float(reward)
        total_cost += info["estimated_cost"]

        if info["sla_violation"]:
            sla_violations += 1

        action_number = int(info["action"])
        action_label = ACTION_LABELS[action_number]

        if action_number == 0:
            action_counts["scale_down"] += 1

        elif action_number == 1:
            action_counts["maintain"] += 1

        elif action_number == 2:
            action_counts["scale_up"] += 1

        history.append({
            "step": step + 1,
            "servers": info["servers"],
            "cpu": round(info["cpu_utilization"], 2),
            "queue": info["queue_length"],
            "response_time": round(info["response_time"], 3),
            "cost": round(info["estimated_cost"], 2),
            "action": action_number,
            "action_label": action_label,
            "incoming_workload": info["incoming_workload"],
            "next_workload": info["next_workload"],
            "sla_violation": info["sla_violation"],
            "reward": round(float(reward), 3)
        })

        if terminated or truncated:
            break

    env.close()

    total_steps = len(history)

    action_distribution = {
        key: {
            "count": count,
            "percentage": round(
                (count / total_steps) * 100, 2
            ) if total_steps else 0
        }
        for key, count in action_counts.items()
    }

    average_cpu = (
        sum(item["cpu"] for item in history) / total_steps
        if total_steps else 0
    )

    average_response_time = (
        sum(item["response_time"] for item in history) / total_steps
        if total_steps else 0
    )

    return {
        "status": "success",
        "algorithm": "PPO",
        "total_steps": total_steps,
        "total_reward": round(total_reward, 3),
        "total_cost": round(total_cost, 2),
        "sla_violations": sla_violations,
        "average_cpu": round(average_cpu, 2),
        "average_response_time": round(average_response_time, 3),
        "action_distribution": action_distribution,
        "history": history
    }