export default function Panel({ title, description, actions, icon: Icon, children, className = '', bodyClassName = '' }) {
  return (
    <section className={`rounded-xl border border-navy-700/70 bg-navy-850 shadow-panel ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pb-3 pt-4">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-100">
              {Icon && <Icon className="h-4 w-4 shrink-0 text-accent-cyan" aria-hidden />}
              <span className="truncate">{title}</span>
            </h2>
            {description && <p className="mt-0.5 text-xs text-ink-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
        </header>
      )}
      <div className={`px-5 pb-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
