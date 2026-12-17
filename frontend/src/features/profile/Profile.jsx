import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { AppCard, AppLabel, AppInput, AppSelect, AppAlert } from '../../components/app-ui.jsx';
import { Button } from '../../components/ui/button.jsx';

export function Profile() {
  const [profile, setProfile] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [saved, setSaved] = useState(false);
  useEffect(() => {
    let active = true;
    api('profile/')
      .then((p) => {
        if (active) setProfile({ ...p, weight: p.weight ?? '' });
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  const change = (patch) => {
    setProfile((p) => ({ ...p, ...patch }));
    setSaved(false);
  };
  return (
    <AppCard className="panel max-w-xl">
      {error && <AppAlert>{error}</AppAlert>}
      {!profile ? (
        <p>Loading profile…</p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            setSaved(false);
            try {
              const p = await api('profile/', 'PUT', {
                ...profile,
                weight: profile.weight === '' ? null : Number(profile.weight),
              });
              setProfile({ ...p, weight: p.weight ?? '' });
              setSaved(true);
            } catch (e) {
              setError(e.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <p className="text-sm text-muted-foreground">{profile.username}</p>
          <fieldset disabled={busy} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <AppLabel>
                First name
                <AppInput
                  maxLength={150}
                  value={profile.first_name}
                  onChange={(e) => change({ first_name: e.target.value })}
                />
              </AppLabel>
              <AppLabel>
                Last name
                <AppInput
                  maxLength={150}
                  value={profile.last_name}
                  onChange={(e) => change({ last_name: e.target.value })}
                />
              </AppLabel>
            </div>
            <AppLabel>
              Email
              <AppInput
                type="email"
                value={profile.email}
                onChange={(e) => change({ email: e.target.value })}
              />
            </AppLabel>
            <div className="grid grid-cols-2 gap-3">
              <AppLabel>
                Bodyweight
                <AppInput
                  type="number"
                  min="0.01"
                  max="9999.99"
                  step="0.01"
                  value={profile.weight}
                  onChange={(e) => change({ weight: e.target.value })}
                />
              </AppLabel>
              <AppLabel>
                Unit
                <AppSelect
                  value={profile.weight_unit}
                  onChange={(e) => {
                    const unit = e.target.value;
                    change({
                      weight_unit: unit,
                      weight:
                        profile.weight === ''
                          ? ''
                          : (
                              Number(profile.weight) *
                              (unit === 'lb' ? 2.2046226218 : 1 / 2.2046226218)
                            ).toFixed(2),
                    });
                  }}
                >
                  <option value="kg">kg</option>
                  <option value="lb">lb</option>
                </AppSelect>
              </AppLabel>
            </div>
            <p className="text-xs text-muted-foreground">
              Used for strength to weight when there’s no weigh-in on or before the test date.
            </p>
            <Button type="submit">{busy ? 'Saving…' : 'Save profile'}</Button>
            {saved && (
              <p role="status" className="text-sm">
                Profile saved.
              </p>
            )}
          </fieldset>
        </form>
      )}
    </AppCard>
  );
}
