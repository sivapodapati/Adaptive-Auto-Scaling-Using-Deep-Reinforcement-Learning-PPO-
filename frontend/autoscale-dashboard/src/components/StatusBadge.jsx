import { TONES } from '../utils/tones';

export default function StatusBadge({ tone = 'neutral', children, dot = true, pulse = false, className = '' }) {
  const t = TONES[tone] ?? TONES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${t.bg} ${t.text} ${t.ring} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${t.dot} ${pulse ? 'animate-pulse-dot' : ''}`} aria-hidden />}
      {children}
    </span>
  );
}
