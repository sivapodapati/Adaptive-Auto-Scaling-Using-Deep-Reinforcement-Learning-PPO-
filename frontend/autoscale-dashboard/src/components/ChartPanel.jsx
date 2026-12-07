import AsyncBoundary from './AsyncBoundary';
import ChartLegend from './ChartLegend';
import Panel from './Panel';
import { ChartSkeleton } from './Skeleton';
import TimeSeriesChart from './TimeSeriesChart';

/** Panel + loading/error/empty handling + chart. Used by the Overview and analytics pages. */
export default function ChartPanel({
  title,
  description,
  request,
  series,
  getPoints = (d) => d.points,
  getReferenceLines,
  yDomain,
  yTickFormatter,
  height = 240,
  footer,
  live = false,
  className = '',
  emptyDescription = 'Metrics will appear here once the simulator starts reporting.',
}) {
  return (
    <Panel
      title={title}
      description={description}
      className={className}
      actions={
        <>
          {live && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ok">
              <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-ok" aria-hidden />
              Live
            </span>
          )}
          <ChartLegend items={series} />
        </>
      }
    >
      <AsyncBoundary
        request={request}
        skeleton={<ChartSkeleton height={height} />}
        isEmpty={(d) => getPoints(d).length === 0}
        empty={{ icon: 'chart', title: 'No data yet', description: emptyDescription }}
      >
        {(data) => (
          <>
            <TimeSeriesChart
              data={getPoints(data)}
              series={series}
              height={height}
              yDomain={yDomain}
              yTickFormatter={yTickFormatter}
              referenceLines={getReferenceLines?.(data)}
            />
            {footer?.(data)}
          </>
        )}
      </AsyncBoundary>
    </Panel>
  );
}
