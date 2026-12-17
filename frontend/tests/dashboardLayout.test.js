import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardCells, placeWidget } from '../src/features/dashboard/dashboardLayout.js';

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
