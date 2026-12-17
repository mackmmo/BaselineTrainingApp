import { formatDuration } from '../../lib/duration.js';

export const dashboardSections = {
  next: 'Next Session',
  upcoming: 'Upcoming sessions',
  progress: 'In progress',
  sessions: 'Sessions completed',
  time: 'Training time',
  rpe: 'Average RPE',
  goal: 'Training goals',
  prs: 'Personal Records',
  history: 'History',
};
export const defaultWidgetWidths = {
  sessions: 'third',
  time: 'third',
  rpe: 'third',
  goal: 'half',
  prs: 'half',
  history: 'half',
  progress: 'full',
};
export const defaultDashboard = {
  widths: defaultWidgetWidths,
  period: '28days',
  start: null,
  end: null,
  order: Object.keys(dashboardSections),
  visible: Object.keys(dashboardSections),
};
export const dashboardPeriods = {
  week: 'This Week',
  lastweek: 'Last Week',
  month: 'Month to Date',
  year: 'This Year',
  '28days': 'Last 28 Days',
  all: 'All Time',
  custom: 'Custom Dates',
};
export function dashboardRange(settings, today) {
  const date = new Date(today + 'T12:00:00Z');
  const period = Object.hasOwn(dashboardPeriods, settings.period) ? settings.period : '28days';
  if (period === 'all') return { start: null, end: today, label: dashboardPeriods.all };
  if (period === 'custom')
    return {
      start: settings.start,
      end: settings.end,
      label: `${settings.start} – ${settings.end}`,
    };
  let end = today;
  if (period === 'week' || period === 'lastweek') {
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    if (period === 'lastweek') {
      const previousEnd = new Date(date);
      previousEnd.setUTCDate(previousEnd.getUTCDate() - 1);
      end = previousEnd.toISOString().slice(0, 10);
      date.setUTCDate(date.getUTCDate() - 7);
    }
  }
  if (period === 'month') date.setUTCDate(1);
  if (period === 'year') date.setUTCMonth(0, 1);
  if (period === '28days') date.setUTCDate(date.getUTCDate() - 27);
  return { start: date.toISOString().slice(0, 10), end, label: dashboardPeriods[period] };
}
export function periodSessions(sessions, range) {
  return sessions.filter(
    (s) =>
      s.status === 'completed' && (!range.start || s.date >= range.start) && s.date <= range.end,
  );
}

export function inCycle(record, cycle) {
  return (
    !cycle ||
    record.cycle === cycle.id ||
    (!record.cycle && record.date >= cycle.start && record.date <= cycle.end)
  );
}

export function normalizeDashboard(saved) {
  if (!saved.order.includes('summary')) return saved;
  const indicators = ['sessions', 'time', 'rpe'];
  const expand = (keys) => [
    ...new Set((keys || []).flatMap((k) => (k === 'summary' ? indicators : [k]))),
  ];
  const widgetPeriods = { ...saved.widgetPeriods };
  for (const key of indicators)
    if (!widgetPeriods[key] && widgetPeriods.summary)
      widgetPeriods[key] = { ...widgetPeriods.summary };
  return {
    ...saved,
    order: expand(saved.order),
    visible: expand(saved.visible),
    layout: expand(saved.layout),
    widths: {
      ...saved.widths,
      ...Object.fromEntries(indicators.map((k) => [k, saved.widths?.[k] || 'third'])),
    },
    widgetPeriods,
  };
}

// Indicators count completed sessions. Never substitute planned minutes for missing logs.
export function indicatorValue(widgetKey, completedSessions) {
  if (widgetKey === 'sessions') return completedSessions.length;
  if (widgetKey === 'time') {
    const totalMinutes = completedSessions.reduce((total, session) => {
      const loggedMinutes =
        session.timer?.started_at != null
          ? (session.timer.elapsed_ms || 0) / 60000
          : session.actual_minutes || 0;
      return total + loggedMinutes;
    }, 0);
    return formatDuration(totalMinutes);
  }
  const ratedSessions = completedSessions.filter((session) => session.effort != null);
  if (!ratedSessions.length) return '—';
  const totalEffort = ratedSessions.reduce((sum, session) => sum + session.effort, 0);
  return (totalEffort / ratedSessions.length).toFixed(1);
}
