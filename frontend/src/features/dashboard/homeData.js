import { activityTypes } from '../workouts/activityTypes.js';
export function nextUnstarted(sessions) {
  return (
    sessions
      .filter((s) => s.status === 'planned')
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) || (a.position || 0) - (b.position || 0) || a.id - b.id,
      )[0] || null
  );
}
export function goalDays(today, date) {
  return Math.round(
    (Date.parse(date + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000,
  );
}
export function forcePRs(rows) {
  const groups = new Map();
  for (const a of rows) {
    if (
      a.status !== 'completed' ||
      a.protocol !== 'force_sensor' ||
      !['peak_force', 'ten_second'].includes(a.measurement)
    )
      continue;
    const id = JSON.stringify([a.grip.trim().toLowerCase(), Number(a.edge_mm), a.unit]);
    if (!groups.has(id))
      groups.set(id, {
        id,
        label: `${a.grip} · ${Number(a.edge_mm)} mm · ${a.unit === 'kg' ? 'kgf' : 'lbf'}`,
        unit: a.unit === 'kg' ? 'kgf' : 'lbf',
        records: {},
      });
    for (const hand of a.hand === 'separate' ? ['left', 'right'] : [a.hand]) {
      const value = a.hand === 'separate' ? a[hand + '_load'] : a.load;
      if (value == null || value === '' || !Number.isFinite(Number(value))) continue;
      const key = a.measurement + ':' + hand,
        group = groups.get(id),
        previous = group.records[key];
      if (!previous || Number(value) > previous.value)
        group.records[key] = { value: Number(value), date: a.date };
    }
  }
  return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
}

export function weekDates(today) {
  const monday = new Date(today + 'T12:00:00Z');
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
}
export function upcomingWeek(sessions, today) {
  const dates = weekDates(today);
  return sessions
    .filter((s) => s.date >= dates[0] && s.date <= dates[6])
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || (a.position || 0) - (b.position || 0) || a.id - b.id,
    );
}

// Session names are independent labels; the snapshot reflects its current workouts.
export function sessionWorkoutNames(session) {
  if (session.kind === 'climbing' || !Array.isArray(session.workouts)) return [session.name];
  const names = session.workouts
    .filter((workout) => !workout.dropped)
    .map((workout) => workout.name);
  return names.length ? names : ['No workouts'];
}

export function sessionActivities(session) {
  if (session.kind === 'climbing')
    return [session.climbing_type === 'bouldering' ? 'bouldering' : 'route_climbing'];
  const exercises = Array.isArray(session.workouts)
    ? session.workouts
        .filter((workout) => !workout.dropped)
        .flatMap((workout) => workout.exercises || [])
    : session.exercises || [];
  return [
    ...new Set(
      exercises.map((exercise) =>
        Object.hasOwn(activityTypes, exercise.activity) ? exercise.activity : 'unclassified',
      ),
    ),
  ];
}

export function dayActivityTypes(sessions) {
  return [...new Set(sessions.flatMap(sessionActivities))];
}

export function sessionActivityTitle(session) {
  if (session.scope_name) return session.scope_name;
  if (session.board_type) return 'Board climbing';
  if (session.kind === 'climbing')
    return (
      {
        bouldering: 'Bouldering',
        rope: 'Route climbing',
        sport: 'Sport climbing',
        trad: 'Trad climbing',
      }[session.climbing_type] || 'Climbing'
    );
  const activities = sessionActivities(session);
  return activities.length
    ? activities.map((activity) => activityTypes[activity]).join(' · ')
    : 'No activities';
}

export function futurePlan(session, today) {
  return session?.status === 'planned' && session.date > today;
}

export function nextSession(sessions) {
  sessions = sessions.filter(
    (session) =>
      session.status !== 'planned' ||
      !session.workouts?.length ||
      session.workouts.some((workout) => !workout.dropped),
  );
  const active = sessions
    .filter((s) => s.status === 'in_progress')
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || (a.position || 0) - (b.position || 0) || a.id - b.id,
    );
  return active[0] || nextUnstarted(sessions);
}
