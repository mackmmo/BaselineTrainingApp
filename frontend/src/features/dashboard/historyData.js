import { reviewedTimes } from '../sessions/exerciseTiming.js';
import { sessionDuration, formatDuration } from '../../lib/duration.js';

export function historyEntries(sessions, filter = 'all') {
  const rows = [];
  for (const s of sessions) {
    if (s.status !== 'completed') continue;
    const add = (kind, title, detail, workoutId = null) => {
      if (filter === 'all' || filter === kind)
        rows.push({ kind, title, detail, workoutId, session: s });
    };
    const summary = [sessionDuration(s), 'RPE ' + (s.effort ?? '—')].join(' · ');
    if (s.kind === 'climbing') {
      add('climbing', s.name, summary);
      for (const climb of s.climbs || [])
        add(
          'climbs',
          climb.name || 'Unnamed climb',
          [climb.grade, ...(climb.tags || [])].join(' · '),
        );
      continue;
    }
    const times = reviewedTimes(s);
    for (const block of s.workouts?.length ? s.workouts : [s]) {
      const id = block === s ? null : block.id;
      if (!block.dropped) {
        const elapsed = (block.exercises || []).reduce((sum, e) => sum + (times[e.id] || 0), 0);
        const detail =
          s.workouts?.length > 1
            ? [
                elapsed > 0 ? formatDuration(elapsed / 60000) + ' elapsed' : null,
                'Session RPE ' + (s.effort ?? '—'),
              ]
                .filter(Boolean)
                .join(' · ')
            : summary;
        add('workouts', block.name, detail, id);
      }
      for (const [index, exercise] of (block.exercises || []).entries()) {
        const result = block.results?.[index];
        if (!result?.done) continue;
        const ms = times[exercise.id];
        const invalid = ms == null && s.timer?.exercise_ms?.[exercise.id] > 0;
        const elapsed = invalid
          ? 'Review time'
          : ms > 0
            ? (ms < 60000 ? '<1m' : formatDuration(ms / 60000)) + ' elapsed'
            : '';
        add(
          'exercises',
          exercise.name,
          [block.name, result.actual, elapsed].filter(Boolean).join(' · '),
          block.dropped ? null : id,
        );
      }
    }
  }
  return rows;
}
