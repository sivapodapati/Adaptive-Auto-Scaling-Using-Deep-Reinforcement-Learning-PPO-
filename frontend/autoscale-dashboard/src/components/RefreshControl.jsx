import { RefreshCw } from 'lucide-react';
import { formatClock } from '../utils/format';

export default function RefreshControl({ updatedAt, refreshing, intervalSec, onRefresh }) {
  return (
    <div className="flex items-center gap-3 text-xs text-ink-500">
      <span className="hidden sm:inline">
        {updatedAt ? `Updated ${formatClock(updatedAt)}` : 'Waiting for data'}
        {intervalSec ? ` · every ${intervalSec} s` : ''}
      </span>
      <button
        type="button"
        onClick={onRefresh}
        disabled={refreshing}
        className="inline-flex items-center gap-2 rounded-lg border border-navy-600 bg-navy-800 px-3 py-1.5 text-xs font-medium text-ink-100 transition-colors hover:border-accent-cyan/50 hover:text-accent-cyan disabled:opacity-60"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden />
        Refresh
      </button>
    </div>
  );
}
