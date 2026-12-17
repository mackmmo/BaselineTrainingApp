export function pickGoalDate({ date, end, period, field }, day) {
  if (!period) return { date: day, end, field: 'date' };
  if (field === 'end' && day >= date) return { date, end: day, field: 'date' };
  return { date: day, end: field === 'date' && end >= day ? end : '', field: 'end' };
}

export function goalsOn(goals, date) {
  return goals.filter(
    (g) => g.date === date || (g.performance_start <= date && date <= g.performance_end),
  );
}
export function goalMarkers(goals) {
  return goals.flatMap((g) => [
    {
      id: 'goal-' + g.id,
      goal: g,
      name: g.name,
      start: g.date,
      end: g.date,
      marker: 'goal',
      color: '#b45309',
    },
    ...(g.performance_start && g.performance_end
      ? [
          {
            id: 'period-' + g.id,
            goal: g,
            name: g.name,
            start: g.performance_start,
            end: g.performance_end,
            marker: 'period',
            color: '#7c3aed',
          },
        ]
      : []),
  ]);
}
export function goalDate(date) {
  return new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
