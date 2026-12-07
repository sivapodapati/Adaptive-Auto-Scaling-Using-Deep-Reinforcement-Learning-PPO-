import React, { useMemo, useState } from 'react';
import { Award, Brain, Layers, ListChecks, Repeat, Sigma, Target, TrendingUp } from 'lucide-react';
import useAsyncData from '../hooks/useAsyncData';
import { getPPOPerformance } from '../services/analyticsService';
import { ActionDistributionChart, ChartCard, TimeSeriesChart } from '../components/charts';
import { ActionBadge, DataTable, ErrorState, LoadingState, PageHeader, SegmentedControl, StatCard } from '../components/ui';
import { ACTION_META, COLORS } from '../constants';
import { formatNumber } from '../utils';

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'up', label: 'Scale Up' },
  { value: 'maintain', label: 'Maintain' },
  { value: 'down', label: 'Scale Down' },
];

const DECISION_COLUMNS = [
  { key: 'time', header: 'Time' },
  { key: 'requests', header: 'Requests/s', align: 'right', render: (d) => formatNumber(d.requests) },
  { key: 'cpu', header: 'CPU', align: 'right', render: (d) => `${d.cpu}%` },
  { key: 'servers', header: 'Servers', align: 'right' },
  { key: 'responseTime', header: 'Resp. time', align: 'right', render: (d) => `${d.responseTime} ms` },
  { key: 'action', header: 'Agent decision', align: 'center', render: (d) => <ActionBadge action={d.action} /> },
  { key: 'reward', header: 'Reward', align: 'right', render: (d) => d.reward.toFixed(2) },
];

export default function PPOPerformance() {
  const { data, loading, error, refetch } = useAsyncData(getPPOPerformance);
  const [filter, setFilter] = useState('all');

  const decisions = useMemo(() => {
    if (!data) return [];
    const list = filter === 'all' ? data.decisions : data.decisions.filter((d) => d.action === filter);
    return [...list].reverse().slice(0, 100); // newest first, capped for readability
  }, [data, filter]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Brain}
        title="PPO Agent Performance"
        subtitle="Training progress and decision behaviour of the reinforcement-learning autoscaler"
      />

      {loading && !data && <LoadingState />}
      {error && <ErrorState error={error} onRetry={refetch} />}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
            <StatCard label="Training Episodes" value={formatNumber(data.kpis.totalEpisodes)} icon={Repeat} accent="indigo" />
            <StatCard label="Best Episode Reward" value={formatNumber(data.kpis.bestReward, 1)} icon={Award} accent="emerald" />
            <StatCard label="Final Avg Reward" value={formatNumber(data.kpis.finalAvgReward, 1)} hint="10-episode moving average" icon={TrendingUp} accent="sky" />
            <StatCard label="Cumulative Reward" value={formatNumber(data.kpis.cumulativeReward, 0)} hint="Sum over all episodes" icon={Sigma} accent="violet" />
            <StatCard label="Converged At" value={`Ep ${data.kpis.convergedAt}`} hint="Within 5% of final average" icon={Target} accent="orange" />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <ChartCard title="Episode Reward Trend" subtitle="Reward per episode with 10-episode moving average" icon={TrendingUp}>
              <TimeSeriesChart
                data={data.episodes}
                xKey="episode"
                tooltipLabelPrefix="Episode "
                series={[
                  { key: 'reward', name: 'Episode reward', color: '#a5b4fc' },
                  { key: 'movingAvg', name: 'Moving average (10)', color: COLORS.rewardAvg },
                ]}
                yWidth={56}
                showBrush
                height={310}
              />
            </ChartCard>

            <ChartCard title="Cumulative Reward" subtitle="Running total of reward across training" icon={Sigma}>
              <TimeSeriesChart
                data={data.episodes}
                xKey="episode"
                tooltipLabelPrefix="Episode "
                series={[{ key: 'cumulativeReward', name: 'Cumulative reward', color: COLORS.reward, type: 'area' }]}
                yWidth={64}
                height={310}
                valueFormatter={(v) => formatNumber(v, 0)}
              />
            </ChartCard>

            <ChartCard title="Scaling Action Distribution" subtitle="Agent decisions during the evaluation run" icon={Layers}>
              <ActionDistributionChart data={data.actionDistribution} />
            </ChartCard>

            <ChartCard title="Action Mix During Training" subtitle="Share of each action per training phase (%)" icon={Layers}>
              <TimeSeriesChart
                data={data.phases}
                xKey="phase"
                stacked
                unit="%"
                yDomain={[0, 100]}
                series={[
                  { key: 'scale_up', name: ACTION_META.up.label, color: ACTION_META.up.color, type: 'bar' },
                  { key: 'maintain', name: ACTION_META.maintain.label, color: ACTION_META.maintain.color, type: 'bar' },
                  { key: 'scale_down', name: ACTION_META.down.label, color: ACTION_META.down.color, type: 'bar' },
                ]}
                valueFormatter={(v) => `${v}%`}
                height={290}
              />
            </ChartCard>
          </div>

          <ChartCard
            title="Agent Decisions"
            subtitle="Most recent decisions first (max 100 rows)"
            icon={ListChecks}
            actions={<SegmentedControl label="Filter by action" options={FILTER_OPTIONS} value={filter} onChange={setFilter} />}
          >
            <DataTable columns={DECISION_COLUMNS} rows={decisions} rowKey="step" maxHeight={360} caption="PPO agent decisions" />
          </ChartCard>

          <ChartCard title="Training Configuration" subtitle="Hyperparameters used for this agent">
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {data.config.map((c) => (
                <div key={c.label} className="rounded-lg bg-slate-50 px-3 py-2">
                  <dt className="text-xs text-slate-500">{c.label}</dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-900">{c.value}</dd>
                </div>
              ))}
            </dl>
          </ChartCard>
        </>
      )}
    </div>
  );
}
