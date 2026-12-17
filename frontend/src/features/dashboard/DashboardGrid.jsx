import { dashboardCells, placeWidget } from './dashboardLayout.js';
import { chartLabels } from './chartLabels.js';
import { WidgetSettings } from './WidgetSettings.jsx';
import React, { useState, useRef, useEffect } from 'react';
import { GripVertical, Plus, Settings2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/popover.jsx';
import { Button } from '../../components/ui/button.jsx';
import { AppAlert } from '../../components/app-ui.jsx';
import { dashboardRange, dashboardSections, defaultWidgetWidths } from './dashboardData.js';
import { AnalyticsChart } from './AnalyticsChart.jsx';
import { moveItem } from '../calendar/dayOrder.js';
import { api } from '../../lib/api.js';
export function DashboardGrid({
  settings,
  onChange,
  cards,
  sessions,
  assessments,
  range,
  today,
  scope,
  loading,
}) {
  const [draft, setDraft] = useState(null),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(''),
    [target, setTarget] = useState(null),
    [editingKey, setEditingKey] = useState(null);
  const drag = useRef(null);
  const editing = !!draft,
    value = settings,
    charts = value.charts || [];
  const needsWeight = charts.some(
    (c) => c.metric === 'finger_strength' && c.strength_mode === 'relative',
  );
  const [profile, setProfile] = useState(null);
  const [profileRetry, setProfileRetry] = useState(0);
  useEffect(() => {
    if (!needsWeight) return;
    let active = true;
    setProfile(null);
    const refresh = () => setProfileRetry((n) => n + 1);
    window.addEventListener('checkin-weight-saved', refresh);
    Promise.all([api('profile/'), api('check-ins/weights/')])
      .then(([{ weight, weight_unit }, weights]) => {
        if (active) setProfile({ weight, weight_unit, weights });
      })
      .catch(() => {
        if (active) setProfile({ failed: true });
      });
    return () => {
      active = false;
      window.removeEventListener('checkin-weight-saved', refresh);
    };
  }, [needsWeight, profileRetry]);
  const widthFor = (key) =>
    value.widths?.[key] || defaultWidgetWidths[key] || (key.startsWith('chart:') ? 'half' : 'full');
  const periodFor = (key) => value.widgetPeriods?.[key] || settings;
  async function persist(next) {
    setSaving(true);
    setError('');
    try {
      onChange(await api('dashboard-preferences/', 'PUT', next));
      setDraft(null);
      setEditingKey(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }
  const patchPeriod = (key, patch) =>
    setDraft((d) => ({
      ...d,
      widgetPeriods: {
        ...d.widgetPeriods,
        [key]: {
          period: d.period,
          start: d.start,
          end: d.end,
          ...d.widgetPeriods?.[key],
          ...patch,
        },
      },
    }));
  const keys = [
    ...value.order.filter(
      (k) => !['next', 'upcoming'].includes(k) && value.visible.includes(k) && cards[k],
    ),
    ...charts.map((c) => 'chart:' + c.id),
  ];
  const order = [...new Set([...(value.layout || []).filter((k) => keys.includes(k)), ...keys])];
  const move = (from, to) => persist({ ...settings, layout: moveItem(order, from, to) });
  const patchChart = (id, patch) =>
    setDraft((d) => ({
      ...d,
      charts: d.charts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  function start(key) {
    setEditingKey(key);
    setDraft({
      ...settings,
      charts: settings.charts || [],
      widths: { ...defaultWidgetWidths, ...settings.widths },
    });
    setError('');
  }
  const current = draft?.charts.find((chart) => 'chart:' + chart.id === editingKey);
  const existing = !current || charts.some((chart) => chart.id === current.id);
  function remove() {
    const { [editingKey]: removedWidth, ...widths } = settings.widths || {};
    const { [editingKey]: removedPeriod, ...widgetPeriods } = settings.widgetPeriods || {};
    persist(
      current
        ? {
            ...settings,
            widths,
            widgetPeriods,
            layout: order.filter((key) => key !== editingKey),
            charts: charts.filter((chart) => chart.id !== current.id),
          }
        : { ...settings, visible: settings.visible.filter((key) => key !== editingKey) },
    );
  }
  return (
    <section className="dashboard-builder">
      {draft && (
        <WidgetSettings
          sessions={sessions}
          widget={editingKey}
          chart={current}
          draft={draft}
          setDraft={setDraft}
          period={draft.widgetPeriods?.[editingKey] || draft}
          patchPeriod={patchPeriod}
          width={draft.widths?.[editingKey] || widthFor(editingKey)}
          patchChart={patchChart}
          saving={saving}
          error={error}
          onCancel={() => {
            setError('');
            setDraft(null);
            setEditingKey(null);
          }}
          onRemove={existing ? remove : null}
          onSave={() => persist({ ...draft, layout: existing ? order : draft.layout })}
        />
      )}
      {!editing && error && <AppAlert>{error}</AppAlert>}
      <div className="dashboard-widget-grid">
        {dashboardCells(order, widthFor).map((cell, position) => {
          const { key, index } = cell;
          if (!key)
            return (
              <AddWidget
                key={'add:' + position}
                cell={cell}
                disabled={loading || saving || editing}
                canChart={charts.length < 12}
                visible={value.visible}
                onAdd={(id) =>
                  persist(
                    placeWidget(
                      { ...settings, visible: [...settings.visible, id] },
                      order,
                      id,
                      cell,
                    ),
                  )
                }
                onChart={() => {
                  const id = crypto.randomUUID();
                  setError('');
                  setDraft(
                    placeWidget(
                      {
                        ...settings,
                        charts: [
                          ...charts,
                          {
                            id,
                            title: 'Training time',
                            metric: 'time',
                            group: 'activity',
                            type: 'bar',
                          },
                        ],
                      },
                      order,
                      'chart:' + id,
                      cell,
                    ),
                  );
                  setEditingKey('chart:' + id);
                }}
              />
            );
          const chart = charts.find((c) => 'chart:' + c.id === key),
            name = chart ? chartLabels(chart).title : dashboardSections[key];
          const controls = (
            <>
              {
                <div className="widget-toolbar">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    disabled={loading || saving || editing}
                    style={{ touchAction: 'none' }}
                    aria-label={`Move ${name}`}
                    title="Drag to move; arrow keys also move"
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      drag.current = { index, to: index };
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      if (!drag.current) return;
                      const items = [
                        ...e.currentTarget
                          .closest('.dashboard-widget-grid')
                          .querySelectorAll('[data-widget]'),
                      ];
                      const to = items.findIndex((el) => {
                        const r = el.getBoundingClientRect();
                        return (
                          e.clientX >= r.left &&
                          e.clientX <= r.right &&
                          e.clientY >= r.top &&
                          e.clientY <= r.bottom
                        );
                      });
                      if (to >= 0) {
                        drag.current.to = to;
                        setTarget(to);
                      }
                      if (e.clientY > window.innerHeight - 45) window.scrollBy(0, 12);
                      if (e.clientY < 45) window.scrollBy(0, -12);
                    }}
                    onPointerUp={() => {
                      if (drag.current) move(drag.current.index, drag.current.to);
                      drag.current = null;
                      setTarget(null);
                    }}
                    onPointerCancel={() => {
                      drag.current = null;
                      setTarget(null);
                    }}
                    onKeyDown={(e) => {
                      if (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.key)) {
                        e.preventDefault();
                        move(index, index + (['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 1));
                      }
                    }}
                  >
                    <GripVertical />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    disabled={loading || saving || (editing && editingKey !== key)}
                    aria-label={`Settings for ${name}`}
                    onClick={() =>
                      editingKey === key ? (setDraft(null), setEditingKey(null)) : start(key)
                    }
                  >
                    <Settings2 />
                  </Button>
                </div>
              }
            </>
          );
          return (
            <div
              key={key}
              data-widget={key}
              className={
                'dashboard-widget ' +
                (widthFor(key) === 'half'
                  ? 'widget-half'
                  : widthFor(key) === 'third'
                    ? 'widget-third'
                    : 'widget-full') +
                (target === index ? ' widget-drop-target' : '')
              }
            >
              {chart ? (
                <AnalyticsChart
                  profile={profile}
                  retryProfile={() => setProfileRetry((n) => n + 1)}
                  assessments={assessments}
                  chart={chart}
                  sessions={sessions}
                  range={dashboardRange(periodFor(key), today)}
                  controls={controls}
                />
              ) : (
                React.cloneElement(
                  cards[key],
                  {},
                  <>
                    {controls}
                    {cards[key].props.children}
                  </>,
                )
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function AddWidget({ cell, disabled, canChart, visible, onAdd, onChart }) {
  const [open, setOpen] = useState(false);
  const options = Object.entries(dashboardSections).filter(
    ([key]) => !['next', 'upcoming'].includes(key) && !visible.includes(key),
  );
  if (!canChart && !options.length) return null;
  const label = cell.width
    ? 'Add widget here (' + (cell.width === 'half' ? 'half' : 'one-third') + ' width)'
    : 'Add widget';
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          aria-label={label}
          title={label}
          disabled={disabled}
          className={
            'widget-placeholder widget-' +
            (cell.width || 'full') +
            (cell.mobileOnly ? ' mobile-add-only' : '')
          }
        >
          <Plus className="size-6" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-56 space-y-1">
        {canChart && (
          <Button
            variant="ghost"
            className="w-full justify-start"
            onClick={() => {
              setOpen(false);
              onChart();
            }}
          >
            Chart
          </Button>
        )}
        {options.map(([key, label]) => (
          <Button
            key={key}
            variant="ghost"
            className="w-full justify-start"
            onClick={() => {
              setOpen(false);
              onAdd(key);
            }}
          >
            {label}
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
