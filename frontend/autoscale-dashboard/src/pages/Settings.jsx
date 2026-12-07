import { useState } from 'react';
import { CheckCircle2, Plug } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { DEFAULT_SETTINGS, SETTINGS_SECTIONS } from '../data/settingsSchema';
import { API_BASE_URL, isMockMode } from '../services/api';
import PageHeader from '../components/PageHeader';
import Panel from '../components/Panel';

function Field({ field, value, onChange }) {
  const id = `setting-${field.key}`;
  if (field.type === 'toggle') {
    return (
      <div className="flex items-start justify-between gap-6">
        <div>
          <label htmlFor={id} className="text-sm font-medium text-ink-100">{field.label}</label>
          {field.help && <p className="mt-0.5 text-xs text-ink-500">{field.help}</p>}
        </div>
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={value}
          onClick={() => onChange(!value)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${value ? 'bg-accent-blue' : 'bg-navy-600'}`}
        >
          <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${value ? 'translate-x-5' : ''}`} />
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-ink-100">{field.label}</label>
        {field.help && <p className="mt-0.5 text-xs text-ink-500">{field.help}</p>}
      </div>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full rounded-lg border border-navy-600 bg-navy-900 px-3 py-2 text-sm text-ink-100 focus:border-accent-cyan/60 focus:outline-none sm:w-52"
      >
        {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

export default function Settings() {
  const { settings, update } = useSettings();
  const [draft, setDraft] = useState(settings);
  const [status, setStatus] = useState({ state: 'idle', message: '' });

  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);
  const set = (key) => (value) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setStatus({ state: 'idle', message: '' });
  };

  const save = async () => {
    setStatus({ state: 'saving', message: '' });
    try {
      await update(draft);
      setStatus({ state: 'saved', message: 'Settings saved' });
    } catch (error) {
      setStatus({ state: 'error', message: error.message });
    }
  };

  return (
    <>
      <PageHeader title="Settings" description="Preferences for this dashboard. They are stored in this browser." />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {SETTINGS_SECTIONS.map((section) => (
            <Panel key={section.id} title={section.title} description={section.description} bodyClassName="space-y-5">
              {section.fields.map((field) => (
                <Field key={field.key} field={field} value={draft[field.key]} onChange={set(field.key)} />
              ))}
            </Panel>
          ))}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={save}
              disabled={!dirty || status.state === 'saving'}
              className="rounded-lg bg-accent-blue px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-blue/85 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {status.state === 'saving' ? 'Saving…' : 'Save changes'}
            </button>
            <button
              type="button"
              onClick={() => { setDraft(DEFAULT_SETTINGS); setStatus({ state: 'idle', message: '' }); }}
              className="rounded-lg border border-navy-600 px-4 py-2 text-sm font-medium text-ink-300 transition-colors hover:bg-navy-800"
            >
              Restore defaults
            </button>
            <p role="status" className={`inline-flex items-center gap-1.5 text-sm ${status.state === 'error' ? 'text-bad' : 'text-ok'}`}>
              {status.state === 'saved' && <CheckCircle2 className="h-4 w-4" aria-hidden />}
              {status.message}
            </p>
          </div>
        </div>

        <Panel title="API connection" description="Set in the .env file" icon={Plug} className="self-start">
          <dl className="divide-y divide-navy-700/50 text-sm">
            <div className="flex justify-between gap-4 pb-2.5">
              <dt className="text-ink-500">Data source</dt>
              <dd className="font-medium text-ink-100">{isMockMode ? 'Mock data' : 'Live API'}</dd>
            </div>
            <div className="flex justify-between gap-4 pt-2.5">
              <dt className="text-ink-500">Base URL</dt>
              <dd className="min-w-0 truncate text-ink-300" title={API_BASE_URL}>{API_BASE_URL}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-ink-500">
            To connect the backend, set VITE_USE_MOCK=false and VITE_API_BASE_URL in .env, then restart the dev server.
          </p>
        </Panel>
      </div>
    </>
  );
}
