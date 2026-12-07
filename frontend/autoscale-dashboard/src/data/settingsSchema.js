export const DEFAULT_SETTINGS = {
  refreshIntervalSec: Number(import.meta.env.VITE_REFRESH_SEC) || 5,
  alertsEnabled: true,
};

export const SETTINGS_SECTIONS = [
  {
    id: 'refresh',
    title: 'Data refresh',
    description: 'How often live metrics, charts and the fleet view request new data.',
    fields: [
      {
        key: 'refreshIntervalSec',
        label: 'Auto-refresh interval',
        type: 'select',
        options: [
          { value: 3, label: 'Every 3 seconds' },
          { value: 5, label: 'Every 5 seconds' },
          { value: 10, label: 'Every 10 seconds' },
          { value: 30, label: 'Every 30 seconds' },
        ],
        help: 'Applies to the Overview and Auto Scaling Monitor as soon as you save.',
      },
    ],
  },
  {
    id: 'alerts',
    title: 'Alerts',
    description: 'Control what appears in the top bar.',
    fields: [
      {
        key: 'alertsEnabled',
        label: 'Show unread alert indicator',
        type: 'toggle',
        help: 'Adds a dot to the notification bell when there are unread alerts.',
      },
    ],
  },
];
