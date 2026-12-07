import { usePageTitle } from '../hooks/usePageTitle';
import MockBadge from './MockBadge';

export default function PageHeader({ title, description, actions }) {
  usePageTitle(title);
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-ink-100">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-ink-500">{description}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <MockBadge />
        {actions}
      </div>
    </div>
  );
}
