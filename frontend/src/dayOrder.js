export function dayActivities(sessions, assessments, date) {
  return [...sessions.map(record => ({record, kind:'session', key:`session-${record.id}`})),
    ...assessments.map(record => ({record, kind:'assessment', key:`assessment-${record.id}`}))]
    .filter(x => x.record.date === date)
    .sort((a,b) => (a.record.position || 0) - (b.record.position || 0) || (a.kind === b.kind ? a.record.id - b.record.id : a.kind === 'session' ? -1 : 1));
}
export function moveItem(items, from, to) {
  const next = [...items];
  if (from < 0 || to < 0 || from >= next.length || to >= next.length) return next;
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}
