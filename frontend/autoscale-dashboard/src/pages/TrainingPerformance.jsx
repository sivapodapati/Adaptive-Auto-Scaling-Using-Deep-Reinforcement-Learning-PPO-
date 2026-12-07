import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

import { getTrainingHistory } from '../services/api';

export default function TrainingPerformance() {
  const [trainingData, setTrainingData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadTrainingHistory() {
      try {
        const data = await getTrainingHistory();
        setTrainingData(data);
      } catch (err) {
        setError('Unable to load PPO training history. Check backend connection.');
      } finally {
        setLoading(false);
      }
    }

    loadTrainingHistory();
  }, []);

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500">
        Loading PPO training performance...
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-6 rounded-xl bg-red-50 p-5 text-red-600">
        {error}
      </div>
    );
  }

  const episodes = trainingData?.episodes || [];

  const rewards = episodes.map((item) => item.reward);

  const averageReward = rewards.length
    ? rewards.reduce((sum, value) => sum + value, 0) / rewards.length
    : 0;

  const bestReward = rewards.length
    ? Math.max(...rewards)
    : 0;

  const chartData = episodes.map((item) => ({
    episode: item.episode,
    reward: item.reward,
    length: item.length,
    timesteps: item.timesteps,
  }));

  const cards = [
    {
      title: 'Total Episodes',
      value: trainingData.total_episodes,
      subtitle: 'Completed training episodes',
    },
    {
      title: 'Total Timesteps',
      value: Number(trainingData.total_timesteps).toLocaleString(),
      subtitle: 'Training interactions',
    },
    {
      title: 'Average Reward',
      value: averageReward.toFixed(2),
      subtitle: 'Across completed episodes',
    },
    {
      title: 'Best Episode Reward',
      value: bestReward.toFixed(2),
      subtitle: 'Highest recorded reward',
    },
  ];

  return (
    <div className="space-y-6 p-6">

      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          PPO Training Performance
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Training history and episode-wise performance analysis
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">{card.title}</p>

            <h2 className="mt-3 text-2xl font-bold text-gray-900">
              {card.value}
            </h2>

            <p className="mt-2 text-xs text-gray-400">
              {card.subtitle}
            </p>
          </div>
        ))}
      </div>

      {/* Reward Chart */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-1 text-lg font-semibold text-gray-900">
          Episode-wise Reward
        </h2>

        <p className="mb-5 text-sm text-gray-500">
          PPO agent reward across training episodes
        </p>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="episode"
                label={{
                  value: 'Episode',
                  position: 'insideBottom',
                  offset: -5,
                }}
              />
              <YAxis />
              <Tooltip />
              <Legend />

              <Line
                type="monotone"
                dataKey="reward"
                name="Episode Reward"
                stroke="#2563eb"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Episode Length Chart */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-1 text-lg font-semibold text-gray-900">
          Episode Length Analysis
        </h2>

        <p className="mb-5 text-sm text-gray-500">
          Number of environment steps completed per episode
        </p>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="episode" />
              <YAxis />
              <Tooltip />
              <Legend />

              <Line
                type="monotone"
                dataKey="length"
                name="Episode Length"
                stroke="#16a34a"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}