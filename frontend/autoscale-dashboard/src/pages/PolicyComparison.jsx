import { GitCompare } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { getComparisonSummary } from '../services/api';

import AsyncBoundary from '../components/AsyncBoundary';
import DataTable from '../components/DataTable';
import PageHeader from '../components/PageHeader';
import Panel from '../components/Panel';
import { ListSkeleton, ChartSkeleton } from '../components/Skeleton';
import StatusBadge from '../components/StatusBadge';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

const METRIC_CONFIG = [
  {
    key: 'Total Cost',
    label: 'Total Cost',
    unit: '',
    lowerIsBetter: true,
    decimals: 2,
  },
  {
    key: 'Avg Response Time',
    label: 'Average Response Time',
    unit: 's',
    lowerIsBetter: true,
    decimals: 2,
  },
  {
    key: 'Avg CPU Utilization (%)',
    label: 'Average CPU Utilization',
    unit: '%',
    lowerIsBetter: null,
    decimals: 2,
  },
  {
    key: 'SLA Violations',
    label: 'SLA Violations',
    unit: '',
    lowerIsBetter: true,
    decimals: 0,
  },
];

function formatMetric(value, decimals, unit = '') {
  if (!Number.isFinite(value)) return 'N/A';

  return `${value.toFixed(decimals)}${unit ? ` ${unit}` : ''}`;
}

function prepareMetrics(summary) {
  const ppo = summary.find((item) => item.Method === 'PPO');
  const threshold = summary.find((item) => item.Method === 'Threshold');

  if (!ppo || !threshold) {
    throw new Error('PPO or Threshold comparison data is missing.');
  }

  return METRIC_CONFIG.map((metric) => ({
    ...metric,
    ppo: Number(ppo[metric.key]),
    threshold: Number(threshold[metric.key]),
  }));
}

function getWinner(metric) {
  if (metric.lowerIsBetter === null) return 'Context';

  if (metric.ppo === metric.threshold) return 'Equal';

  const ppoBetter = metric.lowerIsBetter
    ? metric.ppo < metric.threshold
    : metric.ppo > metric.threshold;

  return ppoBetter ? 'PPO' : 'Threshold';
}

function ComparisonTable({ metrics }) {
  const columns = [
    {
      key: 'label',
      header: 'Metric',
      render: (m) => (
        <span className="font-medium text-ink-100">{m.label}</span>
      ),
    },
    {
      key: 'ppo',
      header: 'PPO',
      align: 'right',
      render: (m) => (
        <span className="tabular-nums">
          {formatMetric(m.ppo, m.decimals, m.unit)}
        </span>
      ),
    },
    {
      key: 'threshold',
      header: 'Threshold',
      align: 'right',
      render: (m) => (
        <span className="tabular-nums">
          {formatMetric(m.threshold, m.decimals, m.unit)}
        </span>
      ),
    },
    {
      key: 'winner',
      header: 'Comparison',
      render: (m) => {
        const winner = getWinner(m);

        if (winner === 'PPO') {
          return <StatusBadge tone="ok">PPO</StatusBadge>;
        }

        if (winner === 'Threshold') {
          return <StatusBadge tone="warn">Threshold</StatusBadge>;
        }

        if (winner === 'Equal') {
          return <StatusBadge tone="neutral">Equal</StatusBadge>;
        }

        return <StatusBadge tone="neutral">Context only</StatusBadge>;
      },
    },
  ];

  return (
    <DataTable
      caption="Actual PPO versus Threshold metrics"
      columns={columns}
      rows={metrics}
      minWidth={620}
    />
  );
}

function ComparisonCharts({ metrics }) {
  const chartData = metrics.map((metric) => ({
    metric: metric.label,
    PPO: metric.ppo,
    Threshold: metric.threshold,
    unit: metric.unit,
    decimals: metric.decimals,
  }));

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      {chartData.map((item) => (
        <div
          key={item.metric}
          className="rounded-xl border border-white/10 bg-slate-900 p-5"
        >
          <h3 className="mb-5 text-base font-semibold text-white">
            {item.metric}
          </h3>

          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={[item]}
              margin={{ top: 10, right: 15, left: 5, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

              <XAxis dataKey="metric" stroke="#94a3b8" tick={false} />

              <YAxis
                stroke="#94a3b8"
                tickFormatter={(value) =>
                  Number(value).toFixed(item.decimals)
                }
              />

              <Tooltip
                formatter={(value, name) => [
                  formatMetric(Number(value), item.decimals, item.unit),
                  name,
                ]}
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />

              <Legend />

              <Bar dataKey="PPO" fill="#22d3ee" radius={[5, 5, 0, 0]} />

              <Bar
                dataKey="Threshold"
                fill="#a78bfa"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ))}
    </div>
  );
}

export default function PolicyComparison() {
  const comparison = useApi(getComparisonSummary);

  return (
    <>
      <PageHeader
        title="PPO vs Threshold"
        description="Comparison of the trained PPO agent against a traditional threshold-based autoscaler using experimental results."
      />

      <Panel
        title="Performance Comparison"
        description="Actual experimental results from the comparison CSV."
        icon={GitCompare}
      >
        <AsyncBoundary
          request={comparison}
          skeleton={<ListSkeleton rows={5} />}
          isEmpty={(data) => !data.summary || data.summary.length === 0}
          empty={{
            icon: 'comparison',
            title: 'No comparison data available',
            description:
              'Run the comparison experiment and generate the CSV files.',
          }}
        >
          {(data) => {
            const metrics = prepareMetrics(data.summary);

            const ppoWins = metrics.filter(
              (metric) => getWinner(metric) === 'PPO'
            ).length;

            return (
              <>
                <p className="mb-4 text-sm text-ink-300">
                  PPO performs better on{' '}
                  <span className="font-semibold text-accent-cyan">
                    {ppoWins} of {metrics.length}
                  </span>{' '}
                  evaluated metrics, excluding CPU utilization from winner
                  scoring.
                </p>

                <ComparisonTable metrics={metrics} />
              </>
            );
          }}
        </AsyncBoundary>
      </Panel>

      <Panel
        title="Metric-wise Comparison Charts"
        description="Actual average values of PPO and Threshold autoscalers."
      >
        <AsyncBoundary
          request={comparison}
          skeleton={<ChartSkeleton height={280} />}
          isEmpty={(data) => !data.summary || data.summary.length === 0}
          empty={{
            icon: 'chart',
            title: 'No chart data available',
            description: 'Comparison results will appear here.',
          }}
        >
          {(data) => (
            <ComparisonCharts metrics={prepareMetrics(data.summary)} />
          )}
        </AsyncBoundary>
      </Panel>
    </>
  );
}