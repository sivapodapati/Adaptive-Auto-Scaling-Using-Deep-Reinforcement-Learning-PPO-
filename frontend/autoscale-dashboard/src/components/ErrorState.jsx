import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorState({ error, onRetry, compact = false }) {
  return (
    <div role="alert" className={`flex flex-col items-center justify-center text-center ${compact ? 'py-6' : 'py-12'}`}>
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bad/10 text-bad ring-1 ring-bad/25">
        <AlertTriangle className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-3 text-sm font-semibold text-ink-100">We couldn’t load this data</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-500">
        {error?.message || 'Something went wrong while contacting the server.'}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-navy-600 bg-navy-800 px-3 py-1.5 text-xs font-medium text-ink-100 transition-colors hover:border-accent-cyan/50 hover:text-accent-cyan"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden />
          Try again
        </button>
      )}
    </div>
  );
}
