import React, { useState } from 'react';
import { Activity, BarChart3, Clock, Cpu, DollarSign, Server, ShieldAlert } from 'lucide-react';
import useAsyncData from '../hooks/useAsyncData';
import { getPerformanceAnalytics } from '../services/analyticsService';
import { ChartCard, TimeSeriesChart } from '../components/charts';
import { ErrorState, LoadingState, PageHeader, SegmentedControl, StatCard } from '../components/ui';
import { COLORS, CONTROLLERS, SLA_RESPONSE_TIME_MS } from '../constants';
import { formatNumber } from '../utils';

const RANGE_OPTIONS = [
  { value: '6h', label: '6 h' },
  { value: '12h', label: '12 h' },
  { value: '24h', label: '24 h' },
];

const CONTROLLER_OPTIONS = [
  { value: 'both', label: 'Both' },
  { value: 'ppo', label: 'PPO' },
  { value: 'threshold', label: 'Threshold' },
];

// Builds one series per visible controller, e.g. ('both', 'Cpu') -> ppoCpu + thresholdCpu.
function controllerSeries(controller, suffix, extra = {}) {
  return Object.values(CONTROLLERS)
    .filter((c) => controller === 'both' || controller === c.id)
    .map((c) => ({
      key: `${c.id}${suffix}`,
      name: c.name,
      color: c.color,
      dashed: c.id === 'threshold',
      ...extra,
    }));
}

export default function Analytics() {
  const [range, setRange] = useState('24h');
  const [controller, setController] = useState('both');
  const { data, loading, error, refetch } = useAsyncData(() => getPerformanceAnalytics({ range }), [range]);

  const primary = controller === 'threshold' ? 'threshold' : 'ppo';
  const other = primary === 'ppo' ? 'threshold' : 'ppo';
  const kpi = data?.kpis[primary];
  const otherKpi = data?.kpis[other];
  const showCompare = controller === 'both';
  const hint = (fmt) => (showCompare ? `${CONTROLLERS[other].name}: ${fmt}` : `${CONTROLLERS[primary].name} only`);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BarChart3}
        title="Performance Analytics"
        subtitle="Infrastructure behaviour under the PPO agent and the threshold autoscaler"
        actions={
          <>
            <SegmentedControl label="Autoscaler" options={CONTROLLER_OPTIONS} value={controller} onChange={setController} />
            <SegmentedControl label="Time range" options={RANGE_OPTIONS} value={range} onChange={setRange} />
          </>
        }
      />

      {loading && !data && <LoadingState />}
      {error && <ErrorState error={error} onRetry={refetch} />}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Avg CPU" value={`${kpi.avgCpu}%`} hint={hint(`${otherKpi.avgCpu}%`)} icon={Cpu} accent="sky" />
            <StatCard label="Peak Requests" value={`${formatNumber(kpi.peakRequests)}/s`} hint="Shared workload" icon={Activity} accent="violet" />
            <StatCard label="Avg Response" value={`${kpi.avgResponseTime} ms`} hint={hint(`${otherKpi.avgResponseTime} ms`)} icon={Clock} accent="rose" />
            <StatCard label="Avg Servers" value={kpi.avgServers} hint={hint(otherKpi.avgServers)} icon={Server} accent="emerald" />
            <StatCard label="Total Cost" value={`$${formatNumber(kpi.totalCost, 2)}`} hint={hint(`$${formatNumber(otherKpi.totalCost, 2)}`)} icon={DollarSign} accent="orange" />
            <StatCard label="SLA Violations" value={formatNumber(kpi.slaViolations)} hint={hint(formatNumber(otherKpi.slaViolations))} icon={ShieldAlert} accent="rose" />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <ChartCard title="CPU Utilization Over Time" subtitle="Average CPU across the server fleet" icon={Cpu}>
              <TimeSeriesChart
                data={data.series}
                series={controllerSeries(controller, 'Cpu')}
                unit="%"
                yDomain={[0, 100]}
                referenceLines={[{ y: 80, label: 'Scale-up trigger (80%)', color: COLORS.threshold }]}
              />
            </ChartCard>

            <ChartCard title="Incoming Requests Over Time" subtitle="Requests per second hitting the service" icon={Activity}>
              <TimeSeriesChart
                data={data.series}
                series={[{ key: 'requests', name: 'Requests/s', color: COLORS.requests, type: 'area' }]}
                unit=" req/s"
                valueFormatter={(v) => `${formatNumber(v)} req/s`}
              />
            </ChartCard>

            <ChartCard title="Response Time Trends" subtitle={`SLA limit: ${SLA_RESPONSE_TIME_MS} ms`} icon={Clock}>
              <TimeSeriesChart
                data={data.series}
                series={controllerSeries(controller, 'ResponseTime')}
                unit=" ms"
                referenceLines={[{ y: SLA_RESPONSE_TIME_MS, label: `SLA ${SLA_RESPONSE_TIME_MS} ms`, color: COLORS.sla }]}
              />
            </ChartCard>

            <ChartCard title="Server Count Trends" subtitle="Active servers over time" icon={Server}>
              <TimeSeriesChart
                data={data.series}
                series={controllerSeries(controller, 'Servers', { curve: 'stepAfter' })}
                yDomain={[0, 'dataMax + 2']}
                valueFormatter={(v) => `${v} servers`}
              />
            </ChartCard>

            <ChartCard title="Infrastructure Cost Trends" subtitle="Cumulative spend (USD)" icon={DollarSign}>
              <TimeSeriesChart
                data={data.series}
                series={controllerSeries(controller, 'CumCost')}
                yWidth={56}
                yTickFormatter={(v) => `$${v}`}
                valueFormatter={(v) => `$${formatNumber(v, 2)}`}
              />
            </ChartCard>

            <ChartCard title="SLA Violation Trends" subtitle="Cumulative steps above the response-time limit" icon={ShieldAlert}>
              <TimeSeriesChart
                data={data.series}
                series={controllerSeries(controller, 'CumSla')}
                valueFormatter={(v) => `${formatNumber(v)} violations`}
              />
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
