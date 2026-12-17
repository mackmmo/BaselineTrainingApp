import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyTimer,
  startTimer,
  stopTimer,
  elapsedMs,
  timerMinutes,
  timerForEntry,
  readTimer,
  cacheTimer,
} from '../src/features/sessions/workoutTimer.js';
import { trainingPresets } from '../src/features/workouts/trainingPresets.js';
test('timer handles pauses, refresh snapshots, background time and clock reversal', () => {
  const running = startTimer(emptyTimer(), 1000);
  assert.equal(elapsedMs(running, 61000), 60000);
  const paused = stopTimer(running, 61000);
  assert.equal(elapsedMs(paused, 999000), 60000);
  const resumed = startTimer(paused, 121000);
  assert.equal(elapsedMs(JSON.parse(JSON.stringify(resumed)), 181000), 120000);
  assert.equal(timerMinutes(resumed, 181000), 2);
  assert.equal(stopTimer(resumed, 181000).started_at, 1000);
  assert.equal(stopTimer(resumed, 181000).stopped_at, 181000);
  assert.equal(elapsedMs(running, 500), 0);
  assert.equal(timerMinutes(emptyTimer()), null);
});
test('cache prefers newer session timing, tolerates missing storage and malformed data', () => {
  const map = new Map();
  globalThis.localStorage = { getItem: (k) => map.get(k), setItem: (k, v) => map.set(k, v) };
  const local = startTimer(emptyTimer(), 2000);
  cacheTimer('user', 1, local);
  assert.deepEqual(readTimer('user', 1, {}), local);
  const server = stopTimer(local, 5000);
  assert.deepEqual(readTimer('user', 1, server), server);
  assert.equal(readTimer('other-user', 1, {}).started_at, null);
  delete globalThis.localStorage;
  assert.equal(cacheTimer('user', 1, local), false);
  assert.equal(readTimer('user', 1, server).updated_at, 5000);
});
test('warmups are explicit presets in their own category', () => {
  assert.ok(trainingPresets.some((p) => p.group === 'Warm-up'));
  for (const p of trainingPresets.filter((p) => p.group !== 'Warm-up'))
    assert.ok(
      p.exercises.every((x) => !/warm[ -]?up/i.test(x.name)),
      p.id,
    );
});

test('session entry starts fresh plans, preserves pauses and resumes queued workouts', () => {
  const paused = stopTimer(startTimer(emptyTimer(), 1000), 61000);
  const record = { id: 42, timer: paused, status: 'in_progress' };
  const enter = (status, fromQueue = false) =>
    timerForEntry({ ...record, status }, 'test', fromQueue, 100000);
  assert.equal(enter('planned').elapsed_ms, 0);
  assert.equal(enter('planned').running_since, 100000);
  assert.equal(enter('in_progress').running_since, null);
  assert.equal(elapsedMs(enter('in_progress', true), 101000), 61000);
  assert.equal(enter('completed', true).running_since, null);
});
