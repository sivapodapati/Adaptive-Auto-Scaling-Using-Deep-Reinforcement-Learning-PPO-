from environment.cloud_simulator import CloudSimulator


class ThresholdAutoScaler:
    """
    Basic autoscaler using CPU utilization thresholds.
    """

    def __init__(self, scale_up_threshold=70, scale_down_threshold=30):
        self.scale_up_threshold = scale_up_threshold
        self.scale_down_threshold = scale_down_threshold

    def decide_action(self, cpu_utilization):
        if cpu_utilization > self.scale_up_threshold:
            return 1

        elif cpu_utilization < self.scale_down_threshold:
            return -1

        return 0


if __name__ == "__main__":
    simulator = CloudSimulator()
    autoscaler = ThresholdAutoScaler()

    workload = [80, 120, 180, 250, 400, 150, 90, 60]

    print("\nTHRESHOLD AUTO-SCALER STARTED")
    print("-" * 90)

    for requests in workload:
        result = simulator.step(requests)

        action = autoscaler.decide_action(
            result["cpu_utilization"]
        )

        simulator.scale(action)

        print(
            f"Time: {result['time_step']} | "
            f"Requests: {requests} | "
            f"CPU: {result['cpu_utilization']}% | "
            f"Servers Before: {result['servers']} | "
            f"Action: {action:+d} | "
            f"Servers After: {simulator.servers} | "
            f"Queue: {result['queue_length']} | "
            f"Response Time: {result['response_time']}"
        )

    print("-" * 90)
    print("THRESHOLD AUTO-SCALER COMPLETED")