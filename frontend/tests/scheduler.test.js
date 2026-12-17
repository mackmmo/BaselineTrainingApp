import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { dateKey } from '../src/lib/dates.js';
import { initialSchedule, schedulerReducer } from '../src/features/calendar/schedulerState.js';

const today = '2026-12-16';
const initial = initialSchedule(new Date(2026, 11, 16));
const apply = (state, ...actions) => actions.reduce(schedulerReducer, state);
const entered = apply(initial, { type: 'enter', today });
const cycle = { id: 9, start: '2027-01-10', end: '2027-02-10', name: 'Winter' };

test('Home edit opens the requested date without carrying over a cycle filter or planning mode', () => {
  const filtered = apply(entered, { type: 'filter', cycle }, { type: 'schedule', choice: 'limit' });
  assert.equal(filtered.cycleId, '9');
  assert.equal(filtered.selected, cycle.start);
  assert.equal(filtered.planning, 'limit');
  const edited = apply(filtered, { type: 'editDay', date: today, mobile: true });
  assert.equal(edited.cycleId, '');
  assert.equal(edited.selected, today);
  assert.equal(dateKey(edited.month), '2026-12-01');
  assert.equal(edited.planning, false);
  assert.equal(edited.mobileDetail, true);
  assert.equal(apply(edited, { type: 'view', view: 'month' }).mobileDetail, false);
});

test('cycle range selection keeps the calendar visible until both dates are picked', () => {
  const first = apply(
    entered,
    { type: 'schedule', choice: 'cycles' },
    { type: 'cycleMode', mode: 'plan' },
    { type: 'pickDates' },
    { type: 'pick', date: '2026-12-28', mobile: true },
  );
  assert.equal(first.rangeAnchor, '2026-12-28');
  assert.equal(first.mobileDetail, false);
  const second = apply(first, { type: 'pick', date: today, mobile: true });
  assert.deepEqual(second.cycleRange, { start: today, end: '2026-12-28' });
  assert.equal(second.mobileDetail, true);
  assert.equal(second.rangeAnchor, null);
  const overview = apply(first, { type: 'view', view: 'quarter' });
  assert.equal(overview.rangeAnchor, null);
  assert.equal(overview.tab, 'day');
  assert.equal(overview.cycleRange, null);
});

test('Schedule uses the displayed month and goal edits only move the calendar when requested', () => {
  const next = apply(entered, { type: 'month', month: new Date(2027, 0, 1) });
  assert.equal(apply(next, { type: 'schedule', choice: 'day' }).selected, '2027-01-01');
  const draft = apply(entered, { type: 'schedule', choice: 'goal' });
  assert.deepEqual(draft.goalDraft, { date: today });
  assert.equal(apply(draft, { type: 'savedGoal' }).selected, today);
  const updated = apply(draft, { type: 'savedGoal', date: cycle.start });
  assert.equal(updated.selected, cycle.start);
  assert.equal(updated.goalDraft, null);
  assert.equal(dateKey(updated.month), '2027-01-01');
  assert.deepEqual(apply(updated, { type: 'reset', now: new Date(2026, 11, 16) }), initial);
});

test('Scheduler shows day actions, workout and climb planning after completion, and cycle controls', async (t) => {
  const vite = await createServer({
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => vite.close());
  const { TrainingContext } = await vite.ssrLoadModule('/src/providers/TrainingProvider.jsx');
  const load = (name) => vite.ssrLoadModule('/src/features/calendar/' + name);
  const { useScheduler } = await load('useScheduler.js');
  const { SchedulerScreen, SchedulerActions } = await load('SchedulerScreen.jsx');
  const sessions = [
    {
      date: today,
      id: 7,
      status: 'completed',
      kind: 'climbing',
      name: 'Wall Crawl',
      climbs: [],
      actual_minutes: 4,
    },
  ];
  const data = { sessions, assessments: [], cycles: [cycle], goals: [], page: 'calendar' };
  function Screen({ state }) {
    const scheduler = { ...useScheduler({ page: data.page }), ...state };
    return createElement(
      'main',
      null,
      createElement(SchedulerActions, { scheduler }),
      createElement(SchedulerScreen, {
        ...data,
        scheduler,
        sessionFlow: {},
        today,
        workouts: [{ id: 3, name: 'Block pulls' }],
      }),
    );
  }
  const render = (state) =>
    renderToStaticMarkup(
      createElement(TrainingContext.Provider, { value: data }, createElement(Screen, { state })),
    );
  const day = render(entered);
  assert.match(day, /Add activity/);
  assert.match(day, /Wall Crawl/);
  const planner = render(apply(entered, { type: 'schedule', choice: 'day' }));
  assert.match(planner, /Block pulls/);
  assert.match(planner, />Climbing</);
  assert.doesNotMatch(planner, />Assessment</);
  assert.match(
    render(apply(entered, { type: 'schedule', choice: 'cycles' })),
    /Plan a training cycle/,
  );
});
