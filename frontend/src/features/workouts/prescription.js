// Legacy target text is read once into editable fields. Saved prescriptions never
// fall back to it: clearing a field must not resurrect an old default.
export const prescriptionFields = {
  sets: 'Sets',
  reps: 'Reps',
  rounds: 'Rounds',
  hold_seconds: 'Hold / work (s)',
  rest_seconds: 'Rest (s)',
  set_rest_seconds: 'Rest between sets (s)',
  duration_minutes: 'Duration (min)',
  weight: 'Load / assistance',
  intensity: 'Intensity',
};
const number = String.raw`\d+(?:\.\d+)?(?:[–-]\d+(?:\.\d+)?)?`;
const seconds = (value, unit) =>
  /min/i.test(unit)
    ? value
        .split(/[–-]/)
        .map((x) => Number(x) * 60)
        .join('–')
    : value;

export function prescriptionFor(exercise) {
  if (exercise.prescription) return { ...exercise.prescription };
  const p = { unit: exercise.config?.unit || 'kg' };
  let text = exercise.target || '';
  const take = (pattern, apply) => {
    text = text.replace(pattern, (...args) => {
      apply(...args);
      return '';
    });
  };
  take(
    new RegExp(
      `(?:^|then\\s+)(${number})\\s*(?:sets?\\s*)?[×x]\\s*(${number})\\s*(seconds?|s\\b|rounds?)?`,
      'i',
    ),
    (_, sets, value, unit) => {
      p.sets = sets;
      p[unit?.startsWith('s') ? 'hold_seconds' : unit?.startsWith('round') ? 'rounds' : 'reps'] =
        value;
    },
  );
  if (!p.sets)
    take(
      new RegExp(`(${number})\\s*(?:sec(?:onds?)?|s)\\s*[×x]\\s*(${number})`, 'i'),
      (_, hold, sets) => {
        p.hold_seconds = hold;
        p.sets = sets;
      },
    );
  if (!p.reps)
    take(/Up to (\d+) (?:controlled reps|slow rotations)/i, (_, v) => {
      p.reps = `Up to ${v}`;
    });
  take(
    new RegExp(
      `(${number})\\s*(s|seconds?|min(?:utes?)?)\\s+(?:hang|lift)\\s*/\\s*(${number})\\s*(s|seconds?)\\s+rest`,
      'i',
    ),
    (_, work, u, rest) => {
      p.hold_seconds = seconds(work, u);
      p.rest_seconds = rest;
    },
  );
  take(
    new RegExp(`(${number})\\s*(seconds?|s\\b|min(?:utes?)?)\\s+(?:rest\\s+)?between sets`, 'i'),
    (_, v, u) => {
      p.set_rest_seconds = seconds(v, u);
    },
  );
  take(new RegExp(`(${number})\\s*(seconds?|s\\b|min(?:utes?)?)\\s+rest(?:s)?`, 'i'), (_, v, u) => {
    p.rest_seconds = seconds(v, u);
  });
  take(new RegExp(`(${number})\\s*s\\s+hold`, 'i'), (_, v) => {
    p.hold_seconds = v;
  });
  take(new RegExp(`^(${number})\\s*min(?:utes?)?\\b`, 'i'), (_, v) => {
    p.duration_minutes = v;
  });
  take(/(\d+% perceived intensity)/i, (_, v) => {
    p.intensity = v;
  });
  p.notes = text
    .replace(/^\s*·|·\s*$/g, '')
    .split('·')
    .map((x) => x.trim())
    .filter(Boolean)
    .join(' · ');
  for (const key of Object.keys(prescriptionFields)) {
    if (exercise.config?.[key] != null) p[key] = String(exercise.config[key]);
  }
  if (exercise.config?.notes) p.notes = [p.notes, exercise.config.notes].filter(Boolean).join('\n');
  return p;
}

export function prescriptionSummary(exercise) {
  const p = prescriptionFor(exercise);
  const parts = Object.entries(prescriptionFields)
    .filter(([key]) => p[key] != null && String(p[key]).trim() !== '')
    .map(([key, label]) => `${label}: ${p[key]}${key === 'weight' ? ' ' + (p.unit || 'kg') : ''}`);
  return [...parts, p.notes].filter(Boolean).join(' · ');
}

export function withPrescription(exercise, prescription) {
  const { config, ...rest } = exercise;
  const result = { ...rest, prescription };
  return { ...result, target: prescriptionSummary(result) || 'Self-paced' };
}
