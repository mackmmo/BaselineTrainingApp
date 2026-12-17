import { presets } from '../workouts/presets.js';

// Baseline archive D887bc02140, 4x4 progression, rows 23–29. Rest stored in seconds.
export const fourByFourWeeks = [
  [2, 120],
  [3, 120],
  [4, 180],
  [4, 120],
  [3, 60],
  [2, 60],
];
const [rounds, rest] = fourByFourWeeks[0];

const defaults = {
  limit: { time_duration_at_limit: 45 },
  'perfect-repeat': { climbs: 3, rest: 180, notes: 'Repeat with deliberate, consistent movement.' },
  interval: { climbs: 4, rest: 60 },
  'lead-volume': { notes: 'Climb as many routes as appropriate. Rest between routes.' },
};
export const scopes = presets
  .filter((p) => p.id in defaults)
  .map((p) => ({
    id: p.id,
    name: p.name,
    activity: p.exercises[0].activity,
    minutes: p.minutes,
    params: defaults[p.id],
  }))
  .concat([
    {
      id: '4x4',
      name: '4x4',
      activity: 'bouldering',
      minutes: 0,
      params: {
        rounds,
        climbs: 4,
        rest,
        intensity: 'Progressively harder, repeatable problems',
        notes:
          'Pick problems that mirror the crux moves of your project. Order them from easiest to hardest and climb them back to back. Keep the difficulty low enough to repeat the circuit for every round.',
      },
    },
    // Baseline archive De9deef3973, Doubles, K2:K7 and O15.
    {
      id: 'doubles',
      name: 'Doubles',
      activity: 'route_climbing',
      minutes: 0,
      params: {
        rounds: 2,
        rest: 900,
        intensity: '2–3 grades below flash level',
        notes:
          'Lead the route, lower off, then immediately repeat the same route on top rope. Rest between sets so you can complete the next pair.',
      },
    },
    {
      id: 'rope-warmup',
      name: 'Basic Rope Warmup',
      activity: 'route_climbing',
      minutes: 30,
      params: {},
    },
    {
      id: 'boulder-warmup',
      name: 'Basic Bouldering Warmup',
      activity: 'bouldering',
      minutes: 30,
      params: {},
    },
    {
      id: 'wall-crawl',
      name: 'Wall Crawl',
      activity: 'both',
      minutes: 0,
      params: {
        rounds: 2,
        round_seconds: 50,
        intensity: '7/10',
        notes:
          'Move slowly and precisely on crimps. Choose holds you can stay on for a while that still require strong engagement. Open feet.',
      },
    },
  ]);

export function wallMinutes({ rounds, round_seconds, rest }) {
  return Math.ceil(
    (Number(rounds) * Number(round_seconds) + Math.max(0, rounds - 1) * Number(rest || 0)) / 60,
  );
}

export function scopesForActivity(options, activity) {
  return activity ? options.filter((s) => s.activity === activity || s.activity === 'both') : [];
}

export function scopeSummary(activity, params = {}) {
  if (params.time_duration_at_limit) {
    const { target_grade: g, time_duration_at_limit: t, rest_between_limit_attempts: r } = params;
    return [g && 'Target ' + g, t + ' min at limit', r != null && r + 's rest between attempts']
      .filter(Boolean)
      .join(' · ');
  }
  const {
    climbs,
    attempts,
    rest,
    intensity,
    notes,
    grade_from: low,
    grade_to: high,
    rounds,
    round_seconds,
  } = params;
  const noun = activity === 'bouldering' ? 'problem' : 'route';
  if (rounds && !round_seconds) {
    const sets = rounds + (Number(rounds) === 1 ? ' set' : ' sets');
    const work = climbs ? climbs + ' problems per set' : '2 laps per set';
    return [
      sets,
      work,
      rest != null && (rest % 60 === 0 ? rest / 60 + ' min' : rest + 's') + ' rest between sets',
      intensity,
      notes,
    ]
      .filter(Boolean)
      .join(' · ');
  }
  return [
    low && high ? low + '–' + high : low ? 'From ' + low : high ? 'Up to ' + high : '',
    rounds && round_seconds && rounds + ' × ' + round_seconds + 's',
    climbs && climbs + ' ' + noun + (Number(climbs) === 1 ? '' : 's'),
    attempts && attempts + ' attempts per ' + noun,
    rest != null && rest !== '' && rest + 's rest',
    intensity,
    notes,
  ]
    .filter(Boolean)
    .join(' · ');
}
export const limitMinutes = (p) => Number(p.time_duration_at_limit || 0);
export const cleanParams = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => String(v).trim()));
export function customScope({ id, exercise }) {
  return {
    id: 'custom:' + id,
    name: exercise.name,
    activity: exercise.activity,
    minutes: Number(exercise.prescription?.duration_minutes) || 0,
    params: exercise.scope_params || {},
  };
}

// Only suggest climbs from the most recent matching setting, board and scope.
export function previousClimbs(sessions, current) {
  const last = sessions
    .filter(
      (s) =>
        s.kind === 'climbing' &&
        s.status === 'completed' &&
        s.id !== current.id &&
        s.date <= current.date &&
        s.climbing_location === current.climbing_location &&
        s.climbing_type === current.climbing_type &&
        (s.board_type || '') === (current.board_type || '') &&
        (s.climbing_scope || '') === (current.climbing_scope || '') &&
        s.climbs?.some((row) => row.name?.trim()),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)[0];
  const result = new Map();
  for (const row of last?.climbs || []) {
    const name = row.name?.trim();
    if (name && row.grade_system === (current.climbing_type === 'bouldering' ? 'v' : 'yds'))
      result.set(name.toLowerCase(), { name, grade: row.grade, tags: row.tags || [] });
  }
  return [...result.values()];
}

export function mediumFields(activity, location, board, route) {
  return {
    climbing_location: location,
    board_type: location === 'board' ? board : '',
    climbing_type:
      activity === 'bouldering' ? 'bouldering' : location === 'outdoor' ? route : 'rope',
  };
}
