import { presets } from './presets.js';
const archive = 'Baseline training archive · exercise directions';
const guides = [
  [
    /repeaters/i,
    [
      'Set the prescribed edge and load or assistance before starting the timer.',
      'Alternate the work and rest intervals in the target; a round includes both.',
      'Keep the same grip through the set. Adjust load if you cannot finish the work interval.',
    ],
    archive,
  ],
  [
    /half-crimp hangs|block lift|pinch block/i,
    [
      'Use the specified edge or block and grip consistently.',
      'Build load progressively during your warm-up, then use the prescribed hold and rest intervals.',
      'Record added weight or assistance; for unilateral lifts, record each side separately.',
    ],
    archive,
  ],
  [
    /feet-supported lock-off/i,
    [
      'Keep both feet supported and take the bar with the elbow angle specified in the target.',
      'Pull gently into the hold without lifting the feet.',
      'Release between holds and keep assistance consistent.',
    ],
    archive,
  ],
  [
    /lock-off/i,
    [
      'Set up with the prescribed elbow angle; 180° means a straight elbow.',
      'Use foot or pulley assistance to maintain a steady position.',
      'Record the assistance and actual hold time rather than forcing a longer hold.',
    ],
    archive,
  ],
  [
    /power pull-ups/i,
    [
      'Use a grip slightly wider than shoulder width.',
      'Pull up quickly and lower under control; follow the target for repetitions and rest.',
    ],
    archive,
  ],
  [
    /bouldering intervals/i,
    [
      'Choose repeatable problems with holds and movement relevant to your goals.',
      'Learn the problems with full rests before reducing the rest intervals.',
      'Use the same problems to compare completion and rest intervals over time.',
    ],
    archive,
  ],
  [
    /perfect repeats/i,
    [
      'Choose the problems specified in your session.',
      'Repeat with deliberate movement and consistent execution.',
      'Rest between efforts as prescribed.',
    ],
    'Send Ready exercise library',
  ],
  [
    /limit bouldering/i,
    [
      'Choose one hard problem or sequence to work on.',
      'Rest enough between attempts to give another high-quality effort.',
      'Record useful beta and the moves completed.',
    ],
    'Baseline Winter Training Program · adapted cues',
  ],
  [
    /push-up/i,
    [
      'Use the floor or stable elevated support specified by the exercise.',
      'Keep the trunk steady through a controlled, comfortable range.',
      'For isometric variants, hold the prescribed elbow position; for repetitions, lower and press smoothly.',
    ],
    'Baseline exercise library · adapted cues',
  ],
  [
    /campus|power pulls|jump and latch|ladder/i,
    [
      'Warm up with easy climbing and progressive pulls on large holds.',
      'Choose a repeatable rung sequence and follow the target for supported or feet-off work.',
      'Record rungs, leading hand and successful contacts. End the set when contact quality drops.',
    ],
    'Baseline campus tables · adapted cues',
  ],
];
export function exerciseGuidance(exercise) {
  const matches = presets.flatMap((p) =>
    p.exercises.filter((x) => x.name === exercise.name).map((x) => ({ p, x })),
  );
  const match =
    matches.find((m) => m.x.target === exercise.target) ||
    (matches.length === 1 ? matches[0] : null);
  const guide = guides.find(([pattern]) => pattern.test(exercise.name));
  return {
    steps: guide?.[1] || [],
    source: guide?.[2] || match?.p.source,
    equipment: match?.p.equipment,
    note: match?.p.note,
    sourceUrl: match?.p.sourceUrl,
  };
}
export const configLabels = {
  weight: 'Load / assistance',
  sets: 'Sets',
  reps: 'Reps',
  hold_seconds: 'Hold / work (s)',
  rest_seconds: 'Rest (s)',
  notes: 'Exercise notes',
};
export function configSummary(config = {}) {
  return Object.entries(configLabels)
    .filter(([k]) => config[k] !== undefined && config[k] !== null && config[k] !== '')
    .map(
      ([k, label]) => `${label}: ${config[k]}${k === 'weight' ? ' ' + (config.unit || 'kg') : ''}`,
    )
    .join(' · ');
}
