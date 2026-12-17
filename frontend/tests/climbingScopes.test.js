import test from 'node:test';
import { fourByFourWeeks, scopesForActivity } from '../src/features/sessions/climbingScopes.js';

test('activity gates preset and custom scopes, with Wall Crawl shared', () => {
  const options = [...scopes, { id: 'custom:1', activity: 'route_climbing' }];
  assert.deepEqual(scopesForActivity(options, ''), []);
  for (const activity of ['bouldering', 'route_climbing']) {
    const ids = scopesForActivity(options, activity).map((s) => s.id);
    assert.ok(ids.includes('wall-crawl'));
    assert.equal(ids.includes('4x4'), activity === 'bouldering');
    assert.equal(ids.includes('doubles'), activity === 'route_climbing');
    assert.equal(ids.includes('custom:1'), activity === 'route_climbing');
  }
});

test('archive scopes preserve the progression and distinguish problems from laps', () => {
  const four = scopes.find((s) => s.id === '4x4'),
    doubles = scopes.find((s) => s.id === 'doubles');
  assert.equal(four.activity, 'bouldering');
  assert.deepEqual(fourByFourWeeks, [
    [2, 120],
    [3, 120],
    [4, 180],
    [4, 120],
    [3, 60],
    [2, 60],
  ]);
  assert.match(scopeSummary('bouldering', four.params), /2 sets · 4 problems per set · 2 min rest/);
  assert.equal(doubles.activity, 'route_climbing');
  assert.match(
    scopeSummary('rope', doubles.params),
    /2 sets · 2 laps per set · 15 min rest.*top rope/,
  );
});
import assert from 'node:assert/strict';
import {
  previousClimbs,
  scopes,
  mediumFields,
  limitMinutes,
  scopeSummary,
  wallMinutes,
} from '../src/features/sessions/climbingScopes.js';

test('Wall Crawl counts exactly two 50 second rounds and rests only between them', () => {
  const params = { rounds: 2, round_seconds: 50, rest: 15 };
  assert.equal(wallMinutes(params), 2);
  assert.match(scopeSummary('bouldering', params), /2 × 50s/);
});

test('Limit implies bouldering without a medium and has no automatic warmup', () => {
  const limit = scopes.find((s) => s.id === 'limit');
  assert.equal(limit.activity, 'bouldering');
  assert.deepEqual(limit.params, { time_duration_at_limit: 45 });
  assert.equal(limitMinutes({ time_duration_at_limit: '32' }), 32);
  assert.equal(
    scopeSummary('bouldering', {
      target_grade: 'V9',
      time_duration_at_limit: 32,
      rest_between_limit_attempts: 180,
    }),
    'Target V9 · 32 min at limit · 180s rest between attempts',
  );
  assert.deepEqual(mediumFields(limit.activity, '', 'kilter', 'sport'), {
    climbing_location: '',
    climbing_type: 'bouldering',
    board_type: '',
  });
  assert.equal(mediumFields('route_climbing', 'outdoor', '', 'trad').climbing_type, 'trad');
});

test('basic warmups default to 30 minutes and Wall Crawl uses two timed rounds with one rest', () => {
  const warmups = scopes.filter((s) => s.id.endsWith('-warmup') || s.id === 'wall-crawl');
  assert.deepEqual(
    warmups.map((s) => s.activity),
    ['route_climbing', 'bouldering', 'both'],
  );
  for (const entry of warmups.slice(0, 2)) {
    assert.equal(entry.minutes, 30);
    assert.deepEqual(entry.params, {});
  }
  const wall = warmups[2].params;
  assert.equal(wallMinutes(wall), 2);
  assert.equal(wallMinutes({ ...wall, rest: 90 }), 4);
  assert.match(scopeSummary('rope', wall), /2 × 50s · 7\/10.*Open feet/);
  assert.equal(
    scopeSummary('rope', { grade_from: '5.6', grade_to: '5.9', climbs: 3, rest: 90 }),
    '5.6–5.9 · 3 routes · 90s rest',
  );
});

test('previous list uses only the most recent matching completed session, without results', () => {
  const base = {
    kind: 'climbing',
    date: '2026-12-13',
    status: 'completed',
    climbing_scope: 'limit',
    ...mediumFields('bouldering', 'board', 'kilter'),
  };
  const row = {
    name: 'Roof',
    grade_system: 'v',
    grade: 'V8',
    tags: ['Sharp'],
    check: { elapsed: 1200 },
    outcome: 'flash',
  };
  const sessions = [
    {},
    {},
    { board_type: 'moon' },
    { climbing_scope: '' },
    { status: 'planned' },
    { date: '2026-12-14' },
  ].map((overrides, id) => ({
    ...base,
    id,
    climbs: [{ ...row, name: 'Roof ' + id }],
    ...overrides,
  }));
  assert.deepEqual(previousClimbs(sessions, { ...base, id: 9 }), [
    { name: 'Roof 1', grade: 'V8', tags: ['Sharp'] },
  ]);
});
