import test from 'node:test';
import assert from 'node:assert/strict';
import {
  prescriptionFor,
  prescriptionSummary,
  withPrescription,
} from '../src/features/workouts/prescription.js';

test('legacy defaults prefill ranges and existing overrides win without duplicate targets', () => {
  const old = {
    name: 'Push-up',
    target: '3 × 8–12 · 60–90s rest · controlled movement',
    config: { sets: 4, weight: 20, unit: 'lb' },
  };
  const p = prescriptionFor(old);
  assert.equal(p.sets, '4');
  assert.equal(p.reps, '8–12');
  assert.equal(p.rest_seconds, '60–90');
  const edited = withPrescription(old, { ...p, sets: '5', reps: '6' });
  assert.equal(edited.config, undefined);
  assert.equal(
    prescriptionSummary(edited),
    'Sets: 5 · Reps: 6 · Rest (s): 60–90 · Load / assistance: 20 lb · controlled movement',
  );
  assert.equal(prescriptionFor(JSON.parse(JSON.stringify(edited))).sets, '5');
  assert.equal(
    prescriptionSummary({ ...edited, prescription: { ...edited.prescription, sets: '' } }).includes(
      'Sets:',
    ),
    false,
  );
});
test('repeaters keep work, interval rest and set rest separate', () => {
  const p = prescriptionFor({
    target:
      '3 sets × 5 rounds each side · 7s lift / 13s rest · 3 min between sets · use 20 mm edge',
  });
  assert.equal(p.sets, '3');
  assert.equal(p.rounds, '5');
  assert.equal(p.hold_seconds, '7');
  assert.equal(p.rest_seconds, '13');
  assert.equal(p.set_rest_seconds, '180');
  assert.equal(p.notes, 'each side · use 20 mm edge');
});
test('duration, custom isometrics, and explicit preparation retain their meaning', () => {
  assert.equal(
    prescriptionFor({ target: '45 minutes · 1 boulder · rest as long as needed' }).duration_minutes,
    '45',
  );
  assert.equal(prescriptionFor({ target: '20 sec x 3' }).hold_seconds, '20');
  const p = prescriptionFor({ target: '2 easy warm-up sets × 8, then 3 × 8 · 60–90s rest' });
  assert.equal(p.sets, '3');
  assert.equal(p.reps, '8');
  assert.match(p.notes, /2 easy warm-up sets/);
});
