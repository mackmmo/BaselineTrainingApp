export function monthStart(date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1, 12);
}

export function overviewMonths(date, view, cycles) {
  const annual = view === 'year';
  const first = monthStart(date, annual ? -date.getMonth() : 0);
  return Array.from({ length: annual ? 12 : 3 }, (_, i) => {
    const month = monthStart(first, i);
    const prefix = month.getFullYear() + '-' + String(month.getMonth() + 1).padStart(2, '0') + '-';
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const start = prefix + '01',
      end = prefix + count;
    const spans = cycles
      .filter((c) => c.start <= end && c.end >= start)
      .map((c) => ({
        cycle: c,
        from: c.start < start ? 1 : Number(c.start.slice(-2)),
        to: c.end > end ? count : Number(c.end.slice(-2)),
      }));
    return { month, start, count, offset: (month.getDay() + 6) % 7, spans };
  });
}
