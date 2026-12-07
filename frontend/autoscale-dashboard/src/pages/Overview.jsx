import { useSettings } from '../context/SettingsContext';
import { useApi } from '../hooks/useApi';
import {
  getActivities, getAgentStatus, getCpuMetrics, getInfrastructure, getKpis, getScalingActivity, getWorkloadMetrics,
} from '../services/api';
import AsyncBoundary from '../components/AsyncBoundary';
import MetricCard from '../components/MetricCard';
import PageHeader from '../components/PageHeader';
import RefreshControl from '../components/RefreshControl';
import { KpiGridSkeleton } from '../components/Skeleton';
import ActivityFeed from '../components/overview/ActivityFeed';
import CpuUtilizationChart from '../components/overview/CpuUtilizationChart';
import InfrastructureOverview from '../components/overview/InfrastructureOverview';
import PPOAgentStatus from '../components/overview/PPOAgentStatus';
import ScalingActivity from '../components/overview/ScalingActivity';
import WorkloadChart from '../components/overview/WorkloadChart';
import LiveKubernetesMetrics from '../components/overview/LiveKubernetesMetrics';
export default function Overview() {
  const { settings } = useSettings();
  const refreshMs = settings.refreshIntervalSec * 1000;

  const kpis = useApi(getKpis, { refreshMs });
  const infrastructure = useApi(getInfrastructure, { refreshMs });
  const agent = useApi(getAgentStatus, { refreshMs });
  const cpu = useApi(getCpuMetrics, { refreshMs });
  const workload = useApi(getWorkloadMetrics, { refreshMs });
  const scaling = useApi(() => getScalingActivity({ limit: 8 }), { refreshMs });
  const activities = useApi(() => getActivities({ limit: 8 }), { refreshMs });

  const all = [kpis, infrastructure, agent, cpu, workload, scaling, activities];
  const refreshAll = () => all.forEach((request) => request.refetch({ silent: true }));

  return (
    <>
      <PageHeader
        title="Overview"
        description="Live view of the cluster while the PPO agent decides when to add or remove servers."
        actions={
          <RefreshControl
            updatedAt={kpis.updatedAt}
            refreshing={all.some((r) => r.refreshing)}
            intervalSec={settings.refreshIntervalSec}
            onRefresh={refreshAll}
          />
        }
      />
      <LiveKubernetesMetrics />

      <AsyncBoundary
        request={kpis}
        skeleton={<KpiGridSkeleton />}
        empty={{ icon: 'chart', title: 'No metrics yet', description: 'Key metrics appear once the simulator starts reporting.' }}
      >
        {(items) => (
          <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((metric, index) => (
              <MetricCard key={metric.id} metric={metric} index={index} />
            ))}
          </section>
        )}
      </AsyncBoundary>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <InfrastructureOverview request={infrastructure} className="xl:col-span-2" />
        <PPOAgentStatus request={agent} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CpuUtilizationChart request={cpu} />
        <WorkloadChart request={workload} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ScalingActivity request={scaling} className="xl:col-span-2" />
        <ActivityFeed request={activities} />
      </div>
    </>
  );
}
