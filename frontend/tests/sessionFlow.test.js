import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { plannedTraining } from '../src/features/calendar/dayOrder.js';
import { nextSession } from '../src/features/dashboard/homeData.js';

const date = '2026-12-13';
const finished = { date, id: 1, status: 'completed', kind: 'training', actual_minutes: 37 };

test('after a completed session, only new planned training can receive another workout', () => {
  const climb = { date, id: 2, kind: 'climbing', status: 'planned' };
  const training = { date, id: 3, kind: 'training', status: 'planned' };
  assert.equal(plannedTraining([finished, climb], date), undefined);
  assert.equal(plannedTraining([finished, climb, training], date), training);
  assert.equal(nextSession([finished, climb]), climb);
  assert.equal(nextSession([finished, training]), training);
});

test('session entry and day planner render after a completed session', async (t) => {
  const vite = await createServer({
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => vite.close());
  const { TrainingContext } = await vite.ssrLoadModule('/src/providers/TrainingProvider.jsx');
  const load = (path) => vite.ssrLoadModule('/src/features/' + path);
  const { DayPlanner } = await load('calendar/DayPlanner.jsx');
  const { useSession } = await load('sessions/useSession.js');
  const { SessionScreen } = await load('sessions/SessionScreen.jsx');
  const sessions = [finished];
  function Planner() {
    const sessionFlow = useSession({ page: 'calendar' });
    return createElement(DayPlanner, {
      sessions,
      date,
      allowAssessment: false,
      onAssessment: sessionFlow.openAssessment,
      workouts: [{ id: 5, name: 'Block pulls' }],
    });
  }
  const html = renderToStaticMarkup(
    createElement(
      TrainingContext.Provider,
      { value: { sessions, assessments: [] } },
      createElement(Planner),
    ),
  );
  assert.match(html, />Add workout</);
  assert.match(html, /Block pulls/);
  assert.match(html, />Climbing</);
  assert.doesNotMatch(html, />Assessment</);

  const activeSession = {
    date,
    id: 2,
    name: 'Wall Crawl',
    kind: 'climbing',
    status: 'in_progress',
    scope_name: 'Wall Crawl',
    climbing_type: 'bouldering',
    climbing_location: 'indoor',
    timer: { elapsed_ms: 0, running_since: null },
    climbs: [],
    notes: '',
  };
  const screen = renderToStaticMarkup(
    createElement(SessionScreen, {
      sessions: [...sessions, activeSession],
      page: 'session',
      sessionFlow: {
        activeSession,
        origin: 'calendar',
        upcoming: [{ record: { kind: 'climbing', name: 'Perfect repeats' } }],
      },
    }),
  );
  assert.match(screen, /Finish activity/);
  assert.match(screen, /Perfect repeats/);
  assert.match(screen, /Scheduler/);
});
