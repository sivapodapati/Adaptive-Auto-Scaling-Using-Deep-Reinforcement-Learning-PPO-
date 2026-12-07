
import { useState } from 'react';
import { Play, RefreshCw } from 'lucide-react';
import { runPpoSimulation } from '../services/api';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  ComposedChart,
  Bar,
} from 'recharts';

const ACTION_COLORS = ['#f87171', '#22d3ee', '#34d399'];

const CHART_TOOLTIP = {
  backgroundColor: '#0f172a',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#fff',
};

export default function SimulationRun() {
  const [steps, setSteps] = useState(100);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRun = async () => {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const data = await runPpoSimulation(steps);
      setResult(data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        'Simulation failed'
      );
    } finally {
      setLoading(false);
    }
  };

  const history = result?.history || [];

  // Action distribution from backend.
  const actionDistribution = result
    ? [
        {
          name: 'Scale Down',
          value: result.action_distribution?.scale_down?.count ?? 0,
        },
        {
          name: 'Maintain',
          value: result.action_distribution?.maintain?.count ?? 0,
        },
        {
          name: 'Scale Up',
          value: result.action_distribution?.scale_up?.count ?? 0,
        },
      ]
    : [];

  const metrics = result
    ? [
        ['Total Steps', result.total_steps],
        ['Total Reward', result.total_reward],
        ['Total Cost', result.total_cost],
        ['SLA Violations', result.sla_violations],
        ['Average CPU', `${result.average_cpu}%`],
        ['Average Response Time', `${result.average_response_time}s`],
      ]
    : [];

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">
          PPO Simulation & Decision Analysis
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Analyze intelligent auto-scaling decisions made by the trained PPO agent.
        </p>
      </div>

      {/* Simulation Controls */}
      <div className="rounded-xl border border-white/10 bg-slate-900 p-6">

        <label className="mb-2 block text-sm text-slate-300">
          Simulation Steps
        </label>

        <input
          type="number"
          min="1"
          max="1000"
          value={steps}
          onChange={(e) => setSteps(Number(e.target.value))}
          className="mb-4 w-full rounded-lg border border-white/10 bg-slate-800 p-3 text-white"
        />

        <button
          onClick={handleRun}
          disabled={loading || steps < 1 || steps > 1000}
          className="flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 disabled:opacity-50"
        >
          {loading ? (
            <RefreshCw className="animate-spin" size={18} />
          ) : (
            <Play size={18} />
          )}

          {loading ? 'Running Simulation...' : 'Run PPO Simulation'}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-300">
          {error}
        </div>
      )}

      {/* Simulation Results */}
      {result && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

            {metrics.map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-white/10 bg-slate-900 p-5"
              >
                <p className="text-sm text-slate-400">
                  {label}
                </p>

                <h2 className="mt-3 text-2xl font-bold text-white">
                  {value}
                </h2>
              </div>
            ))}

          </div>

          {/* Action Distribution and CPU */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

            {/* Action Distribution */}
            <div className="rounded-xl border border-white/10 bg-slate-900 p-5">

              <h2 className="mb-2 text-lg font-semibold text-white">
                PPO Action Distribution
              </h2>

              <p className="mb-4 text-sm text-slate-400">
                Distribution of scaling decisions made by the PPO agent.
              </p>

              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={actionDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    innerRadius={55}
                    paddingAngle={4}
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(1)}%`
                    }
                  >
                    {actionDistribution.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={ACTION_COLORS[index]}
                      />
                    ))}
                  </Pie>

                  <Tooltip contentStyle={CHART_TOOLTIP} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>

              <div className="grid grid-cols-3 gap-2 text-center">
                {actionDistribution.map((item, index) => (
                  <div key={item.name}>
                    <p
                      className="text-xl font-bold"
                      style={{ color: ACTION_COLORS[index] }}
                    >
                      {item.value}
                    </p>
                    <p className="text-xs text-slate-400">
                      {item.name}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* CPU Utilization */}
            <div className="rounded-xl border border-white/10 bg-slate-900 p-5">

              <h2 className="mb-2 text-lg font-semibold text-white">
                CPU Utilization Analysis
              </h2>

              <p className="mb-4 text-sm text-slate-400">
                CPU utilization across simulation steps.
              </p>

              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

                  <XAxis dataKey="step" stroke="#94a3b8" />

                  <YAxis
                    stroke="#94a3b8"
                    domain={[0, 100]}
                  />

                  <Tooltip contentStyle={CHART_TOOLTIP} />
                  <Legend />

                  <Area
                    type="monotone"
                    dataKey="cpu"
                    name="CPU Utilization (%)"
                    stroke="#22d3ee"
                    fill="#22d3ee"
                    fillOpacity={0.15}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

          </div>

          {/* Server Scaling History */}
          <div className="rounded-xl border border-white/10 bg-slate-900 p-5">

            <h2 className="mb-2 text-lg font-semibold text-white">
              Server Scaling History
            </h2>

            <p className="mb-4 text-sm text-slate-400">
              Changes in active server count during simulation.
            </p>

            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

                <XAxis dataKey="step" stroke="#94a3b8" />

                <YAxis
                  stroke="#94a3b8"
                  domain={[1, 10]}
                />

                <Tooltip contentStyle={CHART_TOOLTIP} />
                <Legend />

                <Line
                  type="stepAfter"
                  dataKey="servers"
                  name="Active Servers"
                  stroke="#a78bfa"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Workload vs Scaling */}
          <div className="rounded-xl border border-white/10 bg-slate-900 p-5">

            <h2 className="mb-2 text-lg font-semibold text-white">
              Workload vs Server Scaling
            </h2>

            <p className="mb-4 text-sm text-slate-400">
              Relationship between incoming workload and server allocation.
            </p>

            <ResponsiveContainer width="100%" height={320}>
              <ComposedChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

                <XAxis dataKey="step" stroke="#94a3b8" />

                <YAxis
                  yAxisId="left"
                  stroke="#fbbf24"
                  label={{
                    value: 'Workload',
                    angle: -90,
                    position: 'insideLeft',
                    fill: '#fbbf24',
                  }}
                />

                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#a78bfa"
                  domain={[1, 10]}
                  label={{
                    value: 'Servers',
                    angle: 90,
                    position: 'insideRight',
                    fill: '#a78bfa',
                  }}
                />

                <Tooltip contentStyle={CHART_TOOLTIP} />
                <Legend />

                <Bar
                  yAxisId="left"
                  dataKey="incoming_workload"
                  name="Incoming Workload"
                  fill="#fbbf24"
                  fillOpacity={0.45}
                />

                <Line
                  yAxisId="right"
                  type="stepAfter"
                  dataKey="servers"
                  name="Active Servers"
                  stroke="#a78bfa"
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Response Time Chart */}
          <div className="rounded-xl border border-white/10 bg-slate-900 p-5">

            <h2 className="mb-2 text-lg font-semibold text-white">
              Response Time Analysis
            </h2>

            <p className="mb-4 text-sm text-slate-400">
              Response time observed during each simulation step.
            </p>

            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

                <XAxis dataKey="step" stroke="#94a3b8" />

                <YAxis stroke="#94a3b8" />

                <Tooltip contentStyle={CHART_TOOLTIP} />
                <Legend />

                <Line
                  type="monotone"
                  dataKey="response_time"
                  name="Response Time (s)"
                  stroke="#34d399"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* PPO Decision Timeline */}
          <div className="rounded-xl border border-white/10 bg-slate-900 p-5">

            <h2 className="mb-2 text-lg font-semibold text-white">
              PPO Decision Timeline
            </h2>

            <p className="mb-4 text-sm text-slate-400">
              Step-by-step decisions taken by the PPO agent.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">

                <thead className="text-slate-400">
                  <tr>
                    <th className="p-3">Step</th>
                    <th className="p-3">Workload</th>
                    <th className="p-3">Servers</th>
                    <th className="p-3">CPU %</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Response Time</th>
                    <th className="p-3">Reward</th>
                    <th className="p-3">SLA</th>
                  </tr>
                </thead>

                <tbody className="text-slate-200">
                  {history.map((item) => (
                    <tr
                      key={item.step}
                      className="border-t border-white/5 hover:bg-white/5"
                    >
                      <td className="p-3">{item.step}</td>

                      <td className="p-3">
                        {item.incoming_workload}
                      </td>

                      <td className="p-3">{item.servers}</td>

                      <td className="p-3">{item.cpu}%</td>

                      <td className="p-3">
                        <span
                          className={
                            'rounded-md px-2 py-1 text-xs font-semibold ' +
                            (item.action === 0
                              ? 'bg-red-500/15 text-red-400'
                              : item.action === 1
                                ? 'bg-cyan-500/15 text-cyan-400'
                                : 'bg-emerald-500/15 text-emerald-400')
                          }
                        >
                          {item.action_label ||
                            (item.action === 0
                              ? 'Scale Down'
                              : item.action === 1
                                ? 'Maintain'
                                : 'Scale Up')}
                        </span>
                      </td>

                      <td className="p-3">
                        {item.response_time}s
                      </td>

                      <td className="p-3">{item.reward}</td>

                      <td className="p-3">
                        {item.sla_violation ? (
                          <span className="text-red-400">Violation</span>
                        ) : (
                          <span className="text-emerald-400">Normal</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          </div>

        </>
      )}

    </div>
  );
}

