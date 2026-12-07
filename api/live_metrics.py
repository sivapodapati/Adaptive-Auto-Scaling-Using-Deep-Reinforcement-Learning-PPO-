from fastapi import APIRouter, HTTPException
from kubernetes import client, config
from kubernetes.client.rest import ApiException
import requests

router = APIRouter(prefix="/api/metrics", tags=["Live Metrics"])

NAMESPACE = "default"
APP_LABEL = "app=sample-workload"
APP_PORT = 8090


def cpu_to_millicores(value):
    value = str(value)
    if value.endswith("n"):
        return float(value[:-1]) / 1_000_000
    if value.endswith("u"):
        return float(value[:-1]) / 1_000
    if value.endswith("m"):
        return float(value[:-1])
    return float(value) * 1000


def memory_to_mib(value):
    value = str(value)
    if value.endswith("Ki"):
        return float(value[:-2]) / 1024
    if value.endswith("Mi"):
        return float(value[:-2])
    if value.endswith("Gi"):
        return float(value[:-2]) * 1024
    if value.endswith("K"):
        return float(value[:-1]) / 1024
    if value.endswith("M"):
        return float(value[:-1])
    if value.endswith("G"):
        return float(value[:-1]) * 1024
    return float(value) / (1024 * 1024)


@router.get("/live")
def get_live_metrics():
    try:
        config.load_incluster_config()

        core_api = client.CoreV1Api()
        apps_api = client.AppsV1Api()
        custom_api = client.CustomObjectsApi()

        deployment = apps_api.read_namespaced_deployment(
            name="sample-workload",
            namespace=NAMESPACE
        )

        pods = core_api.list_namespaced_pod(
            namespace=NAMESPACE,
            label_selector=APP_LABEL
        ).items

        metrics = custom_api.list_namespaced_custom_object(
            group="metrics.k8s.io",
            version="v1beta1",
            namespace=NAMESPACE,
            plural="pods"
        )

        metrics_by_pod = {
            item["metadata"]["name"]: item
            for item in metrics.get("items", [])
        }

        total_cpu = 0.0
        total_memory = 0.0
        total_cpu_request = 0.0
        pod_metrics = []

        total_requests = 0
        active_requests = 0
        recent_requests = 0
        telemetry_errors = []

        for pod in pods:
            pod_name = pod.metadata.name
            pod_ip = pod.status.pod_ip

            pod_cpu = 0.0
            pod_memory = 0.0
            pod_cpu_request = 0.0

            metric = metrics_by_pod.get(pod_name)

            if metric:
                for container in metric.get("containers", []):
                    usage = container.get("usage", {})
                    pod_cpu += cpu_to_millicores(usage.get("cpu", "0"))
                    pod_memory += memory_to_mib(usage.get("memory", "0"))

            for container in pod.spec.containers:
                requests_map = container.resources.requests or {}
                pod_cpu_request += cpu_to_millicores(
                    requests_map.get("cpu", "0")
                )

            total_cpu += pod_cpu
            total_memory += pod_memory
            total_cpu_request += pod_cpu_request

            app_metrics = {
                "total_work_requests": 0,
                "active_work_requests": 0,
                "requests_last_10_seconds": 0,
                "request_rate_per_second": 0
            }

            if pod_ip and pod.status.phase == "Running":
                try:
                    response = requests.get(
                        f"http://{pod_ip}:{APP_PORT}/metrics",
                        timeout=2
                    )
                    response.raise_for_status()
                    app_metrics = response.json()

                    total_requests += int(
                        app_metrics.get("total_work_requests", 0)
                    )
                    active_requests += int(
                        app_metrics.get("active_work_requests", 0)
                    )
                    recent_requests += int(
                        app_metrics.get("requests_last_10_seconds", 0)
                    )
                except requests.RequestException as error:
                    telemetry_errors.append({
                        "pod": pod_name,
                        "error": str(error)
                    })

            pod_metrics.append({
                "pod_name": pod_name,
                "pod_ip": pod_ip,
                "phase": pod.status.phase,
                "ready": bool(
                    pod.status.container_statuses
                    and all(c.ready for c in pod.status.container_statuses)
                ),
                "cpu_millicores": round(pod_cpu, 3),
                "memory_mib": round(pod_memory, 2),
                "cpu_request_millicores": round(pod_cpu_request, 2),
                "application": app_metrics
            })

        desired = deployment.spec.replicas or 0
        ready = deployment.status.ready_replicas or 0

        cpu_utilization = (
            total_cpu / total_cpu_request * 100
            if total_cpu_request > 0 else 0
        )

        return {
            "status": "success",
            "source": "Kubernetes Metrics API and sample workload",
            "deployment": "sample-workload",
            "desired_replicas": desired,
            "ready_replicas": ready,
            "current_pods": len(pods),
            "cpu": {
                "total_millicores": round(total_cpu, 3),
                "requested_millicores": round(total_cpu_request, 2),
                "utilization_percent": round(cpu_utilization, 2)
            },
            "memory": {
                "total_mib": round(total_memory, 2)
            },
            "workload": {
                "total_requests": total_requests,
                "active_requests": active_requests,
                "requests_last_10_seconds": recent_requests,
                "request_rate_per_second": round(
                    recent_requests / 10, 2
                )
            },
            "pods": pod_metrics,
            "telemetry_errors": telemetry_errors
        }

    except ApiException as error:
        raise HTTPException(
            status_code=503,
            detail=f"Kubernetes API error: {error.reason}"
        )
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Live metrics collection failed: {str(error)}"
        )
