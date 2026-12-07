const integerFormat = new Intl.NumberFormat('en-US');

export function formatValue(value, format = 'integer', decimals) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  const n = Number(value);
  switch (format) {
    case 'percent':
    case 'decimal':
      return n.toFixed(decimals ?? 1);
    case 'currency':
      return `$${n.toFixed(decimals ?? 2)}`;
    default:
      return integerFormat.format(Math.round(n));
  }
}

export function formatDelta(delta) {
  if (!delta || delta.value === null || delta.value === undefined) return null;
  const v = Number(delta.value);
  const sign = v > 0 ? '+' : v < 0 ? '−' : '';
  const abs = Math.abs(v);
  return `${sign}${delta.type === 'percent' ? `${abs.toFixed(1)}%` : integerFormat.format(abs)}`;
}

export function formatClock(input) {
  const d = input instanceof Date ? input : new Date(input);
  return d.toLocaleTimeString('en-GB', { hour12: false });
}

export function formatDateLong(date) {
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export function timeAgo(input, now = Date.now()) {
  const seconds = Math.max(0, Math.round((now - new Date(input).getTime()) / 1000));
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

export function formatUptime(totalMinutes) {
  if (!totalMinutes || totalMinutes < 1) return '< 1 min';
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}

export const toPercent = (fraction) => `${Math.round(fraction * 100)}%`;
