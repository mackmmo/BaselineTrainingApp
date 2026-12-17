import { boards } from '../sessions/boards.js';
export const activityGroups = {
  Gym: { 'indoor:bouldering': 'Gym bouldering', 'indoor:rope': 'Gym routes' },
  Outdoor: {
    'outdoor:bouldering': 'Outdoor bouldering',
    'outdoor:sport': 'Outdoor sport',
    'outdoor:trad': 'Outdoor trad',
  },
  Boards: Object.fromEntries(Object.entries(boards).map(([key, label]) => ['board:' + key, label])),
};
export const climbingActivities = Object.assign({}, ...Object.values(activityGroups));
export const recordFields = { send: 'Send', flash: 'Flash', onsight: 'Onsight' };
export function gradeRank(grade, system) {
  const text = String(grade || '').trim();
  if (system === 'v') {
    const match = /^V(B|\d{1,2})([+-])?$/i.exec(text);
    if (!match) return null;
    return (
      (match[1].toUpperCase() === 'B' ? -1 : Number(match[1])) +
      (match[2] === '+' ? 0.25 : match[2] === '-' ? -0.25 : 0)
    );
  }
  if (system === 'yds') {
    const match = /^5\.(\d{1,2})([abcd])?$/i.exec(text);
    if (!match) return null;
    return Number(match[1]) * 4 + (match[2] ? 'abcd'.indexOf(match[2].toLowerCase()) : 0);
  }
  return null;
}
export function climbingRecords(sessions, activities = Object.keys(climbingActivities)) {
  const rows = Object.entries(climbingActivities)
    .filter(([key]) => activities.includes(key))
    .map(([key, label]) => ({ key, label, records: {} }));
  for (const session of sessions) {
    if (session.kind !== 'climbing' || session.status !== 'completed') continue;
    const key = session.board_type
      ? 'board:' + session.board_type
      : `${session.climbing_location}:${session.climbing_type}`;
    const row = rows.find((r) => r.key === key);
    if (!row) continue;
    const system = session.climbing_type === 'bouldering' ? 'v' : 'yds';
    for (const climb of session.climbs || []) {
      if (
        climb.grade_system !== system ||
        !['sent', 'redpoint', 'flash', 'onsight'].includes(climb.outcome)
      )
        continue;
      const rank = gradeRank(climb.grade, system);
      if (rank === null) continue;
      for (const key of [
        'send',
        ...(['flash', 'onsight'].includes(climb.outcome) ? [climb.outcome] : []),
      ]) {
        const previous = row.records[key];
        if (
          !previous ||
          rank > previous.rank ||
          (rank === previous.rank && session.date < previous.date)
        )
          row.records[key] = {
            rank,
            grade: climb.grade,
            name: climb.name,
            date: session.date,
            sessionId: session.id,
          };
      }
    }
  }
  return rows;
}
