import React, { useEffect, useState } from 'react';
import { AppLabel, AppSelect, AppInput, AppAlert } from '../../components/app-ui.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Switch } from '../../components/ui/switch.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';
import { api } from '../../lib/api.js';
import { boards } from './boards.js';
import {
  scopes,
  scopesForActivity,
  customScope,
  mediumFields,
  cleanParams,
  limitMinutes,
  wallMinutes,
} from './climbingScopes.js';
import { ScopeFields } from './ScopeFields.jsx';

export function ClimbingPlanForm({
  date,
  cycleId,
  onSaved,
  immediate = false,
  onBusy,
  session,
  starting = false,
  initialScope = '',
}) {
  const [options, setOptions] = useState(scopes);
  const [openTemplates, setOpenTemplates] = useState([]);
  const [activity, setActivity] = useState(() =>
    session
      ? session.climbing_type === 'bouldering'
        ? 'bouldering'
        : 'route_climbing'
      : scopes.find((s) => s.id === initialScope && s.activity !== 'both')?.activity || '',
  );
  const [scope, setScope] = useState(session?.climbing_scope || initialScope);
  const [params, setParams] = useState(
    session?.scope_params || scopes.find((s) => s.id === initialScope)?.params || {},
  );
  const [location, setLocation] = useState(
    session?.climbing_location || (immediate ? 'indoor' : ''),
  );
  const [board, setBoard] = useState(session?.board_type || '');
  const [route, setRoute] = useState(session?.climbing_type === 'trad' ? 'trad' : 'sport');
  const [previous, setPrevious] = useState(!!session?.load_previous);
  const [name, setName] = useState(session?.name || '');
  const [day, setDay] = useState(session?.date || date);
  const [hours, setHours] = useState(Math.floor((session?.minutes || 0) / 60));
  const [minutes, setMinutes] = useState((session?.minutes || 0) % 60);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const boulder = activity === 'bouldering';
  const available = scopesForActivity(options, activity);
  const selected = available.find((s) => s.id === scope);
  const wall = scope === 'wall-crawl';
  const total =
    scope === 'limit'
      ? limitMinutes(params)
      : wall
        ? wallMinutes(params)
        : Number(hours) * 60 + Number(minutes);
  useEffect(() => {
    let active = true;
    api('exercises/')
      .then((rows) => {
        if (!active) return;
        setOptions([...scopes, ...rows.filter((row) => row.exercise.scoped).map(customScope)]);
        setOpenTemplates(
          rows.filter(
            ({ exercise: e }) =>
              e.scoped === false && ['bouldering', 'route_climbing'].includes(e.activity),
          ),
        );
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);
  function chooseScope(id) {
    if (scope === 'limit') {
      setHours(Math.floor(total / 60));
      setMinutes(total % 60);
    }
    const next = available.find((s) => s.id === id);
    setScope(id);
    setParams(next?.params || {});
    if (next) {
      setHours(Math.floor(next.minutes / 60));
      setMinutes(next.minutes % 60);
    }
    if (session && name === session.name) setName('');
  }
  async function submit(event) {
    event.preventDefault();
    if (busy || !activity) return;
    setBusy(true);
    onBusy?.(true);
    setError('');
    try {
      const medium = mediumFields(activity, location, board, route);
      const fallback =
        location === 'board'
          ? boards[board]
          : location === 'outdoor' && !boulder
            ? route === 'sport'
              ? 'Sport climbing'
              : 'Trad climbing'
            : (location === 'indoor' ? 'Gym ' : location === 'outdoor' ? 'Outdoor ' : '') +
              (boulder ? 'Bouldering' : 'Rope climbing');
      const data = {
        ...medium,
        name: name.trim() || selected?.name || fallback,
        date: day,
        climbing_scope: scope,
        scope_params: scope ? cleanParams(params) : {},
        load_previous: previous,
        ...(total ? { minutes: total } : {}),
      };
      if (session) {
        await onSaved(data);
        return;
      }
      const saved = await api('sessions/', 'POST', {
        ...data,
        kind: 'climbing',
        cycle: cycleId ? Number(cycleId) : null,
        ...(immediate ? { start_now: true } : {}),
      });
      await onSaved(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  }
  return (
    <form className="climb-form space-y-3" onSubmit={submit}>
      {error && <AppAlert>{error}</AppAlert>}
      <fieldset disabled={busy} className="min-w-0 space-y-3">
        <div className="grid gap-2 min-[540px]:grid-cols-2">
          <AppLabel>
            Activity
            <AppSelect
              required
              value={activity}
              onChange={(e) => {
                const template = openTemplates.find(
                  (row) => 'open:' + row.id === e.target.value,
                )?.exercise;
                if (wall && !template) {
                  setParams(({ grade_from, grade_to, ...rest }) => rest);
                } else chooseScope('');
                const next = template?.activity || e.target.value;
                setActivity(next);
                if (next !== 'bouldering') {
                  setBoard('');
                  if (location === 'board') setLocation('');
                }
                if (next !== activity) setPrevious(false);
                if (template) {
                  const duration = Number(template.prescription?.duration_minutes) || 0;
                  setName(template.name);
                  setHours(Math.floor(duration / 60));
                  setMinutes(duration % 60);
                } else if (activity) setName('');
              }}
            >
              <option value="" disabled>
                Choose activity
              </option>
              <option value="bouldering">Bouldering</option>
              <option value="route_climbing">Rope climbing</option>
              {!!openTemplates.length && (
                <optgroup label="Open sessions">
                  {openTemplates.map((row) => (
                    <option key={row.id} value={'open:' + row.id}>
                      {row.exercise.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </AppSelect>
          </AppLabel>
          <AppLabel className={!activity ? 'text-muted-foreground' : ''}>
            Scope
            <AppSelect
              disabled={!activity}
              value={scope}
              onChange={(e) => chooseScope(e.target.value)}
            >
              <option value="">{activity ? 'Open climbing' : 'Choose scope'}</option>
              {scope && !selected && <option value={scope}>{session?.scope_name}</option>}
              {available.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </AppSelect>
          </AppLabel>
        </div>
        <div className="grid gap-2 min-[440px]:grid-cols-2">
          <AppLabel className={!activity ? 'text-muted-foreground' : ''}>
            Location
            <AppSelect
              disabled={!activity}
              required={immediate || starting}
              value={activity ? location : ''}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="">
                {!activity || immediate || starting ? 'Choose location' : 'Decide at start'}
              </option>
              <option value="indoor">Gym</option>
              <option value="outdoor">Outdoor</option>
              {boulder && <option value="board">Board</option>}
            </AppSelect>
          </AppLabel>
          {location === 'board' && (
            <AppLabel>
              Board
              <AppSelect required value={board} onChange={(e) => setBoard(e.target.value)}>
                <option value="">Select board</option>
                {Object.entries(boards).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </AppSelect>
            </AppLabel>
          )}
          {location === 'outdoor' && !boulder && (
            <AppLabel>
              Type
              <AppSelect value={route} onChange={(e) => setRoute(e.target.value)}>
                <option value="sport">Sport</option>
                <option value="trad">Trad</option>
              </AppSelect>
            </AppLabel>
          )}
        </div>
        {activity && (
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={previous} onCheckedChange={setPrevious} />
            Load previous {boulder ? 'problems' : 'routes'}
          </label>
        )}
        {scope && (
          <ScopeFields scope={scope} activity={activity} params={params} onChange={setParams} />
        )}
        {wall && total > 0 && (
          <p className="text-sm text-muted-foreground">Planned time · {total} min</p>
        )}
        {scope !== 'limit' && !wall && (!immediate || scope) && (
          <div className="grid grid-cols-2 gap-2">
            <AppLabel>
              Hours
              <AppInput
                required
                type="number"
                min="0"
                max="24"
                value={hours}
                onChange={(event) => setHours(event.target.value)}
              />
            </AppLabel>
            <AppLabel>
              Minutes
              <AppInput
                required
                type="number"
                min={Number(hours) > 0 || immediate ? 0 : 1}
                max={Number(hours) === 24 ? 0 : 59}
                value={minutes}
                onChange={(event) => setMinutes(event.target.value)}
              />
            </AppLabel>
          </div>
        )}
        {session && !starting && (
          <AppLabel>
            Date
            <AppInput type="date" required value={day} onChange={(e) => setDay(e.target.value)} />
          </AppLabel>
        )}
        <AppLabel>
          Name (optional)
          <AppInput maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        </AppLabel>
        <Button type="submit" disabled={!activity}>
          {immediate || starting ? 'Begin' : session ? 'Save session' : 'Schedule climbing'}
        </Button>
      </fieldset>
    </form>
  );
}

export function ChooseMedium({ session, onBegin, onClose, error }) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[92dvh] overflow-y-auto" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{session.name}</DialogTitle>
        </DialogHeader>
        {error && <AppAlert>{error}</AppAlert>}
        <ClimbingPlanForm session={session} starting onBusy={setBusy} onSaved={onBegin} />
      </DialogContent>
    </Dialog>
  );
}
