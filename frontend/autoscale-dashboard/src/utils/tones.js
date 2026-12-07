// Full class names are listed so Tailwind can detect them at build time.
export const TONES = {
  ok: { text: 'text-ok', bg: 'bg-ok/10', ring: 'ring-ok/25', dot: 'bg-ok', hex: '#34d399' },
  warn: { text: 'text-warn', bg: 'bg-warn/10', ring: 'ring-warn/25', dot: 'bg-warn', hex: '#fbbf24' },
  bad: { text: 'text-bad', bg: 'bg-bad/10', ring: 'ring-bad/25', dot: 'bg-bad', hex: '#f87171' },
  info: { text: 'text-accent-blue', bg: 'bg-accent-blue/10', ring: 'ring-accent-blue/25', dot: 'bg-accent-blue', hex: '#3b82f6' },
  neutral: { text: 'text-ink-300', bg: 'bg-navy-700/60', ring: 'ring-navy-600', dot: 'bg-ink-500', hex: '#7084ab' },
};

export const SEVERITY_TONE = {
  info: 'info',
  success: 'ok',
  warning: 'warn',
  critical: 'bad',
  ok: 'ok',
  warn: 'warn',
  bad: 'bad',
  neutral: 'neutral',
};

export const STATUS_TONE = { ok: 'ok', warn: 'warn', critical: 'bad' };

export const COLORS = {
  blue: '#3b82f6',
  cyan: '#22d3ee',
  violet: '#a78bfa',
  ok: '#34d399',
  warn: '#fbbf24',
  bad: '#f87171',
  grid: '#16294d',
  axis: '#7084ab',
};

// polarity: "up-good" | "up-bad" | "neutral"
export function deltaTone(value, polarity = 'neutral') {
  if (!value || polarity === 'neutral') return 'neutral';
  const rising = value > 0;
  if (polarity === 'up-good') return rising ? 'ok' : 'bad';
  return rising ? 'bad' : 'ok';
}
