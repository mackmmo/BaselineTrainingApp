import test from 'node:test';
import assert from 'node:assert/strict';
import { indicatorValue } from '../src/features/dashboard/dashboardData.js';
import {
  dashboardCells,
  placeWidget,
  addChart,
  removeWidget,
  visibleWidgetOrder,
  widgetWidth,
} from '../src/features/dashboard/dashboardLayout.js';

const gaps = (widths) => dashboardCells(widths, (x) => x).filter((cell) => cell.width);
test('fill usable gaps before a full row and at the end', () => {
  assert.deepEqual(gaps(['half', 'full', 'third']), [
    { index: 1, width: 'half' },
    { index: 3, width: 'third' },
    { index: 3, width: 'third' },
  ]);
  assert.deepEqual(gaps(['third', 'half', 'full']), []);
  assert.deepEqual(gaps(['half', 'half', 'third', 'third', 'third']), []);
});
test('empty and full grids still offer an add button', () => {
  for (const order of [[], ['full'], ['half', 'half']]) {
    assert.deepEqual(dashboardCells(order, (x) => x).at(-1), {
      index: order.length,
      mobileOnly: false,
    });
  }
});
test('insert chart or restored widget at chosen position with matching width', () => {
  const settings = { widths: { a: 'half', b: 'full' } };
  const order = ['a', 'b'];
  const slot = dashboardCells(order, (k) => settings.widths[k])[1];
  for (const key of ['chart:1', 'time']) {
    const next = placeWidget(settings, order, key, slot);
    assert.deepEqual(next.layout, ['a', key, 'b']);
    assert.equal(next.widths[key], 'half');
  }
  assert.deepEqual(order, ['a', 'b']);
});

test('saved order ignores fixed header items, hidden cards, missing charts and duplicates', () => {
  const settings = {
    visible: ['next', 'progress', 'time', 'sessions'],
    order: ['next', 'progress', 'time', 'rpe', 'sessions'],
    layout: ['chart:gone', 'next', 'sessions', 'sessions', 'chart:1'],
    charts: [{ id: '1' }],
  };
  assert.deepEqual(
    visibleWidgetOrder(settings, {
      next: true,
      progress: false,
      time: true,
      rpe: true,
      sessions: true,
    }),
    ['sessions', 'chart:1', 'time'],
  );
});

test('chart creation and deletion leave the saved settings and unrelated widgets intact', () => {
  const settings = {
    visible: ['time'],
    widths: { time: 'half' },
    widgetPeriods: { time: { period: 'week' } },
  };
  const draft = addChart(settings, ['time'], { index: 0, width: 'third' }, 'abc');
  assert.deepEqual(draft.layout, ['chart:abc', 'time']);
  assert.equal(widgetWidth(draft, 'chart:abc'), 'third');
  assert.equal(widgetWidth(settings, 'chart:abc'), 'half');
  assert.equal(settings.charts, undefined);
  draft.widgetPeriods = { ...draft.widgetPeriods, 'chart:abc': { period: 'year' } };
  const removed = removeWidget(draft, draft.layout, 'chart:abc');
  assert.deepEqual(removed, { ...settings, charts: [], layout: ['time'] });
  assert.equal(draft.charts.length, 1);
  const hidden = removeWidget(settings, ['time'], 'time');
  assert.deepEqual(hidden, { ...settings, visible: [] });
});

test('indicators ignore planned time and exclude unrated sessions from the RPE average', () => {
  const completed = [
    { timer: { started_at: 0, elapsed_ms: 3600000 }, actual_minutes: 2, effort: 6 },
    { actual_minutes: 25, effort: 9 },
    { minutes: 90 },
  ];
  assert.equal(indicatorValue('sessions', completed), 3);
  assert.equal(indicatorValue('time', completed), '1h 25m');
  assert.equal(indicatorValue('rpe', completed), '7.5');
  assert.equal(indicatorValue('rpe', []), '—');
});
