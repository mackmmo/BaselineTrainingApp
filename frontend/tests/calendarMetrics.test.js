import test from 'node:test';
import assert from 'node:assert/strict';
import {
  baseMetrics,
  assessmentSeries,
  metricData,
  heatColor,
  heatForDate,
} from '../src/features/calendar/calendarMetrics.js';
const metric = (id) => baseMetrics.find((m) => m.id === id);
test('daily RPE averages exclude unfinished sessions and missing scores', () => {
  const sessions = [
    { date: '2026-12-30', status: 'completed', effort: 4 },
    { date: '2026-12-30', status: 'completed', effort: 8 },
    { date: '2026-12-30', status: 'planned', effort: 10 },
    { date: '2026-12-31', status: 'completed', effort: null },
  ];
  const data = metricData(metric('rpe'), sessions);
  assert.equal(data.values.get('2026-12-30'), 6);
  assert.equal(data.values.has('2026-12-31'), false);
  assert.equal(data.min, 1);
  assert.equal(data.max, 10);
});
test('assessment series preserve sides, units and protocols; zero is a result', () => {
  const a = {
    date: '2026-11-26',
    status: 'completed',
    protocol: 'force_sensor',
    measurement: 'peak_force',
    hand: 'separate',
    grip: 'Half crimp',
    edge_mm: '20.0',
    duration_seconds: null,
    unit: 'kg',
    left_load: 0,
    right_load: 50,
  };
  const groups = assessmentSeries([
    a,
    { ...a, unit: 'lb' },
    { ...a, measurement: 'ten_second', duration_seconds: 10 },
    { ...a, status: 'planned' },
  ]);
  assert.equal(groups.length, 6);
  const left = groups.find((x) => x.label.includes('peak · left') && x.unit === 'kgf');
  assert.equal(metricData(left, []).values.get(a.date), 0);
  assert.equal(heatColor(null, 0, 50), null);
  assert.ok(heatColor(0, 0, 0));
});

test('continuous gradients interpolate gaps and share day boundaries without extrapolation', () => {
  const data = {
    values: new Map([
      ['2026-11-01', 2],
      ['2026-11-05', 10],
    ]),
    min: 1,
    max: 10,
  };
  assert.equal(heatForDate('2026-11-03', data).value, 6);
  assert.equal(heatForDate('2026-11-03', data).interpolated, true);
  assert.equal(heatForDate('2026-11-01', data).interpolated, false);
  assert.equal(heatForDate('2026-11-06', data).value, null);
  assert.ok(heatForDate('2026-11-02', data).background.endsWith(heatColor(5, 1, 10) + ')'));
  assert.ok(
    heatForDate('2026-11-03', data).background.startsWith(
      'linear-gradient(90deg,' + heatColor(5, 1, 10),
    ),
  );
});
