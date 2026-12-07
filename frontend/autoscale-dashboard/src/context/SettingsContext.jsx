import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { readSettings, saveSettings } from '../services/api';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(readSettings);

  const update = useCallback(async (values) => {
    const saved = await saveSettings(values);
    setSettings(saved);
    return saved;
  }, []);

  const value = useMemo(() => ({ settings, update }), [settings, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>');
  return ctx;
}
