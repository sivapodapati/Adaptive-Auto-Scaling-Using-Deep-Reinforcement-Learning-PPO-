
import gymnasium as gym
import numpy as np
from gymnasium import spaces

from environment.cloud_simulator import CloudSimulator


class AutoScalingEnv(gym.Env):
    """
    Gymnasium environment for cloud auto-scaling
    using Proximal Policy Optimization (PPO).
    """

    metadata = {"render_modes": ["human"]}

    def __init__(self, max_steps=100):
        super().__init__()

        self.max_steps = max_steps

        self.simulator = CloudSimulator(
            min_servers=1,
            max_servers=10,
            initial_servers=2,
            server_capacity=100,
        )

        # Actions:
        # 0 = Scale down
        # 1 = Maintain
        # 2 = Scale up

        self.action_space = spaces.Discrete(3)

        # Observations:
        # CPU utilization, queue length,
        # server count, incoming workload

        self.observation_space = spaces.Box(
            low=np.array(
                [0, 0, 1, 0],
                dtype=np.float32,
            ),
            high=np.array(
                [100, 10000, 10, 1000],
                dtype=np.float32,
            ),
            dtype=np.float32,
        )

        self.current_step = 0
        self.current_workload = 100

        self.last_cpu_utilization = 0.0
        self.last_queue_length = 0.0

    def _get_observation(self):
        """
        Return the current state using the latest
        simulator metrics and incoming workload.
        """

        return np.array(
            [
                np.clip(
                    self.last_cpu_utilization,
                    0,
                    100,
                ),
                np.clip(
                    self.last_queue_length,
                    0,
                    10000,
                ),
                self.simulator.servers,
                self.current_workload,
            ],
            dtype=np.float32,
        )

    def reset(self, seed=None, options=None):
        super().reset(seed=seed)

        self.simulator.reset(initial_servers=2)

        self.current_step = 0

        self.current_workload = int(
            self.np_random.integers(50, 401)
        )

        self.last_cpu_utilization = min(
            100.0,
            (
                self.current_workload
                / (
                    self.simulator.servers
                    * self.simulator.server_capacity
                )
            ) * 100.0,
        )

        self.last_queue_length = float(
            self.simulator.queue_length
        )

        observation = self._get_observation()

        info = {
            "servers": self.simulator.servers,
            "incoming_workload": self.current_workload,
        }

        return observation, info

    def step(self, action):
        self.current_step += 1

        action = int(action)

        # Preserve the workload processed in this step.
        processed_workload = self.current_workload

        # Apply the selected scaling action.

        if action == 0:
            self.simulator.scale(-1)

        elif action == 2:
            self.simulator.scale(1)

        # Action 1 means maintain current server count.

        # Process the current incoming workload.

        result = self.simulator.step(
            processed_workload
        )

        # Read actual simulator metrics.

        cpu_utilization = float(
            result["cpu_utilization"]
        )

        queue_length = float(
            result["queue_length"]
        )

        response_time = float(
            result["response_time"]
        )

        estimated_cost = float(
            result["estimated_cost"]
        )

        # SLA violation condition.

        sla_violation = response_time > 5.0

        # ---------------------------------------
        # OPTIMIZED REWARD FUNCTION
        # ---------------------------------------

        # Normalize infrastructure cost.

        normalized_cost = (
            self.simulator.servers
            / self.simulator.max_servers
        )

        # Normalize response time.

        normalized_response = min(
            response_time / 5.0,
            2.0,
        )

        # Balanced reward:
        # Lower cost and response time are preferred.

        reward = -(
            0.6 * normalized_cost
            + 0.3 * normalized_response
        )

        # Strong penalty for SLA violations.

        if sla_violation:
            reward -= 2.0

        # Penalty for excessive CPU utilization.

        if cpu_utilization > 90:
            reward -= 0.5

        # Small penalty for unnecessary scaling.

        if action != 1:
            reward -= 0.02

        # ---------------------------------------
        # END OF REWARD FUNCTION
        # ---------------------------------------

        # Save actual metrics for the next observation.

        self.last_cpu_utilization = cpu_utilization
        self.last_queue_length = queue_length

        # Generate the next incoming workload.

        self.current_workload = int(
            self.np_random.integers(50, 401)
        )

        # Gymnasium episode handling.

        terminated = False

        truncated = (
            self.current_step >= self.max_steps
        )

        observation = self._get_observation()

        # Return information for simulation analysis.

        info = {
            "servers": self.simulator.servers,
            "cpu_utilization": cpu_utilization,
            "queue_length": queue_length,
            "response_time": response_time,
            "estimated_cost": estimated_cost,
            "sla_violation": sla_violation,
            "action": action,
            "incoming_workload": processed_workload,
            "next_workload": self.current_workload,
        }

        return (
            observation,
            float(reward),
            terminated,
            truncated,
            info,
        )

