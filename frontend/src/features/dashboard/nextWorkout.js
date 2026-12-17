export function nextWorkout(sessions, today) {
  const chronological = (a, b) => a.date.localeCompare(b.date) || a.id - b.id;
  return (
    sessions.filter((s) => s.status === 'in_progress').sort(chronological)[0] ||
    sessions.filter((s) => s.status === 'planned' && s.date >= today).sort(chronological)[0] ||
    null
  );
}
