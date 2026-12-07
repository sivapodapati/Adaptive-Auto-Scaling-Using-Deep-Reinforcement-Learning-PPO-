import { WifiOff } from 'lucide-react';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import { ListSkeleton } from './Skeleton';

const defaultIsEmpty = (data) => Array.isArray(data) && data.length === 0;

/**
 * Renders the right state for a useApi() result:
 *   loading → skeleton, error → ErrorState, no data → EmptyState, otherwise children(data).
 * If a background refresh fails, the last good data stays visible with a small notice.
 */
export default function AsyncBoundary({ request, skeleton, isEmpty = defaultIsEmpty, empty = {}, compact = false, children }) {
  const { data, error, loading, refetch } = request;

  if (loading && !data) {
    return (
      <div role="status" aria-busy="true">
        <span className="sr-only">Loading…</span>
        {skeleton ?? <ListSkeleton />}
      </div>
    );
  }
  if (error && !data) return <ErrorState error={error} onRetry={() => refetch()} compact={compact} />;
  if (!data || isEmpty(data)) return <EmptyState compact={compact} {...empty} />;

  return (
    <>
      {error && (
        <div className="mb-3 flex items-center gap-2 rounded-lg bg-warn/10 px-3 py-2 text-xs text-warn ring-1 ring-inset ring-warn/25">
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">Live updates paused. Showing the last values received.</span>
          <button type="button" onClick={() => refetch()} className="font-semibold underline-offset-2 hover:underline">
            Retry
          </button>
        </div>
      )}
      {children(data)}
    </>
  );
}
