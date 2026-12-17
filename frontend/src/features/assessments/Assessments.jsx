import { AppAlert } from '../../components/app-ui.jsx';
import { confirmAction } from '../../components/ConfirmHost.jsx';
import {
  AppCard,
  AppButton,
  AppLabel,
  AppInput,
  AppSelect,
  AppTextarea,
} from '../../components/app-ui.jsx';
import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
export const protocols = {
  weighted_hang: 'Weighted / assisted hang',
  block_lift: 'Block lift',
  force_sensor: 'Tindeq',
};
export const measurements = {
  custom: 'Custom',
  peak_force: 'Peak force',
  ten_second: '10-second average force',
};
export const hands = {
  separate: 'Left + right (separate results)',
  left: 'Left',
  right: 'Right',
  both: 'Both hands together',
};
export function assessmentResult(assessment) {
  const unit =
    assessment.protocol === 'force_sensor'
      ? assessment.unit === 'kg'
        ? 'kgf'
        : 'lbf'
      : assessment.unit;
  return assessment.hand === 'separate'
    ? `Left: ${assessment.left_load ?? '—'} ${unit} · Right: ${assessment.right_load ?? '—'} ${unit}`
    : `${assessment.load ?? '—'} ${unit}`;
}
const blank = () => ({
  date: new Date().toLocaleDateString('en-CA'),
  protocol: 'force_sensor',
  measurement: 'ten_second',
  hand: 'separate',
  grip: 'Half crimp',
  edge_mm: 20,
  duration_seconds: 10,
  load: '',
  left_load: '',
  right_load: '',
  unit: 'kg',
  bodyweight: '',
  notes: '',
  status: 'planned',
});
export function Assessments({
  formOnly = false,
  cycleId,
  cycles,
  initialRecord,
  onChanged = () => {},
  onHandled = () => {},
}) {
  const [assessmentRecords, setAssessmentRecords] = useState([]),
    [draft, setDraft] = useState(blank),
    [editing, setEditing] = useState(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [filter, setFilter] = useState('all');
  async function loadAssessmentList() {
    // The modal receives its record from the provider and has no list to refresh.
    if (formOnly) return;
    setAssessmentRecords(await api('assessments/'));
  }
  useEffect(() => {
    loadAssessmentList().catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (initialRecord) {
      setDraft({
        ...blank(),
        ...initialRecord,
        load: initialRecord.load ?? '',
        bodyweight: initialRecord.bodyweight ?? '',
      });
      setEditing(initialRecord.id || null);
      setError('');
      onHandled();
    }
  }, [initialRecord]);
  const [profileWeight, setProfileWeight] = useState(null);
  useEffect(() => {
    let active = true;
    api('profile/')
      .then((p) => {
        if (active) setProfileWeight(p);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const currentDate = new Date().toLocaleDateString('en-CA');
    if (
      !profileWeight?.weight ||
      draft.status !== 'completed' ||
      draft.date !== currentDate ||
      initialRecord?.status === 'completed'
    )
      return;
    setDraft((d) =>
      d.bodyweight !== '' && d.bodyweight != null
        ? d
        : {
            ...d,
            bodyweight: (
              Number(profileWeight.weight) *
              (profileWeight.weight_unit === d.unit
                ? 1
                : d.unit === 'lb'
                  ? 2.2046226218
                  : 1 / 2.2046226218)
            ).toFixed(2),
          },
    );
  }, [profileWeight, draft.status, draft.date, initialRecord]);
  const filteredAssessments = assessmentRecords
    .filter(
      (assessment) =>
        (!cycleId || String(assessment.cycle) === String(cycleId)) &&
        (filter === 'all' || assessment.protocol === filter),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  async function saveAssessment(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const saved = await api(
        editing ? `assessments/${editing}/` : 'assessments/',
        editing ? 'PUT' : 'POST',
        {
          ...draft,
          cycle: editing ? draft.cycle : cycleId ? Number(cycleId) : null,
          load: draft.status === 'planned' || draft.load === '' ? null : draft.load,
          left_load: draft.status === 'planned' || draft.left_load === '' ? null : draft.left_load,
          right_load:
            draft.status === 'planned' || draft.right_load === '' ? null : draft.right_load,
          bodyweight: draft.bodyweight === '' ? null : draft.bodyweight,
        },
      );
      await loadAssessmentList();
      await onChanged(saved);
      setDraft(blank());
      setEditing(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={formOnly ? 'assessment-form-only' : 'assessment-layout'}>
      {error && <AppAlert>{error}</AppAlert>}
      <AppCard className="panel assessment-form" onSubmit={saveAssessment} as="form">
        <h2>
          {draft.status === 'planned'
            ? 'Schedule assessment'
            : editing
              ? 'Record assessment results'
              : 'Finger-strength assessment'}
        </h2>
        <p className="muted">
          {editing
            ? 'Saved cycle: ' + (cycles.find((c) => c.id === draft.cycle)?.name || 'No cycle')
            : 'Cycle: ' +
              (cycles.find((c) => String(c.id) === String(cycleId))?.name || 'No cycle')}
        </p>
        <div className="actions assessment-mode">
          {!editing && (
            <AppButton
              type="button"
              aria-pressed={draft.status === 'planned'}
              onClick={() => {
                setDraft({
                  ...draft,
                  status: 'planned',
                });
                setError('');
              }}
            >
              Schedule
            </AppButton>
          )}
          <AppButton
            type="button"
            aria-pressed={draft.status === 'completed'}
            onClick={() => {
              setDraft({
                ...draft,
                status: 'completed',
              });
              setError('');
            }}
          >
            Record results
          </AppButton>
        </div>
        <AppLabel>
          Date
          <AppInput
            required
            type="date"
            value={draft.date}
            onChange={(e) =>
              setDraft({
                ...draft,
                date: e.target.value,
              })
            }
          />
        </AppLabel>
        <AppLabel>
          Protocol
          <AppSelect
            value={draft.protocol}
            onChange={(e) => {
              const protocol = e.target.value;
              setDraft({
                ...draft,
                protocol,
                measurement: protocol === 'force_sensor' ? 'ten_second' : 'custom',
                duration_seconds: 10,
                load: '',
                left_load: '',
                right_load: '',
              });
            }}
          >
            {Object.entries(protocols).map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </AppSelect>
        </AppLabel>
        {draft.protocol === 'force_sensor' && (
          <AppLabel>
            Test type
            <AppSelect
              value={draft.measurement}
              onChange={(e) => {
                const measurement = e.target.value;
                setDraft({
                  ...draft,
                  measurement,
                  duration_seconds: measurement === 'peak_force' ? null : 10,
                  load: '',
                  left_load: '',
                  right_load: '',
                });
              }}
            >
              {draft.measurement === 'custom' && (
                <option value="custom">Unspecified (existing result)</option>
              )}
              <option value="peak_force">Peak force</option>
              <option value="ten_second">10-second average</option>
            </AppSelect>
          </AppLabel>
        )}

        <div className="form-row">
          <AppLabel>
            Hand
            <AppSelect
              value={draft.hand}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  hand: e.target.value,
                })
              }
            >
              {Object.entries(hands).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </AppSelect>
          </AppLabel>
          <AppLabel>
            Grip
            <AppInput
              required
              maxLength={80}
              value={draft.grip}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  grip: e.target.value,
                })
              }
            />
          </AppLabel>
        </div>
        <div className="form-row">
          <AppLabel>
            Edge (mm)
            <AppInput
              required
              type="number"
              min="0.1"
              max="999.9"
              step="0.1"
              value={draft.edge_mm}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  edge_mm: e.target.value,
                })
              }
            />
          </AppLabel>
          {draft.measurement !== 'peak_force' && (
            <AppLabel>
              {draft.measurement === 'ten_second'
                ? 'Averaging window (seconds)'
                : 'Hold duration (seconds)'}
              <AppInput
                disabled={draft.measurement === 'ten_second'}
                required
                type="number"
                min="0.1"
                max="99999.9"
                step="0.1"
                value={draft.duration_seconds ?? ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    duration_seconds: e.target.value,
                  })
                }
              />
            </AppLabel>
          )}
        </div>
        {draft.status === 'completed' && (
          <>
            <p className="muted">
              {draft.protocol === 'weighted_hang'
                ? 'Added load (+) / assistance (−)'
                : draft.protocol === 'force_sensor'
                  ? draft.measurement === 'peak_force'
                    ? 'Peak force'
                    : draft.measurement === 'ten_second'
                      ? '10-second average force'
                      : 'Measured force'
                  : 'Lifted load'}
            </p>
            <div className="form-row">
              {(draft.hand === 'separate' ? ['left_load', 'right_load'] : ['load']).map((key) => (
                <AppLabel key={key}>
                  {key === 'left_load'
                    ? 'Left hand'
                    : key === 'right_load'
                      ? 'Right hand'
                      : 'Result'}
                  <AppInput
                    required={draft.status === 'completed'}
                    type="number"
                    min={draft.protocol === 'weighted_hang' ? '-99999.99' : '0'}
                    max="99999.99"
                    step="0.01"
                    value={draft[key] ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        [key]: e.target.value,
                      })
                    }
                  />
                </AppLabel>
              ))}
            </div>
          </>
        )}
        <AppLabel>
          Unit
          <AppSelect
            value={draft.unit}
            onChange={(e) =>
              setDraft({
                ...draft,
                unit: e.target.value,
                ...Object.fromEntries(
                  ['bodyweight', 'load', 'left_load', 'right_load'].map((key) => [
                    key,
                    draft[key] === '' || draft[key] == null
                      ? draft[key]
                      : (
                          Number(draft[key]) *
                          (e.target.value === 'lb' ? 2.2046226218 : 1 / 2.2046226218)
                        ).toFixed(2),
                  ]),
                ),
              })
            }
          >
            <option value="kg">{draft.protocol === 'force_sensor' ? 'kgf' : 'kg'}</option>
            <option value="lb">{draft.protocol === 'force_sensor' ? 'lbf' : 'lb'}</option>
          </AppSelect>
        </AppLabel>
        {draft.status === 'completed' && (
          <AppLabel>
            Bodyweight ({draft.unit}, optional)
            <AppInput
              type="number"
              min="0.01"
              max="9999.99"
              step="0.01"
              value={draft.bodyweight ?? ''}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  bodyweight: e.target.value,
                })
              }
            />
          </AppLabel>
        )}
        <AppLabel>
          Notes
          <AppTextarea
            maxLength={1000}
            value={draft.notes}
            onChange={(e) =>
              setDraft({
                ...draft,
                notes: e.target.value,
              })
            }
          />
        </AppLabel>
        <AppButton className="primary" disabled={busy}>
          {draft.status === 'planned' ? 'Save schedule' : 'Save results'}
        </AppButton>
        {editing && (
          <AppButton
            type="button"
            onClick={() => {
              setDraft(blank());
              setEditing(null);
            }}
          >
            Cancel edit
          </AppButton>
        )}
      </AppCard>
      {!formOnly && (
        <section className="assessment-history">
          <h2>Assessment history</h2>
          <AppLabel>
            Protocol
            <AppSelect value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All protocols</option>
              {Object.entries(protocols).map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </AppSelect>
          </AppLabel>
          {!filteredAssessments.length && <p>No assessments recorded.</p>}
          {filteredAssessments.map((assessment) => (
            <AppCard className="panel assessment-record" key={assessment.id} as="article">
              <p className="eyebrow">
                {assessment.date} · {protocols[assessment.protocol]} ·{' '}
                {measurements[assessment.measurement] || 'Custom'}
              </p>
              {assessment.status === 'planned' ? (
                <h3>Scheduled assessment</h3>
              ) : (
                <h3>
                  {assessmentResult(assessment)}
                  {assessment.protocol === 'weighted_hang' ? ' added / assisted' : ''}
                </h3>
              )}
              <p>
                {assessment.edge_mm} mm · {assessment.grip} · {hands[assessment.hand]}
                {assessment.duration_seconds ? ` · ${assessment.duration_seconds}s` : ''}
              </p>
              {assessment.bodyweight && (
                <p className="muted">
                  Bodyweight {assessment.bodyweight} {assessment.unit}
                </p>
              )}
              {assessment.notes && <p>{assessment.notes}</p>}
              <div className="actions">
                {assessment.status === 'planned' && (
                  <AppButton
                    disabled={busy}
                    onClick={() => {
                      setDraft({
                        ...assessment,
                        status: 'completed',
                        load: assessment.load ?? '',
                        left_load: assessment.left_load ?? '',
                        right_load: assessment.right_load ?? '',
                        bodyweight: assessment.bodyweight ?? '',
                      });
                      setEditing(assessment.id);
                      setError('');
                      document.querySelector('.assessment-form')?.scrollIntoView({
                        behavior: 'smooth',
                      });
                    }}
                  >
                    Record results
                  </AppButton>
                )}
                <AppButton
                  disabled={busy}
                  onClick={() => {
                    setDraft({
                      ...assessment,
                      load: assessment.load ?? '',
                      bodyweight: assessment.bodyweight ?? '',
                    });
                    setEditing(assessment.id);
                    document.querySelector('.assessment-form')?.scrollIntoView({
                      behavior: 'smooth',
                    });
                  }}
                >
                  {assessment.status === 'planned' ? 'Edit schedule' : 'Edit results'}
                </AppButton>
                <AppButton
                  disabled={busy}
                  onClick={async () => {
                    if (!(await confirmAction('Delete this assessment?'))) return;
                    setBusy(true);
                    try {
                      await api(`assessments/${assessment.id}/`, 'DELETE');
                      await loadAssessmentList();
                      await onChanged();
                      if (editing === assessment.id) {
                        setDraft(blank());
                        setEditing(null);
                      }
                    } catch (e) {
                      setError(e.message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Delete
                </AppButton>
              </div>
            </AppCard>
          ))}
        </section>
      )}
    </section>
  );
}
