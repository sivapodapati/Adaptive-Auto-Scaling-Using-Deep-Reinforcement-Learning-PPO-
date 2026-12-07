import { FlaskConical } from 'lucide-react';
import { getMockScenario, isMockMode } from '../services/api';

export default function MockBadge() {
  if (!isMockMode) return null;
  const scenario = getMockScenario();
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border border-navy-600 bg-navy-800 px-2 py-1 text-xs text-ink-300"
      title="This page is showing structured mock data from src/data/mockData.js"
    >
      <FlaskConical className="h-3.5 w-3.5 text-accent-cyan" aria-hidden />
      Mock data{scenario ? ` · ${scenario}` : ''}
    </span>
  );
}
