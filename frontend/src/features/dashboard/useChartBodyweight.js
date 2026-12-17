import { useCallback, useState, useEffect } from 'react';
import { api } from '../../lib/api.js';

// All relative strength charts share one profile and check-in history.
export function useChartBodyweight(charts) {
  const needsBodyweight = charts.some(
    (chart) => chart.metric === 'finger_strength' && chart.strength_mode === 'relative',
  );
  const [profile, setProfile] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const reloadProfile = useCallback(() => setReloadCount((count) => count + 1), []);
  useEffect(() => {
    if (!needsBodyweight) return;
    let isMounted = true;
    setProfile(null);

    window.addEventListener('checkin-weight-saved', reloadProfile);
    Promise.all([api('profile/'), api('check-ins/weights/')])
      .then(([{ weight, weight_unit }, weights]) => {
        if (isMounted) setProfile({ weight, weight_unit, weights });
      })
      .catch(() => {
        if (isMounted) setProfile({ failed: true });
      });
    return () => {
      isMounted = false;
      window.removeEventListener('checkin-weight-saved', reloadProfile);
    };
  }, [needsBodyweight, reloadCount, reloadProfile]);
  return { profile, reloadProfile };
}
