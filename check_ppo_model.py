
import numpy as np
from stable_baselines3 import PPO

models = [
    "ppo_autoscaler.zip",
    "ppo_autoscaler_improved.zip"
]

test_observation = np.array(
    [50.0, 0.0, 2.0, 100.0],
    dtype=np.float32
)

for model_path in models:
    print("\nTesting:", model_path)

    try:
        model = PPO.load(model_path)

        print("Observation space:", model.observation_space)
        print("Action space:", model.action_space)

        action, _ = model.predict(
            test_observation,
            deterministic=True
        )

        action = int(action)

        action_names = {
            0: "SCALE DOWN",
            1: "MAINTAIN",
            2: "SCALE UP"
        }

        print("Predicted action:", action)
        print("Action meaning:", action_names[action])
        print("Model verification: SUCCESS")

    except Exception as error:
        print("Model verification: FAILED")
        print("Error:", error)
