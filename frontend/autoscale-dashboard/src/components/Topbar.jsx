import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ChevronDown, Menu } from 'lucide-react';
import { APP } from '../config';
import { useSettings } from '../context/SettingsContext';
import { useApi } from '../hooks/useApi';
import { useDismiss } from '../hooks/useDismiss';
import { useNow } from '../hooks/useNow';
import { getCurrentUser, getNotifications, getSystemStatus } from '../services/api';
import { formatDateLong, timeAgo } from '../utils/format';
import { SEVERITY_TONE, TONES } from '../utils/tones';
import AsyncBoundary from './AsyncBoundary';
import { ListSkeleton, Skeleton } from './Skeleton';

function SystemStatus() {
  const { data, error, loading } = useApi(getSystemStatus, { refreshMs: 15000 });

  if (loading && !data) return <Skeleton className="h-8 w-9 sm:w-44" />;

  const state = error && !data ? 'unknown' : data?.state;
  const tone = state === 'operational' ? 'ok' : state === 'degraded' ? 'warn' : 'bad';
  const label = error && !data ? 'Status unavailable' : data.label;

  return (
    <div
      role="status"
      title={label}
      className={`inline-flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs font-medium ring-1 ring-inset ${TONES[tone].bg} ${TONES[tone].text} ${TONES[tone].ring}`}
    >
      <span className={`h-2 w-2 rounded-full ${TONES[tone].dot} ${tone === 'ok' ? 'animate-pulse-dot' : ''}`} aria-hidden />
      <span className="hidden sm:inline">{label}</span>
      <span className="sr-only sm:hidden">{label}</span>
    </div>
  );
}

function NotificationMenu() {
  const { settings } = useSettings();
  const request = useApi(getNotifications, { refreshMs: 30000 });
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useDismiss(ref, () => setOpen(false), open);

  const unread = request.data?.filter((n) => !n.read).length ?? 0;
  const showDot = settings.alertsEnabled && unread > 0;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`Notifications${showDot ? `, ${unread} unread` : ''}`}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-ink-300 transition-colors hover:bg-navy-800 hover:text-ink-100"
      >
        <Bell className="h-[18px] w-[18px]" aria-hidden />
        {showDot && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent-cyan ring-2 ring-navy-900" aria-hidden />}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-navy-600 bg-navy-900 shadow-2xl">
          <div className="flex items-center justify-between border-b border-navy-700/70 px-4 py-3">
            <p className="text-sm font-semibold text-ink-100">Notifications</p>
            {unread > 0 && <span className="text-xs text-ink-500">{unread} unread</span>}
          </div>
          <div className="max-h-80 overflow-y-auto p-2">
            <AsyncBoundary
              request={request}
              compact
              skeleton={<div className="p-2"><ListSkeleton rows={3} /></div>}
              empty={{ title: 'You’re all caught up', description: 'New alerts from the autoscaler will show up here.' }}
            >
              {(items) => (
                <ul>
                  {items.map((n) => (
                    <li key={n.id} className="flex gap-3 rounded-lg px-2 py-2.5 hover:bg-navy-800/70">
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${TONES[SEVERITY_TONE[n.severity] ?? 'neutral'].dot}`} aria-hidden />
                      <div className="min-w-0">
                        <p className={`text-sm ${n.read ? 'text-ink-300' : 'font-medium text-ink-100'}`}>{n.title}</p>
                        <p className="text-xs text-ink-500">{timeAgo(n.timestamp)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </AsyncBoundary>
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileLink() {
  const { data, loading } = useApi(getCurrentUser);
  if (loading && !data) return <Skeleton className="h-9 w-9 rounded-full sm:w-36" />;
  const user = data ?? { name: 'User', role: '', initials: 'U' };
  return (
    <Link
      to="/settings"
      className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-1 transition-colors hover:bg-navy-800 sm:pr-2"
      aria-label={`${user.name}, open settings`}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-accent-blue to-accent-cyan text-xs font-bold text-navy-950">
        {user.initials}
      </span>
      <span className="hidden min-w-0 text-left leading-tight sm:block">
        <span className="block truncate text-sm font-medium text-ink-100">{user.name}</span>
        <span className="block truncate text-xs text-ink-500">{user.role}</span>
      </span>
      <ChevronDown className="hidden h-4 w-4 text-ink-500 sm:block" aria-hidden />
    </Link>
  );
}

export default function Topbar({ onMenuClick }) {
  const now = useNow(60000);
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-navy-700/70 bg-navy-900/85 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-300 hover:bg-navy-800 hover:text-ink-100 lg:hidden"
        aria-label="Open navigation"
        aria-controls="sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>

      <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-100">
        <span className="hidden xl:inline">{APP.fullName}</span>
        <span className="xl:hidden">{APP.name}</span>
      </p>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <SystemStatus />
        <time dateTime={now.toISOString()} className="hidden whitespace-nowrap text-xs text-ink-300 md:block">
          {formatDateLong(now)}
        </time>
        <NotificationMenu />
        <ProfileLink />
      </div>
    </header>
  );
}
