import test from 'node:test';
import assert from 'node:assert/strict';
import { assessmentChartData } from '../src/features/dashboard/assessmentChartData.js';
const record = {
  status: 'completed',
  date: '2026-12-11',
  protocol: 'force_sensor',
  measurement: 'ten_second',
  grip: 'Half crimp',
  edge_mm: 20,
  hand: 'separate',
  unit: 'kg',
  left_load: 40,
  right_load: 50,
  bodyweight: 80,
};
const profile = { weight: '80.00', weight_unit: 'kg' };
const range = { start: '2026-12-01', end: '2026-12-31' };
test('separate force series convert units and reject mismatched setups and scheduled results', () => {
  const rows = [
    record,
    { ...record, status: 'planned' },
    { ...record, edge_mm: 10 },
    { ...record, grip: 'Open hand' },
    { ...record, measurement: 'peak_force' },
  ];
  const result = assessmentChartData(rows, { unit: 'lb' }, range);
  assert.equal(result.data.length, 1);
  assert.ok(Math.abs(result.data[0].left - 88.1849) < 0.001);
  assert.ok(Math.abs(result.data[0].right - 110.2311) < 0.001);
});
test('relative force uses profile weight and combined requires both sides', () => {
  const result = assessmentChartData(
    [record, { ...record, bodyweight: null }, { ...record, hand: 'left', load: 70 }],
    { strength_mode: 'relative', hand_display: 'combined' },
    range,
    profile,
  );
  assert.equal(result.data[0].combined, 1.125);
  assert.equal(result.missingWeight, false);
  const separate = assessmentChartData([record], { strength_mode: 'relative' }, range, profile);
  assert.equal(separate.data[0].left, 0.5);
  assert.equal(separate.data[0].right, 0.625);
  assert.equal(
    assessmentChartData(
      [{ ...record, left_load: 0, right_load: 0 }],
      { hand_display: 'combined' },
      range,
    ).data[0].combined,
    0,
  );
  assert.equal(
    assessmentChartData([{ ...record, left_load: null }], { hand_display: 'combined' }, range).data
      .length,
    0,
  );
});
test('date grouping averages within the selected period without filling missing hands', () => {
  const result = assessmentChartData(
    [
      record,
      { ...record, date: '2026-12-12', hand: 'left', load: 60 },
      { ...record, date: '2025-12-11' },
    ],
    { group: 'week' },
    range,
  );
  assert.deepEqual(result.data, [{ label: '2026-12-07', left: 50, right: 50 }]);
});
test('S:W centers both hands with six evenly spaced percentage lines', () => {
  const row = { ...record, unit: 'lb', bodyweight: 173, left_load: 134, right_load: 150 };
  const { scale } = assessmentChartData([row], { strength_mode: 'relative' }, range, {
    weight: 173,
    weight_unit: 'lb',
  });
  assert.deepEqual(scale.ticks, [0.7, 0.75, 0.8, 0.85, 0.9, 0.95]);
  assert.equal(assessmentChartData([row], {}, range).scale, null);
});
test('S:W includes zero, single results and combined readings above bodyweight', () => {
  const chart = { strength_mode: 'relative', hand_display: 'combined' };
  const { scale } = assessmentChartData(
    [record, { ...record, date: '2026-12-12', left_load: 0, right_load: 0 }],
    chart,
    range,
    profile,
  );
  assert.equal(scale.domain[0], 0);
  assert.ok(scale.domain[1] > 1.125);
  const single = assessmentChartData([record], chart, range, profile).scale;
  assert.ok(single.domain[0] < 1.125 && single.domain[1] > 1.125);
  assert.equal(assessmentChartData([{ ...record, bodyweight: null }], chart, range).scale, null);
});

test('profile weight applies to every date even when recorded weights differ or are missing', () => {
  const chart = { strength_mode: 'relative' };
  const rows = [
    { ...record, unit: 'lb', left_load: 121, right_load: 119.7, bodyweight: null },
    { ...record, date: '2026-12-12', bodyweight: 60 },
  ];
  const pounds = assessmentChartData(rows, chart, range, { weight: '173.00', weight_unit: 'lb' });
  assert.equal(pounds.data.length, 2);
  assert.equal((pounds.data[0].left * 100).toFixed(1), '69.9');
  assert.equal((pounds.data[0].right * 100).toFixed(1), '69.2');
  assert.ok(Math.abs(pounds.data[1].left - (40 * 2.2046226218) / 173) < 1e-9);
  const kg = assessmentChartData(rows, chart, range, profile);
  assert.ok(Math.abs(kg.data[0].right - 119.7 / 2.2046226218 / 80) < 1e-9);
  assert.equal(kg.data[1].left, 0.5);
});
test('no assessment weight fallback when profile weight is unavailable', () => {
  for (const weight of [null, 0, '', -1, undefined]) {
    const result = assessmentChartData([record], { strength_mode: 'relative' }, range, {
      ...profile,
      weight,
    });
    assert.equal(result.missingWeight, true);
    assert.deepEqual(result.data, []);
  }
});

test('S:W uses dated weigh-ins before averaging and falls back to profile for older tests', () => {
  const weights = [
    { recorded_date: '2026-12-13', weight: 200, weight_unit: 'kg' },
    { recorded_date: '2026-12-12', weight: 100, weight_unit: 'kg' },
    { recorded_date: '2026-12-12', weight: 90, weight_unit: 'kg' },
    { recorded_date: '2026-12-10', weight: 110.23113109, weight_unit: 'lb' },
  ];
  const rows = [{ ...record, date: '2026-12-09' }, record, { ...record, date: '2026-12-12' }];
  const chart = { strength_mode: 'relative' };
  const daily = assessmentChartData(rows, chart, range, { ...profile, weights });
  assert.deepEqual(
    daily.data.map((x) => Number(x.left.toFixed(3))),
    [0.5, 0.8, 0.4],
  );
  const week = assessmentChartData(rows, { ...chart, group: 'week' }, range, { weights });
  assert.equal(week.omitted, 1);
  assert.equal(week.data[0].left.toFixed(3), '0.600');
  assert.equal(assessmentChartData(rows, {}, range, { weights }).data[1].left, 40);
});
