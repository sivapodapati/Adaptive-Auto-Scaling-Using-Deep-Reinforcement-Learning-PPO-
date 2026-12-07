
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs
from collections import deque
from threading import Lock
import hashlib
import json
import time


# Thread-safe request telemetry
metrics_lock = Lock()

total_work_requests = 0
active_work_requests = 0
request_timestamps = deque()

METRICS_WINDOW_SECONDS = 10


class WorkloadHandler(BaseHTTPRequestHandler):

    def send_json(self, response, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(response).encode())

    def do_GET(self):
        global total_work_requests, active_work_requests

        parsed_url = urlparse(self.path)

        # Health endpoint
        if parsed_url.path == "/health":
            self.send_json({"status": "healthy"})
            return

        # Real-time metrics endpoint
        if parsed_url.path == "/metrics":
            now = time.monotonic()

            with metrics_lock:
                while (
                    request_timestamps
                    and now - request_timestamps[0]
                    > METRICS_WINDOW_SECONDS
                ):
                    request_timestamps.popleft()

                recent_requests = len(request_timestamps)
                active_requests = active_work_requests
                total_requests = total_work_requests

            self.send_json({
                "total_work_requests": total_requests,
                "active_work_requests": active_requests,
                "requests_last_10_seconds": recent_requests,
                "request_rate_per_second": round(
                    recent_requests / METRICS_WINDOW_SECONDS, 2
                )
            })
            return

        # CPU-intensive workload endpoint
        if parsed_url.path == "/work":

            with metrics_lock:
                total_work_requests += 1
                active_work_requests += 1
                request_timestamps.append(time.monotonic())

            try:
                params = parse_qs(parsed_url.query)

                try:
                    iterations = int(
                        params.get("iterations", [200000])[0]
                    )
                    iterations = max(
                        10000, min(iterations, 1000000)
                    )
                except ValueError:
                    iterations = 200000

                start_time = time.time()

                result = hashlib.pbkdf2_hmac(
                    "sha256",
                    b"adaptive-autoscaling",
                    b"ppo-workload-salt",
                    iterations
                )

                elapsed_time = round(
                    time.time() - start_time, 4
                )

                response = {
                    "application": "PPO Sample Workload",
                    "status": "completed",
                    "iterations": iterations,
                    "processing_time_seconds": elapsed_time,
                    "result_hash": result.hex()[:16]
                }

                self.send_json(response)

            finally:
                with metrics_lock:
                    active_work_requests -= 1

            return

        self.send_json({"error": "Not found"}, 404)

    def log_message(self, format, *args):
        print(f"[WORKLOAD] {args[0]}")


if __name__ == "__main__":
    server = ThreadingHTTPServer(
        ("0.0.0.0", 8090),
        WorkloadHandler
    )

    print("PPO Sample Workload running on port 8090")
    server.serve_forever()
