import React from 'react';
import { Award, Clock, Cpu, DollarSign, GitCompareArrows, Layers, ShieldAlert } from 'lucide-react';
import useAsyncData from '../hooks/useAsyncData';
import { getComparisonData } from '../services/analyticsService';
import { ChartCard, ComparisonBarChart } from '../components/charts';
import { DataTable, ErrorState, ImprovementBadge, LoadingState, PageHeader } from '../components/ui';
import { COLORS } from '../constants';
import { formatMetricValue, formatNumber } from '../utils';

const SERIES = [
  { key: 'ppo', name: 'PPO Agent', color: COLORS.ppo },
  { key: 'threshold', name: 'Threshold', color: COLORS.threshold },
];

const CARD_METRICS = [
  { key: 'total_cost', icon: DollarSign },
  { key: 'avg_response_time', icon: Clock },
  { key: 'avg_cpu_utilization', icon: Cpu },
  { key: 'sla_violations', icon: ShieldAlert },
];

const SINGLE_BAR_CHARTS = [
  { key: 'total_cost', title: 'Total Infrastructure Cost', unit: '', fmt: (v) => `$${formatNumber(v, 2)}` },
  { key: 'avg_response_time', title: 'Average Response Time', unit: ' ms', fmt: (v) => `${formatNumber(v, 1)} ms` },
  { key: 'avg_cpu_utilization', title: 'Average CPU Utilization', unit: '%', fmt: (v) => `${formatNumber(v, 1)}%` },
  { key: 'sla_violations', title: 'SLA Violations', unit: '', fmt: (v) => formatNumber(v) },
];

function SummaryCard({ metric, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{metric.label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Icon size={16} />
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS.ppo }} /> PPO
          </p>
          <p className="text-xl font-semibold tabular-nums text-slate-900">{formatMetricValue(metric, metric.ppo)}</p>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS.threshold }} /> Threshold
          </p>
          <p className="text-xl font-semibold tabular-nums text-slate-900">{formatMetricValue(metric, metric.threshold)}</p>
        </div>
      </div>
      <div className="mt-3">
        <ImprovementBadge improvement={metric.improvement} />
        {metric.direction === 'target' && <span className="ml-2 text-[11px] text-slate-400">target {metric.target}%</span>}
      </div>
    </div>
  );
}

const TABLE_COLUMNS = [
  { key: 'label', header: 'Metric', render: (m) => <span className="font-medium text-slate-900">{m.label}</span> },
  { key: 'ppo', header: 'PPO Agent', align: 'right', render: (m) => formatMetricValue(m, m.ppo) },
  { key: 'threshold', header: 'Threshold', align: 'right', render: (m) => formatMetricValue(m, m.threshold) },
  {
    key: 'diff',
    header: 'Difference',
    align: 'right',
    render: (m) => `${m.improvement.diff > 0 ? '+' : ''}${formatNumber(m.improvement.diff, m.decimals ?? 0)}${m.suffix ?? ''}`,
  },
  { key: 'improvement', header: 'PPO vs Threshold', align: 'center', render: (m) => <ImprovementBadge improvement={m.improvement} /> },
];

export default function Comparison() {
  const { data, loading, error, refetch } = useAsyncData(getComparisonData);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={GitCompareArrows}
        title="PPO vs Threshold Comparison"
        subtitle="Side-by-side evaluation of the learned policy against the rule-based autoscaler"
      />

      {loading && !data && <LoadingState />}
      {error && <ErrorState error={error} onRetry={refetch} />}

      {data && (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
            <Award size={18} className="text-indigo-600" />
            <span>
              PPO outperforms the threshold autoscaler on{' '}
              <strong>
                {data.wins} of {data.totalScored}
              </strong>{' '}
              scored metrics over {formatNumber(data.steps)} evaluation steps.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {CARD_METRICS.map(({ key, icon }) => (
              <SummaryCard key={key} metric={data.byKey[key]} icon={icon} />
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {SINGLE_BAR_CHARTS.map(({ key, title, unit, fmt }) => {
              const m = data.byKey[key];
              return (
                <ChartCard key={key} title={title} subtitle={m.direction === 'target' ? `Target: ${m.target}%` : 'Lower is better'}>
                  <ComparisonBarChart
                    data={[{ name: 'Result', ppo: m.ppo, threshold: m.threshold }]}
                    series={SERIES}
                    unit={unit}
                    valueFormatter={fmt}
                    height={220}
                  />
                </ChartCard>
              );
            })}
          </div>

          <ChartCard title="Scaling Actions" subtitle="How often each autoscaler scaled up, scaled down or held steady" icon={Layers}>
            <ComparisonBarChart
              data={['scale_up_actions', 'scale_down_actions', 'maintain_actions'].map((k) => ({
                name: data.byKey[k].label.replace(' Actions', ''),
                ppo: data.byKey[k].ppo,
                threshold: data.byKey[k].threshold,
              }))}
              series={SERIES}
              height={260}
              valueFormatter={(v) => formatNumber(v)}
            />
          </ChartCard>

          <ChartCard title="Detailed Comparison" subtitle="Action counts are informational only; CPU is scored by distance from the 65% target">
            <DataTable columns={TABLE_COLUMNS} rows={data.metrics} rowKey="key" caption="PPO versus threshold autoscaler metrics" />
          </ChartCard>
        </>
      )}
    </div>
  );
}
