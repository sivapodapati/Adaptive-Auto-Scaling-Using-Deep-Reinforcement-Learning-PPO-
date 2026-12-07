
from kubernetes import client, config
import requests

NAMESPACE = "default"
DEPLOYMENT = "sample-workload"

POD_METRICS_PORTS = {
    "localhost:8092": "Pod 1",
    "localhost:8093": "Pod 2"
}


def cpu_to_millicores(cpu):
    if cpu.endswith("n"):
        return float(cpu[:-1]) / 1_000_000
    if cpu.endswith("m"):
        return float(cpu[:-1])
    return float(cpu) * 1000


def collect_metrics():
    config.load_kube_config()

    apps_api = client.AppsV1Api()
    metrics_api = client.CustomObjectsApi()

    deployment = apps_api.read_namespaced_deployment(
        name=DEPLOYMENT,
        namespace=NAMESPACE
    )

    replicas = deployment.spec.replicas

    container = deployment.spec.template.spec.containers[0]
    cpu_request = container.resources.requests["cpu"]
    request_millicores = cpu_to_millicores(cpu_request)

    pod_metrics = metrics_api.list_namespaced_custom_object(
        group="metrics.k8s.io",
        version="v1beta1",
        namespace=NAMESPACE,
        plural="pods"
    )

    total_cpu = 0.0
    total_memory = 0.0

    print("\nKUBERNETES RESOURCE METRICS")
    print("=" * 55)

    for pod in pod_metrics["items"]:
        if not pod["metadata"]["name"].startswith(DEPLOYMENT):
            continue

        for container in pod["containers"]:
            cpu = cpu_to_millicores(container["usage"]["cpu"])
            memory = container["usage"]["memory"]

            if memory.endswith("Ki"):
                memory = float(memory[:-2]) / 1024
            elif memory.endswith("Mi"):
                memory = float(memory[:-2])

            total_cpu += cpu
            total_memory += memory

    print("Desired replicas:", replicas)
    print("Total CPU usage:", round(total_cpu, 3), "m")
    print("Total memory:", round(total_memory, 2), "Mi")
    print(
        "Average CPU utilization:",
        round(total_cpu / (replicas * request_millicores) * 100, 2),
        "%"
    )

    total_requests = 0
    total_active = 0
    total_recent = 0

    print("\nAPPLICATION REQUEST METRICS")
    print("=" * 55)

    for address, pod_label in POD_METRICS_PORTS.items():
        response = requests.get(
            f"http://{address}/metrics",
            timeout=5
        )
        response.raise_for_status()

        data = response.json()

        total_requests += data["total_work_requests"]
        total_active += data["active_work_requests"]
        total_recent += data["requests_last_10_seconds"]

        print("\n", pod_label)
        print("Total requests:", data["total_work_requests"])
        print("Active requests:", data["active_work_requests"])
        print("Recent requests:", data["requests_last_10_seconds"])

    print("\nCLUSTER TOTALS")
    print("=" * 55)
    print("Total requests:", total_requests)
    print("Active requests:", total_active)
    print("Recent requests:", total_recent)
    print("Approx request rate:", round(total_recent / 10, 2), "req/sec")


if __name__ == "__main__":
    collect_metrics()
