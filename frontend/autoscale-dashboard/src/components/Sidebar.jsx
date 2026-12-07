
import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { X, Activity } from 'lucide-react';
import { APP } from '../config';
import { NAV_ITEMS } from '../data/navigation';
import { API_BASE_URL, isMockMode } from '../services/api';
import { getIcon } from './iconMap';
import Logo from './Logo';

export default function Sidebar({ open, onClose }) {
  const [backendConnected, setBackendConnected] = useState(null);

  // Add Training Performance to existing navigation
  const sidebarItems = [
    ...NAV_ITEMS,
    {
      id: 'training-performance',
      label: 'Training Performance',
      path: '/training-performance',
      icon: 'Activity',
      end: true,
    },
  ];

  useEffect(() => {
    let mounted = true;

    const checkConnection = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/health`);
        const data = await response.json();

        if (mounted) {
          setBackendConnected(response.ok && data.status === 'healthy');
        }
      } catch (error) {
        if (mounted) {
          setBackendConnected(false);
        }
      }
    };

    checkConnection();

    const timer = window.setInterval(checkConnection, 15000);

    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, []);

  let statusLabel = 'Checking backend...';
  let statusColor = 'bg-amber-400';
  let statusText = 'text-amber-400';

  if (backendConnected === true && isMockMode) {
    statusLabel = 'Partial Integration';
  }

  if (backendConnected === true && !isMockMode) {
    statusLabel = 'Connected to live API';
    statusColor = 'bg-emerald-400';
    statusText = 'text-emerald-400';
  }

  if (backendConnected === false && isMockMode) {
    statusLabel = 'Demo Mode - API Offline';
  }

  if (backendConnected === false && !isMockMode) {
    statusLabel = 'Backend Disconnected';
    statusColor = 'bg-red-400';
    statusText = 'text-red-400';
  }

  return (
    <>
      <div
        className={
          'fixed inset-0 z-30 bg-navy-950/70 backdrop-blur-sm transition-opacity lg:hidden ' +
          (open ? 'opacity-100' : 'pointer-events-none opacity-0')
        }
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        id="sidebar"
        aria-label="Primary"
        className={
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-navy-700/70 bg-navy-900 transition-transform duration-200 lg:translate-x-0 ' +
          (open ? 'translate-x-0' : '-translate-x-full')
        }
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-navy-700/70 px-5">
          <Logo />

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-500 hover:bg-navy-800 hover:text-ink-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-3 py-4"
          aria-label="Main navigation"
        >
          <ul className="space-y-1">
            {sidebarItems.map((item) => {
              const Icon =
                item.id === 'training-performance'
                  ? Activity
                  : getIcon(item.icon);

              return (
                <li key={item.id}>
                  <NavLink
                    to={item.path}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ' +
                      (isActive
                        ? 'bg-navy-800 text-ink-100'
                        : 'text-ink-300 hover:bg-navy-850 hover:text-ink-100')
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={
                            'absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-accent-cyan transition-opacity ' +
                            (isActive ? 'opacity-100' : 'opacity-0')
                          }
                          aria-hidden="true"
                        />

                        <Icon
                          className={
                            'h-[18px] w-[18px] shrink-0 ' +
                            (isActive
                              ? 'text-accent-cyan'
                              : 'text-ink-500 group-hover:text-ink-300')
                          }
                          aria-hidden="true"
                        />

                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-navy-700/70 p-4">
          <div className="rounded-lg bg-navy-850 p-3 ring-1 ring-inset ring-navy-700/70">
            <div className="flex items-center gap-2">
              <span
                className={'h-2 w-2 shrink-0 rounded-full ' + statusColor}
              />

              <p className={'text-xs font-semibold ' + statusText}>
                {statusLabel}
              </p>
            </div>

            <p className="mt-1.5 text-xs text-ink-500">
              API Health Monitor
            </p>

            <p className="mt-1 text-xs text-ink-500">
              Version {APP.version}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}


