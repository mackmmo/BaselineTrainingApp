import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { defaultDashboard, normalizeDashboard } from './dashboardData.js';

// Keep the last confirmed settings visible until Django accepts a change.
export function useDashboardPreferences() {
  const [settings, setSettings] = useState(defaultDashboard);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let isMounted = true;
    async function loadPreferences() {
      try {
        const saved = await api('dashboard-preferences/');
        if (isMounted && saved) setSettings(normalizeDashboard(saved));
      } catch (error) {
        if (isMounted) setLoadError(error.message);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    void loadPreferences();
    return () => {
      isMounted = false;
    };
  }, []);

  async function savePreferences(nextSettings) {
    setIsSaving(true);
    setSaveError('');
    try {
      const saved = await api('dashboard-preferences/', 'PUT', nextSettings);
      setSettings(normalizeDashboard(saved));
      return true;
    } catch (error) {
      setSaveError(error.message);
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  return {
    settings,
    isLoading,
    isSaving,
    loadError,
    saveError,
    clearSaveError: () => setSaveError(''),
    savePreferences,
  };
}
