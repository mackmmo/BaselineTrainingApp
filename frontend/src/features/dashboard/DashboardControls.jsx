import { dashboardPeriods } from './dashboardData.js';
import { AppAlert } from '../../components/app-ui.jsx';
import { AppButton, AppLabel, AppSelect, AppInput } from '../../components/app-ui.jsx';
import React, { useState } from 'react';
import { api } from '../../lib/api.js';
import { DragHandle } from '../../components/DragHandle.jsx';
import { moveItem } from '../calendar/dayOrder.js';
import { dashboardSections, defaultDashboard } from './dashboardData.js';
export function DashboardControls({ settings, onChange, range, scope, loading }) {
  const [draft, setDraft] = useState(settings),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(''),
    [open, setOpen] = useState(false);
  return (
    <div className="dashboard-controls">
      <div className="home-card-line">
        <div>
          <strong>{range.label}</strong>
          <small>{scope} · summary and history</small>
        </div>
        <AppButton
          disabled={loading}
          aria-expanded={open}
          onClick={() => {
            setDraft(settings);
            setError('');
            setOpen(!open);
          }}
        >
          Customize
        </AppButton>
      </div>
      {open && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            setError('');
            try {
              onChange(await api('dashboard-preferences/', 'PUT', draft));
              setOpen(false);
            } catch (e) {
              setError(e.message);
            } finally {
              setSaving(false);
            }
          }}
        >
          {error && <AppAlert>{error}</AppAlert>}
          <AppLabel>
            Reporting period
            <AppSelect
              value={draft.period}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  period: e.target.value,
                })
              }
            >
              {Object.entries(dashboardPeriods).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </AppSelect>
          </AppLabel>
          {draft.period === 'custom' && (
            <div className="form-row">
              <AppLabel>
                From
                <AppInput
                  type="date"
                  required
                  value={draft.start || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      start: e.target.value,
                    })
                  }
                />
              </AppLabel>
              <AppLabel>
                Through
                <AppInput
                  type="date"
                  required
                  min={draft.start || undefined}
                  value={draft.end || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      end: e.target.value,
                    })
                  }
                />
              </AppLabel>
            </div>
          )}
          <ul className="dashboard-section-options" data-sort-list>
            {draft.order.map((key, index) => (
              <li key={key} data-sort-item>
                <AppLabel className="check">
                  <AppInput
                    type="checkbox"
                    checked={draft.visible.includes(key)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        visible: e.target.checked
                          ? [...draft.visible, key]
                          : draft.visible.filter((x) => x !== key),
                      })
                    }
                  />
                  {dashboardSections[key]}
                </AppLabel>
                <DragHandle
                  name={dashboardSections[key]}
                  index={index}
                  count={draft.order.length}
                  disabled={saving}
                  onMove={(to) =>
                    setDraft({
                      ...draft,
                      order: moveItem(draft.order, index, to),
                    })
                  }
                />
              </li>
            ))}
          </ul>
          <div className="actions">
            <AppButton className="primary" disabled={saving}>
              Save dashboard
            </AppButton>
            <AppButton type="button" disabled={saving} onClick={() => setDraft(defaultDashboard)}>
              Reset layout
            </AppButton>
            <AppButton type="button" disabled={saving} onClick={() => setOpen(false)}>
              Cancel
            </AppButton>
          </div>
        </form>
      )}
    </div>
  );
}
