export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-md bg-navy-700/60 ${className}`} aria-hidden />;
}

export function MetricCardSkeleton() {
  return (
    <div className="rounded-xl border border-navy-700/70 bg-navy-850 p-5 shadow-panel">
      <div className="flex items-center gap-3">
        <Skeleton className="h-9 w-9" />
        <Skeleton className="h-4 w-32" />
      </div>
      <Skeleton className="mt-5 h-8 w-28" />
      <Skeleton className="mt-4 h-10 w-full" />
      <Skeleton className="mt-4 h-3 w-40" />
    </div>
  );
}

export function KpiGridSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <MetricCardSkeleton key={i} />
      ))}
    </div>
  );
}

const BAR_HEIGHTS = [38, 52, 44, 66, 58, 72, 61, 80, 69, 55, 63, 74];

export function ChartSkeleton({ height = 240 }) {
  return (
    <div className="flex w-full items-end gap-2" style={{ height }}>
      {BAR_HEIGHTS.map((h, i) => (
        <div key={i} className="flex-1 animate-pulse rounded-t-md bg-navy-700/50" style={{ height: `${h}%` }} aria-hidden />
      ))}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-3/5" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}
