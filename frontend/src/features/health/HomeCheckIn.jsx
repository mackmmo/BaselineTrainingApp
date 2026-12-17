import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { HealthCheckPrompt } from './HealthCheck.jsx';

export function HomeCheckIn({ user, blocked }) {
  const [open, setOpen] = useState(false);
  const localDay = () => new Date().toLocaleDateString('en-CA');
  const storageKey = () => `health-check-dismissed:${user}:${localDay()}`;
  function dismiss() {
    try {
      sessionStorage.setItem(storageKey(), '1');
    } catch {}
    setOpen(false);
  }
  useEffect(() => {
    if (blocked || open) return;
    let active = true,
      inFlight = false,
      lastCheck = 0;
    async function onScroll() {
      if (inFlight || Date.now() - lastCheck < 60000 || document.querySelector('[role="dialog"]'))
        return;
      try {
        if (sessionStorage.getItem(storageKey())) return;
      } catch {}
      inFlight = true;
      lastCheck = Date.now();
      const date = new Date();
      const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      try {
        const result = await api(`check-ins/due/?date=${day}`);
        if (active && result.due && !document.querySelector('[role="dialog"]')) setOpen(true);
      } catch {
        /* Retry on a later scroll without interrupting Home. */
      } finally {
        inFlight = false;
      }
    }
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      active = false;
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [user, blocked, open]);
  return open ? <HealthCheckPrompt manual onClose={dismiss} onContinue={dismiss} /> : null;
}
