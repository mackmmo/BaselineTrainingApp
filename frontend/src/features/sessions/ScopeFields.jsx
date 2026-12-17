import React from 'react';
import { AppInput, AppLabel, AppTextarea, AppSelect } from '../../components/app-ui.jsx';
import { problemGrades, routeGrades } from './climbingLog.js';
import { limitMinutes, fourByFourWeeks } from './climbingScopes.js';
import { formatDuration } from '../../lib/duration.js';

export function ScopeFields({ activity, params, onChange, scope }) {
  const update = (key) => (event) => onChange({ ...params, [key]: event.target.value });
  if (scope === 'limit')
    return (
      <fieldset className="grid grid-cols-2 gap-2 rounded-md border p-3">
        <legend className="px-1 text-sm font-medium">
          Limit · {formatDuration(limitMinutes(params))}
        </legend>
        <AppLabel>
          Target grade
          <AppSelect value={params.target_grade || ''} onChange={update('target_grade')}>
            <option value="">Any grade</option>
            {problemGrades.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </AppSelect>
        </AppLabel>
        <AppLabel>
          Time at limit (min)
          <AppInput
            required
            type="number"
            min={1}
            max={1440}
            value={params.time_duration_at_limit ?? ''}
            onChange={update('time_duration_at_limit')}
          />
        </AppLabel>
        <div className="col-span-2">
          <AppLabel>
            Rest between limit attempts (s)
            <AppInput
              type="number"
              min={0}
              max={86400}
              placeholder="As needed"
              value={params.rest_between_limit_attempts ?? ''}
              onChange={update('rest_between_limit_attempts')}
            />
          </AppLabel>
        </div>
      </fieldset>
    );
  const wall = scope === 'wall-crawl';
  const circuit = scope === '4x4' || scope === 'doubles';
  const warmup = wall || scope?.endsWith('-warmup');
  const grades = activity === 'bouldering' ? problemGrades : routeGrades;
  return (
    <div className="grid grid-cols-2 gap-2">
      {scope === '4x4' && (
        <div className="col-span-2">
          <AppLabel>
            Baseline progression
            <AppSelect
              value=""
              onChange={(e) => {
                const [rounds, rest] = fourByFourWeeks[Number(e.target.value)];
                onChange({ ...params, rounds, rest, climbs: 4 });
              }}
            >
              <option value="" disabled>
                Apply a week
              </option>
              {fourByFourWeeks.map(([sets, rest], i) => (
                <option key={i} value={i}>
                  Week {i + 1} · {sets} × 4 · {rest / 60} min rest
                </option>
              ))}
            </AppSelect>
          </AppLabel>
        </div>
      )}
      {circuit && (
        <AppLabel>
          Sets
          <AppInput
            required
            type="number"
            min={1}
            max={999}
            value={params.rounds ?? ''}
            onChange={update('rounds')}
          />
        </AppLabel>
      )}
      {warmup &&
        ['grade_from', 'grade_to'].map((key) => (
          <AppLabel key={key}>
            {key === 'grade_from' ? 'From grade' : 'To grade'}
            <AppSelect value={params[key] || ''} onChange={update(key)}>
              <option value="">Any grade</option>
              {grades.map((g, i) => (
                <option
                  key={g}
                  disabled={
                    key === 'grade_to'
                      ? i < grades.indexOf(params.grade_from)
                      : !!params.grade_to && i > grades.indexOf(params.grade_to)
                  }
                >
                  {g}
                </option>
              ))}
            </AppSelect>
          </AppLabel>
        ))}
      {wall ? (
        <>
          <AppLabel>
            Rounds
            <AppInput
              required
              type="number"
              min={1}
              max={999}
              value={params.rounds ?? ''}
              onChange={update('rounds')}
            />
          </AppLabel>
          <AppLabel>
            Seconds per round
            <AppInput
              required
              type="number"
              min={1}
              max={86400}
              value={params.round_seconds ?? ''}
              onChange={update('round_seconds')}
            />
          </AppLabel>
        </>
      ) : (
        scope !== 'doubles' && (
          <AppLabel>
            {circuit ? 'Problems per set' : activity === 'bouldering' ? 'Problems' : 'Routes'}
            <AppInput
              required={circuit}
              type="number"
              min={1}
              max={999}
              value={params.climbs ?? ''}
              onChange={update('climbs')}
            />
          </AppLabel>
        )
      )}
      {!warmup && !circuit && (
        <AppLabel>
          Attempts each
          <AppInput
            type="number"
            min={1}
            max={999}
            value={params.attempts ?? ''}
            onChange={update('attempts')}
          />
        </AppLabel>
      )}
      {circuit ? (
        <AppLabel>
          Set rest (min)
          <AppInput
            type="number"
            min={0}
            max={1440}
            value={params.rest == null || params.rest === '' ? '' : params.rest / 60}
            onChange={(e) =>
              onChange({
                ...params,
                rest: e.target.value === '' ? '' : Number(e.target.value) * 60,
              })
            }
          />
        </AppLabel>
      ) : (
        <AppLabel>
          Rest (s)
          <AppInput
            type="number"
            min={0}
            max={86400}
            value={params.rest ?? ''}
            onChange={update('rest')}
          />
        </AppLabel>
      )}
      {(!warmup || wall) && (
        <AppLabel className={circuit ? 'col-span-2' : ''}>
          Intensity
          <AppInput maxLength={80} value={params.intensity ?? ''} onChange={update('intensity')} />
        </AppLabel>
      )}
      <div className="col-span-2">
        <AppLabel>
          {circuit ? 'Directions' : 'Scope notes'}
          <AppTextarea
            rows={circuit ? 5 : 2}
            maxLength={1000}
            value={params.notes ?? ''}
            onChange={update('notes')}
          />
        </AppLabel>
      </div>
    </div>
  );
}
