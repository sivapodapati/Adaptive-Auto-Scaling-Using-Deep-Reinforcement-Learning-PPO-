import { useSettings } from '../../context/SettingsContext';
import { useApi } from '../../hooks/useApi';
import { getLiveKubernetesMetrics } from '../../services/api';

function Metric({ label, value, unit = '' }) {
  return (
    <div className="rounded-xl border border-navy-700/70 bg-navy-850 p-4">
      <p className="text-sm text-ink-400">{label}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums text-ink-100">
        {value ?? '--'}
        {unit && <span className="ml-1 text-sm font-normal text-ink-400">{unit}</span>}
      </p>
    </div>
  );
}

export default function LiveKubernetesMetrics() {
  const { settings } = useSettings();
  const request = useApi(getLiveKubernetesMetrics, {
    refreshMs: settings.refreshIntervalSec * 1000,
  });

  const data = request.data;

  return (
    <section className="space-y-4 rounded-xl border border-navy-700/70 bg-navy-900/40 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink-100">
            Live Kubernetes Cluster
          </h2>
          <p className="mt-1 text-xs text-ink-400">
            Actual metrics from Kubernetes Metrics API and sample workload
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className={`h-2 w-2 rounded-full ${request.error ? 'bg-red-500' : 'bg-emerald-500'}`} />
          <span className="text-ink-300">
            {request.error ? 'Connection issue' : request.refreshing ? 'Updating...' : 'Live data'}
          </span>
        </div>
      </div>

      {request.loading && !data && (
        <p className="text-sm text-ink-400">Loading Kubernetes metrics...</p>
      )}

      {request.error && !data && (
        <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">
          {request.error.message}
        </p>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label="CPU Utilization"
              value={data.cpu?.utilization_percent}
              unit="%"
            />
            <Metric
              label="Memory Usage"
              value={data.memory?.total_mib}
              unit="MiB"
            />
            <Metric
              label="Ready Replicas"
              value={`${data.ready_replicas ?? 0} / ${data.desired_replicas ?? 0}`}
            />
            <Metric
              label="Total Requests"
              value={data.workload?.total_requests}
            />
            <Metric
              label="Active Requests"
              value={data.workload?.active_requests}
            />
            <Metric
              label="Request Rate"
              value={data.workload?.request_rate_per_second}
              unit="req/sec"
            />
            <Metric
              label="Running Pods"
              value={data.current_pods}
            />
            <Metric
              label="CPU Consumption"
              value={data.cpu?.total_millicores}
              unit="m"
            />
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-ink-200">
              Individual Kubernetes Pods
            </h3>

            <div className="overflow-x-auto rounded-lg border border-navy-700/70">
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-800 text-ink-400">
                  <tr>
                    <th className="p-3">Pod</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">CPU (m)</th>
                    <th className="p-3">Memory (MiB)</th>
                    <th className="p-3">Requests</th>
                  </tr>
                </thead>
                <tbody>
                  {data.pods?.map((pod) => (
                    <tr key={pod.pod_name} className="border-t border-navy-700/70 text-ink-200">
                      <td className="max-w-48 truncate p-3" title={pod.pod_name}>
                        {pod.pod_name}
                      </td>
                      <td className="p-3">
                        <span className={pod.ready ? 'text-emerald-400' : 'text-amber-400'}>
                          {pod.ready ? 'Ready' : pod.phase}
                        </span>
                      </td>
                      <td className="p-3 tabular-nums">{pod.cpu_millicores}</td>
                      <td className="p-3 tabular-nums">{pod.memory_mib}</td>
                      <td className="p-3 tabular-nums">
                        {pod.application?.total_work_requests ?? 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {data.telemetry_errors?.length > 0 && (
            <p className="text-xs text-amber-400">
              Some Pod application metrics could not be collected.
            </p>
          )}

          <p className="text-xs text-ink-500">
            Source: {data.source} · Deployment: {data.deployment}
            {request.updatedAt && ` · Updated: ${request.updatedAt.toLocaleTimeString()}`}
          </p>
        </>
      )}
    </section>
  );
}
