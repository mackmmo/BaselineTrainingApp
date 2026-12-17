import test from 'node:test';
import assert from 'node:assert/strict';
import { clampZoom, calendarTypeSize, zoomScroll } from '../src/features/calendar/calendarZoom.js';
test('zoom bounds, responsive font sizes, and anchor-preserving scroll', () => {
  assert.equal(clampZoom(0.5), 1);
  assert.equal(clampZoom(5), 3);
  assert.equal(calendarTypeSize(350, 1), 12);
  assert.equal(calendarTypeSize(350, 2), 18);
  assert.equal(calendarTypeSize(2000, 3), 18);
  assert.equal(zoomScroll(100, 50, 1, 2), 250);
  assert.equal(zoomScroll(0, 50, 2, 1), 0);
});
