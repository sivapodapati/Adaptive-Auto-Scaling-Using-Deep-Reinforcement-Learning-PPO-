import numpy as np


class CloudSimulator:
    """
    A simple simulation of cloud servers processing incoming requests.
    This simulator does not use real AWS or Azure resources.
    """

    def __init__(
        self,
        min_servers=1,
        max_servers=10,
        initial_servers=2,
        server_capacity=100,
    ):
        self.min_servers = min_servers
        self.max_servers = max_servers
        self.server_capacity = server_capacity

        self.servers = initial_servers
        self.queue_length = 0
        self.time_step = 0

    def step(self, incoming_requests):
        """Simulate one time step of cloud request processing."""

        self.time_step += 1

        # Add incoming requests to the queue
        self.queue_length += max(0, int(incoming_requests))

        # Total request-processing capacity
        total_capacity = self.servers * self.server_capacity

        # Process requests
        processed_requests = min(self.queue_length, total_capacity)
        self.queue_length -= processed_requests

        # Estimate CPU utilization
        if total_capacity > 0:
            cpu_utilization = (
                processed_requests / total_capacity
            ) * 100
        else:
            cpu_utilization = 0

        # Simplified response-time estimate
        response_time = (
            1 + (self.queue_length / max(total_capacity, 1)) * 10
        )

        # Estimated cost per time step
        estimated_cost = self.servers * 0.10

        return {
            "time_step": self.time_step,
            "incoming_requests": int(incoming_requests),
            "servers": self.servers,
            "processed_requests": int(processed_requests),
            "queue_length": self.queue_length,
            "cpu_utilization": round(cpu_utilization, 2),
            "response_time": round(response_time, 2),
            "estimated_cost": round(estimated_cost, 2),
        }

    def scale(self, action):
        """
        Action:
        1  = Scale up
        0  = Maintain
        -1 = Scale down
        """

        self.servers += action

        self.servers = max(
            self.min_servers,
            min(self.servers, self.max_servers),
        )

    def reset(self, initial_servers=2):
        """Reset the simulation."""

        self.servers = max(
            self.min_servers,
            min(initial_servers, self.max_servers),
        )

        self.queue_length = 0
        self.time_step = 0


if __name__ == "__main__":
    simulator = CloudSimulator()

    workload = [80, 120, 180, 250, 400, 150, 90, 60]

    print("\nCLOUD SIMULATION STARTED")
    print("-" * 90)

    for requests in workload:
        result = simulator.step(requests)
        print(result)

    print("-" * 90)
    print("CLOUD SIMULATION COMPLETED")