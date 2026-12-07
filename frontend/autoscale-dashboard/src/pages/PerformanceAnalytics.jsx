import { useApi } from '../hooks/useApi';
import { getPerformanceAnalytics } from '../services/api';
import AsyncBoundary from '../components/AsyncBoundary';
import ChartPanel from '../components/ChartPanel';
import MetricCard from '../components/MetricCard';
import PageHeader from '../components/PageHeader';
import { KpiGridSkeleton } from '../components/Skeleton';
import { COLORS } from '../utils/tones';

const ms = (v) => `${Math.round(v)} ms`;

export default function PerformanceAnalytics() {
  const analytics = useApi(getPerformanceAnalytics);
  const rangeLabel = analytics.data?.meta.rangeLabel;

  return (
    <>
      <PageHeader
        title="Performance Analytics"
        description={`How the PPO-controlled cluster performed on response time, cost and SLA${rangeLabel ? ` · ${rangeLabel.toLowerCase()}` : ''}.`}
      />

      <AsyncBoundary
        request={analytics}
        skeleton={<KpiGridSkeleton count={4} />}
        isEmpty={(d) => d.summary.length === 0}
        empty={{ icon: 'chart', title: 'No analytics yet', description: 'Summary metrics appear after the first full hour of data.' }}
      >
        {(d) => (
          <section aria-label="Summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {d.summary.map((m, i) => <MetricCard key={m.id} metric={m} index={i} />)}
          </section>
        )}
      </AsyncBoundary>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <ChartPanel
          className="xl:col-span-2"
          title="Response time"
          description="Median and 95th percentile per hour"
          request={analytics}
          series={[
            { key: 'p50', name: 'p50', color: COLORS.cyan, type: 'line', formatter: ms },
            { key: 'p95', name: 'p95', color: COLORS.blue, type: 'line', formatter: ms },
          ]}
          getReferenceLines={(d) => [{ y: d.meta.slaMs, label: `SLA ${d.meta.slaMs} ms`, color: COLORS.bad }]}
          yTickFormatter={(v) => `${v}`}
        />
        <ChartPanel
          title="SLA violations"
          description="Slow responses per hour"
          request={analytics}
          series={[{ key: 'violations', name: 'Violations', color: COLORS.bad, type: 'bar', formatter: (v) => `${v}` }]}
        />
        <ChartPanel
          className="xl:col-span-2"
          title="Infrastructure cost"
          description="Estimated spend per hour"
          request={analytics}
          series={[{ key: 'cost', name: 'Cost', color: COLORS.blue, formatter: (v) => `$${Number(v).toFixed(2)}/hr` }]}
          yTickFormatter={(v) => `$${v}`}
        />
        <ChartPanel
          title="CPU utilization"
          description="Hourly average"
          request={analytics}
          series={[{ key: 'cpu', name: 'CPU', color: COLORS.cyan, formatter: (v) => `${Number(v).toFixed(1)}%` }]}
          yDomain={[0, 100]}
          yTickFormatter={(v) => `${v}%`}
          getReferenceLines={(d) => [{ y: d.meta.targetCpu, label: `Target ${d.meta.targetCpu}%`, color: COLORS.blue }]}
        />
      </div>
    </>
  );
}
