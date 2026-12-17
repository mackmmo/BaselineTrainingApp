import { useState, useEffect } from 'react';
import { dateKey } from '../lib/dates.js';

export function useToday() {
  // Use local dates so the current training day changes at midnight, including after sleep.
  const [today, setToday] = useState(() => dateKey(new Date()));
  useEffect(() => {
    let wake;
    function updateDay() {
      const now = new Date();
      setToday(dateKey(now));
      clearTimeout(wake);
      wake = setTimeout(
        updateDay,
        new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now,
      );
    }
    updateDay();
    window.addEventListener('focus', updateDay);
    document.addEventListener('visibilitychange', updateDay);
    return () => {
      clearTimeout(wake);
      window.removeEventListener('focus', updateDay);
      document.removeEventListener('visibilitychange', updateDay);
    };
  }, []);
  return today;
}
