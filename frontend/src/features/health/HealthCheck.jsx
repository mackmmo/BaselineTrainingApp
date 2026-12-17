import { DataChart } from '../../components/charts/DataChart.jsx';
import React, { useEffect, useState } from 'react';
import { Button } from '../../components/ui/button.jsx';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../../components/ui/dialog.jsx';
import { AppCard, AppLabel, AppInput, AppAlert, AppSelect } from '../../components/app-ui.jsx';
import { api } from '../../lib/api.js';
const areas = {
  fingers: 'Fingers',
  forearms: 'Forearms',
  elbows: 'Elbows',
  shoulders: 'Shoulders',
  back: 'Back',
  core: 'Core',
  hips: 'Hips',
  knees: 'Knees',
  legs: 'Legs',
  other: 'Other',
};
const recoveryLabels = ['Very low', 'Low', 'Okay', 'Good', 'Fully recovered'];
const localDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export function HealthCheckPrompt({ session, cycleName, onClose, onContinue, manual = false }) {
  const [recovery, setRecovery] = useState(null),
    [injury, setInjury] = useState(null),
    [notes, setNotes] = useState(''),
    [sore, setSore] = useState([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [weight, setWeight] = useState(''),
    [creatineGrams, setCreatineGrams] = useState('');
  const [settings, setSettings] = useState(null),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([api('health-preferences/'), api('profile/')])
      .then(([prefs, profile]) => {
        if (active) setSettings({ trackCreatine: prefs.track_creatine, unit: profile.weight_unit });
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  async function submit(skipped) {
    setBusy(true);
    setError('');
    try {
      const answers = { recovery, new_injury: injury, injury_notes: notes, sore_areas: sore };
      if (weight !== '') Object.assign(answers, { weight, weight_unit: settings.unit });
      if (settings?.trackCreatine && creatineGrams !== '') answers.creatine_grams = creatineGrams;
      const saved = await api(manual ? 'check-ins/' : `sessions/${session.id}/check-in/`, 'POST', {
        date: localDate(),
        skipped,
        ...(skipped ? {} : answers),
      });
      if (saved.id && !skipped && weight !== '')
        window.dispatchEvent(new Event('checkin-weight-saved'));
      await onContinue();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Health check</DialogTitle>
          <DialogDescription>
            {manual ? 'Record how you feel today' : `${cycleName} · Before your workout`}
          </DialogDescription>
        </DialogHeader>
        {error && <AppAlert>{error}</AppAlert>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(false);
          }}
        >
          <fieldset disabled={busy} className="space-y-4">
            <div>
              <p className="mb-2 text-sm font-medium">How recovered do you feel?</p>
              <div className="grid grid-cols-5 gap-1" role="group" aria-label="Recovery">
                {recoveryLabels.map((label, i) => (
                  <Button
                    type="button"
                    key={label}
                    variant={recovery === i + 1 ? 'secondary' : 'outline'}
                    className="h-auto min-h-12 whitespace-normal px-1 text-xs"
                    aria-pressed={recovery === i + 1}
                    onClick={() => setRecovery(i + 1)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Any new injury?</p>
              <div className="flex gap-2" role="group" aria-label="New injury">
                {[false, true].map((v) => (
                  <Button
                    type="button"
                    key={String(v)}
                    variant={injury === v ? 'secondary' : 'outline'}
                    aria-pressed={injury === v}
                    onClick={() => setInjury(v)}
                  >
                    {v ? 'Yes' : 'No'}
                  </Button>
                ))}
              </div>
              {injury && (
                <AppLabel>
                  Where? (optional)
                  <AppInput
                    maxLength={300}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </AppLabel>
              )}
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Sore areas</p>
              <div className="flex flex-wrap gap-1" role="group" aria-label="Sore areas">
                <Button
                  type="button"
                  size="sm"
                  variant={!sore.length ? 'secondary' : 'outline'}
                  aria-pressed={!sore.length}
                  onClick={() => setSore([])}
                >
                  None
                </Button>
                {Object.entries(areas).map(([key, label]) => (
                  <Button
                    type="button"
                    key={key}
                    size="sm"
                    variant={sore.includes(key) ? 'secondary' : 'outline'}
                    aria-pressed={sore.includes(key)}
                    onClick={() =>
                      setSore((a) => (a.includes(key) ? a.filter((x) => x !== key) : [...a, key]))
                    }
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
            {settings ? (
              <div className="flex flex-wrap items-end gap-2">
                <AppLabel className="min-w-24 flex-1">
                  Bodyweight
                  <AppInput
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    max="9999.99"
                    step="0.01"
                    placeholder="Optional"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                  />
                </AppLabel>
                <AppLabel>
                  Unit
                  <AppSelect
                    value={settings.unit}
                    onChange={(e) => setSettings({ ...settings, unit: e.target.value })}
                  >
                    <option value="lb">lb</option>
                    <option value="kg">kg</option>
                  </AppSelect>
                </AppLabel>
                {settings.trackCreatine && (
                  <AppLabel className="min-w-28 flex-1">
                    Creatine taken (g)
                    <AppInput
                      type="number"
                      inputMode="decimal"
                      min="0"
                      max="9999.99"
                      step="0.01"
                      placeholder="Optional"
                      value={creatineGrams}
                      onChange={(e) => setCreatineGrams(e.target.value)}
                    />
                  </AppLabel>
                )}
              </div>
            ) : error ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setError('');
                  setRetry((n) => n + 1);
                }}
              >
                Retry
              </Button>
            ) : (
              <p role="status">Loading preferences…</p>
            )}
            <div className="flex gap-2">
              <Button type="submit" disabled={!settings || !recovery || injury === null}>
                {manual ? 'Save check-in' : 'Save & begin'}
              </Button>
              {manual ? (
                <Button type="button" variant="ghost" onClick={onClose}>
                  Cancel
                </Button>
              ) : (
                <Button type="button" variant="ghost" onClick={() => submit(true)}>
                  Skip & begin
                </Button>
              )}
            </div>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export function HealthCheck() {
  const [trackCreatine, setTrackCreatine] = useState(false);
  const [manualOpen, setManualOpen] = useState(false),
    [frequency, setFrequency] = useState('weekly'),
    [savingFrequency, setSavingFrequency] = useState(false);
  const [checkIns, setCheckIns] = useState([]),
    [period, setPeriod] = useState('28'),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([api('check-ins/'), api('health-preferences/')])
      .then(([loadedCheckIns, preferences]) => {
        if (active) {
          setCheckIns(loadedCheckIns);
          setFrequency(preferences.frequency);
          setTrackCreatine(!!preferences.track_creatine);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  const cutoff = new Date(localDate() + 'T12:00:00Z');
  cutoff.setUTCDate(cutoff.getUTCDate() - 27);
  const completedCheckIns = checkIns.filter(
      (checkIn) =>
        !checkIn.skipped &&
        (period === 'all' || checkIn.recorded_date >= cutoff.toISOString().slice(0, 10)),
    ),
    latest = completedCheckIns[0];
  const chronologicalCheckIns = [...completedCheckIns].reverse(),
    averageRecovery = completedCheckIns.length
      ? (
          completedCheckIns.reduce((n, checkIn) => n + checkIn.recovery, 0) /
          completedCheckIns.length
        ).toFixed(1)
      : '—';
  const soreAreaCounts = Object.entries(areas)
    .map(([key, label]) => ({
      label,
      count: completedCheckIns.filter((checkIn) => checkIn.sore_areas.includes(key)).length,
    }))
    .filter((x) => x.count)
    .sort((a, b) => b.count - a.count);

  async function savePreferences(patch) {
    setSavingFrequency(true);
    setError('');
    try {
      const saved = await api('health-preferences/', 'PUT', {
        frequency,
        track_creatine: trackCreatine,
        ...patch,
      });
      setFrequency(saved.frequency);
      setTrackCreatine(saved.track_creatine);
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingFrequency(false);
    }
  }
  const weights = chronologicalCheckIns.filter((checkIn) => checkIn.weight != null);
  const doses = chronologicalCheckIns.filter((checkIn) => checkIn.creatine_grams != null);
  const unit = weights.at(-1)?.weight_unit;
  const weightSeries = weights.map((checkIn) => ({
    label: checkIn.recorded_date,
    value: Number(
      (
        Number(checkIn.weight) *
        (checkIn.weight_unit === unit ? 1 : unit === 'kg' ? 1 / 2.2046226218 : 2.2046226218)
      ).toFixed(2),
    ),
  }));
  return (
    <section className="dashboard-theme space-y-4" aria-label="Health check data">
      {manualOpen && (
        <HealthCheckPrompt
          manual
          onClose={() => setManualOpen(false)}
          onContinue={() => {
            setManualOpen(false);
            setRetry((n) => n + 1);
          }}
        />
      )}
      <AppCard className="panel">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <AppLabel>
            Prompt frequency
            <AppSelect
              disabled={loading || savingFrequency}
              value={frequency}
              onChange={(e) => savePreferences({ frequency: e.target.value })}
            >
              <option value="off">Off</option>
              <option value="every_workout">Every workout</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="biweekly">Every two weeks</option>
            </AppSelect>
          </AppLabel>
          <AppLabel className="check min-h-8 mr-auto">
            <AppInput
              type="checkbox"
              checked={trackCreatine}
              disabled={loading || savingFrequency}
              onChange={(e) => savePreferences({ track_creatine: e.target.checked })}
            />
            Track creatine
          </AppLabel>
          <Button disabled={loading || savingFrequency} onClick={() => setManualOpen(true)}>
            Add check-in
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {frequency === 'off'
            ? 'Automatic prompts are off.'
            : frequency === 'every_workout'
              ? 'Before each new workout during an active cycle.'
              : frequency === 'daily'
                ? 'When you scroll Home, if your last check-in was at least a day ago.'
                : 'When you scroll Home, if your last check-in was at least ' +
                  (frequency === 'biweekly' ? 'two weeks' : 'a week') +
                  ' ago.'}{' '}
          Manual check-ins are always available.
        </p>
      </AppCard>
      <div className="flex justify-end">
        <AppLabel>
          Period
          <AppSelect value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="28">Last 28 days</option>
            <option value="all">All time</option>
          </AppSelect>
        </AppLabel>
      </div>
      {error && (
        <AppAlert>
          {error}
          <Button variant="outline" size="sm" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </Button>
        </AppAlert>
      )}
      {loading ? (
        <p role="status">Loading check-ins…</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <AppCard className="panel">
              <h2>Latest recovery</h2>
              <p className="text-2xl font-semibold">{latest ? `${latest.recovery}/5` : '—'}</p>
              <p className="text-sm">
                {latest
                  ? `${recoveryLabels[latest.recovery - 1]} · ${latest.recorded_date}`
                  : 'No check-ins yet'}
              </p>
            </AppCard>
            <AppCard className="panel">
              <h2>Average recovery</h2>
              <p className="text-2xl font-semibold">{averageRecovery}/5</p>
              <p className="text-sm">{completedCheckIns.length} check-ins</p>
            </AppCard>
            <AppCard className="panel">
              <h2>New injury reports</h2>
              <p className="text-2xl font-semibold">
                {completedCheckIns.length
                  ? completedCheckIns.filter((checkIn) => checkIn.new_injury).length
                  : '—'}
              </p>
              <p className="text-sm text-muted-foreground">Check-ins reporting a new injury</p>
            </AppCard>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <AppCard className="panel">
              <h2>Recovery over time</h2>
              {!chronologicalCheckIns.length && (
                <p className="text-sm text-muted-foreground">
                  Your recovery ratings will appear here.
                </p>
              )}
              {chronologicalCheckIns.length > 0 && (
                <DataChart
                  data={chronologicalCheckIns.map((checkIn) => ({
                    label: checkIn.recorded_date,
                    value: checkIn.recovery,
                  }))}
                  type="line"
                  title="Recovery over time"
                  unit="/5"
                  integer
                  dateAxis
                  domain={[1, 5]}
                />
              )}
            </AppCard>
            <AppCard className="panel">
              <h2>Sore areas</h2>
              {soreAreaCounts.length ? (
                <ul className="space-y-2">
                  {soreAreaCounts.map((area) => (
                    <li key={area.label} className="flex justify-between text-sm">
                      <span>{area.label}</span>
                      <span>{area.count} check-ins</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {completedCheckIns.length
                    ? 'No soreness reported.'
                    : 'Sore areas will appear after your first check-in.'}
                </p>
              )}
            </AppCard>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <AppCard className="panel">
              <h2>Bodyweight</h2>
              {weights.length ? (
                <>
                  <p className="text-xl font-semibold">
                    {Number(weights.at(-1).weight)} {unit}
                  </p>
                  <DataChart
                    data={weightSeries}
                    type="line"
                    title="Bodyweight"
                    unit={unit}
                    dateAxis
                    domain={['auto', 'auto']}
                  />
                </>
              ) : (
                <p>No weigh-ins in this period.</p>
              )}
            </AppCard>
            {(trackCreatine || doses.length > 0) && (
              <AppCard className="panel">
                <h2>Creatine</h2>
                {doses.length ? (
                  <>
                    <p className="text-xl font-semibold">{Number(doses.at(-1).creatine_grams)} g</p>
                    <DataChart
                      data={doses.map((checkIn) => ({
                        label: checkIn.recorded_date,
                        value: Number(checkIn.creatine_grams),
                      }))}
                      type="bar"
                      title="Creatine per check-in"
                      unit="g"
                      dateAxis
                    />
                  </>
                ) : (
                  <p>No doses logged in this period.</p>
                )}
              </AppCard>
            )}
          </div>
          <AppCard className="panel">
            <h2>Check-in history</h2>
            {!completedCheckIns.length && (
              <p className="text-sm text-muted-foreground">No check-ins in this period.</p>
            )}
            <div className="max-h-96 overflow-y-auto">
              {completedCheckIns.map((checkIn) => (
                <article key={checkIn.id} className="border-b py-3 text-sm">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong>
                      {checkIn.recorded_date} · {checkIn.cycle_name}
                    </strong>
                    <span>Recovery {checkIn.recovery}/5</span>
                  </div>
                  <p>{checkIn.source === 'manual' ? 'Manual check-in' : checkIn.session_name}</p>
                  <div className="flex flex-wrap gap-3 font-medium">
                    {checkIn.weight != null && (
                      <span>
                        Bodyweight {Number(checkIn.weight)} {checkIn.weight_unit}
                      </span>
                    )}
                    {checkIn.creatine_grams != null && (
                      <span>Creatine {Number(checkIn.creatine_grams)} g</span>
                    )}
                  </div>
                  <p>
                    {checkIn.new_injury
                      ? `New injury${checkIn.injury_notes ? ': ' + checkIn.injury_notes : ''}`
                      : 'No new injury'}{' '}
                    ·{' '}
                    {checkIn.sore_areas.length
                      ? 'Sore: ' + checkIn.sore_areas.map((a) => areas[a] || a).join(', ')
                      : 'No soreness'}
                  </p>
                </article>
              ))}
            </div>
          </AppCard>
        </>
      )}
    </section>
  );
}
