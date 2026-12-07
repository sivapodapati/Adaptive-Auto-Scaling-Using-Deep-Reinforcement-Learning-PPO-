import json
from pathlib import Path

from stable_baselines3 import PPO
from stable_baselines3.common.env_checker import check_env
from stable_baselines3.common.monitor import Monitor
from stable_baselines3.common.callbacks import BaseCallback

from rl_environment.autoscaling_env import AutoScalingEnv


BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "ppo_autoscaler"
HISTORY_PATH = BASE_DIR / "training_history.json"


class TrainingHistoryCallback(BaseCallback):

    def __init__(self, save_frequency=1000, verbose=1):
        super().__init__(verbose)
        self.save_frequency = save_frequency
        self.episode_history = []
        self.episode_count = 0

    def _on_step(self):
        infos = self.locals.get("infos", [])

        for info in infos:
            episode_data = info.get("episode")

            if episode_data is not None:
                self.episode_count += 1

                record = {
                    "episode": self.episode_count,
                    "timesteps": self.num_timesteps,
                    "reward": round(float(episode_data["r"]), 4),
                    "length": int(episode_data["l"]),
                }

                self.episode_history.append(record)

                if self.verbose:
                    print(
                        f"Episode {self.episode_count} | "
                        f"Reward: {record['reward']} | "
                        f"Length: {record['length']}"
                    )

        if self.n_calls % self.save_frequency == 0:
            self.save_history()

        return True

    def save_history(self):
        data = {
            "algorithm": "PPO",
            "total_timesteps": self.num_timesteps,
            "total_episodes": self.episode_count,
            "episodes": self.episode_history,
        }

        with open(HISTORY_PATH, "w", encoding="utf-8") as file:
            json.dump(data, file, indent=4)

    def _on_training_end(self):
        self.save_history()
        print(f"\nTraining history saved: {HISTORY_PATH}")


def main():
    print("\n" + "=" * 60)
    print("IMPROVED PPO AUTO-SCALER TRAINING")
    print("=" * 60)

    env = AutoScalingEnv(max_steps=100)

    print("\nChecking environment...")
    check_env(env, warn=True)
    print("Environment check completed!")

    env = Monitor(env)

    print("\nCreating PPO agent...")

    model = PPO(
        policy="MlpPolicy",
        env=env,
        learning_rate=0.0003,
        n_steps=256,
        batch_size=64,
        gamma=0.99,
        verbose=1,
        seed=42,
    )

    callback = TrainingHistoryCallback(
        save_frequency=1000,
        verbose=1,
    )

    print("\nPPO training started...")

    model.learn(
        total_timesteps=50000,
        callback=callback,
    )

    model.save(str(MODEL_PATH))

    print("\nTraining completed successfully!")
    print(f"Saved model: {MODEL_PATH}.zip")
    print(f"Completed episodes: {callback.episode_count}")
    print(f"Training history: {HISTORY_PATH}")

    env.close()


if __name__ == "__main__":
    main()