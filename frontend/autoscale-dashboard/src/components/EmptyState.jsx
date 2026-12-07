import { getIcon } from './iconMap';

export default function EmptyState({
  icon = 'inbox',
  title = 'Nothing to show yet',
  description = 'Data will appear here once it is available.',
  action,
  compact = false,
}) {
  const Icon = getIcon(icon);
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? 'py-6' : 'py-12'}`}>
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-navy-800 text-ink-500 ring-1 ring-navy-600">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-3 text-sm font-semibold text-ink-100">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-500">{description}</p>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-4 rounded-lg border border-navy-600 bg-navy-800 px-3 py-1.5 text-xs font-medium text-ink-100 transition-colors hover:border-accent-cyan/50 hover:text-accent-cyan"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
