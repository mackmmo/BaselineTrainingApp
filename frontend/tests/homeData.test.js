import test from 'node:test';
import assert from 'node:assert/strict';
import { nextUnstarted, goalDays, forcePRs } from '../src/features/dashboard/homeData.js';
test('next unstarted includes overdue and skips completed or in-progress workouts', () => {
  const rows = [
    { id: 1, status: 'planned', date: '2027-01-01' },
    { id: 2, status: 'completed', date: '2026-01-01' },
    { id: 3, status: 'planned', date: '2026-12-01' },
    { id: 4, status: 'in_progress', date: '2026-11-01' },
  ];
  assert.equal(nextUnstarted(rows).id, 3);
  assert.equal(nextUnstarted([]), null);
  assert.equal(goalDays('2026-12-09', '2026-12-24'), 15);
  assert.equal(goalDays('2026-12-09', '2026-12-09'), 0);
});
test('PRs ignore scheduled results and keep setups and hands separate', () => {
  const a = {
    status: 'completed',
    protocol: 'force_sensor',
    measurement: 'peak_force',
    grip: 'Half crimp',
    edge_mm: 20,
    unit: 'kg',
    hand: 'separate',
    left_load: 30,
    right_load: 35,
    date: '2026-12-01',
  };
  const groups = forcePRs([
    a,
    { ...a, left_load: 34, right_load: 32, date: '2026-12-05' },
    { ...a, measurement: 'ten_second', left_load: 25, right_load: 28 },
    { ...a, status: 'planned', left_load: 99 },
    { ...a, edge_mm: 10, left_load: 20 },
    { ...a, unit: 'lb', left_load: 100 },
  ]);
  assert.equal(groups.length, 3);
  const g = groups.find((g) => g.label === 'Half crimp · 20 mm · kgf');
  assert.equal(g.records['peak_force:left'].value, 34);
  assert.equal(g.records['peak_force:right'].value, 35);
  assert.equal(g.records['ten_second:left'].value, 25);
});

import { upcomingWeek } from '../src/features/dashboard/homeData.js';
test('weekly snapshot is Monday through Sunday and includes completed sessions', () => {
  const rows = [
    { id: 1, status: 'planned', date: '2026-12-28' },
    { id: 2, status: 'planned', date: '2027-01-03' },
    { id: 3, status: 'planned', date: '2027-01-04' },
    { id: 4, status: 'planned', date: '2026-12-27' },
    { id: 5, status: 'completed', date: '2026-12-29' },
  ];
  assert.deepEqual(
    upcomingWeek(rows, '2027-01-01').map((s) => s.id),
    [1, 5, 2],
  );
});

import { sessionActivityTitle } from '../src/features/dashboard/homeData.js';
test('next session title lists unique active activities instead of the first workout name', () => {
  const session = {
    name: 'First workout',
    workouts: [
      { exercises: [{ activity: 'hangboarding' }, { activity: 'strength' }] },
      { exercises: [{ activity: 'strength' }, { activity: 'physical_therapy' }] },
      { dropped: true, exercises: [{ activity: 'recovery' }] },
    ],
  };
  assert.equal(sessionActivityTitle(session), 'Hangboarding · Strength · Physical Therapy');
  assert.equal(
    sessionActivityTitle({ kind: 'climbing', climbing_type: 'sport' }),
    'Sport climbing',
  );
  assert.equal(sessionActivityTitle({ workouts: [] }), 'No activities');
});
import { nextSession } from '../src/features/dashboard/homeData.js';
test('dropping the last planned workout advances Next Session without hiding climbs', () => {
  const empty = { id: 1, date: '2026-12-10', status: 'planned', workouts: [{ dropped: true }] };
  const climb = { id: 2, date: '2026-12-11', status: 'planned', kind: 'climbing', workouts: [] };
  assert.equal(nextSession([empty, climb]), climb);
});
test('home prioritizes the active session and returns an aborted session to next', () => {
  const current = { id: 1, date: '2026-12-11', status: 'in_progress' },
    tomorrow = { id: 2, date: '2026-12-12', status: 'planned' };
  assert.equal(nextSession([tomorrow, current]).id, 1);
  assert.equal(nextSession([tomorrow, { ...current, status: 'planned' }]).id, 1);
  assert.equal(nextSession([tomorrow, { ...current, status: 'completed' }]).id, 2);
});

import { futurePlan } from '../src/features/dashboard/homeData.js';
test('future sessions are preview-only after today finishes and unlock on the local date', () => {
  const today = '2026-12-31',
    done = { id: 1, status: 'completed', date: today };
  for (const kind of ['training', 'climbing']) {
    const future = { id: 2, status: 'planned', date: '2027-01-01', kind };
    assert.equal(futurePlan(nextSession([done, future]), today), true);
    assert.equal(futurePlan(future, '2027-01-01'), false);
    const second = { ...future, id: 3, date: today };
    assert.equal(nextSession([done, future, second]), second);
    assert.equal(futurePlan(second, today), false);
    assert.equal(futurePlan({ ...future, status: 'completed' }, today), false);
  }
});
