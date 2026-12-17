import { groups, intervals, metrics } from '../chartLabels.js';
import { climbingActivities } from '../climbingRecords.js';

export const allActivityKeys = Object.keys(climbingActivities);

export function supportsDateRange(widgetKey, chart) {
  return Boolean(chart) || ['sessions', 'time', 'rpe', 'history'].includes(widgetKey);
}

export function canSaveWidget({
  widgetKey,
  chart,
  dateRange,
  selectedRecordFields,
  selectedRecordActivities,
}) {
  if (supportsDateRange(widgetKey, chart) && dateRange.period === 'custom') {
    if (!dateRange.start || !dateRange.end || dateRange.start > dateRange.end) return false;
  }
  if (widgetKey === 'prs')
    return selectedRecordFields.length > 0 && selectedRecordActivities.length > 0;
  if (!chart) return true;
  if (!chart.title.trim()) return false;
  if (chart.metric === 'finger_strength') {
    return Number(chart.edge_mm ?? 20) >= 0.1 && (chart.grip ?? 'Half crimp').trim().length > 0;
  }
  return chart.climbingActivities?.length !== 0;
}

const emptyClimbingFilters = {
  scope: undefined,
  medium: undefined,
  board: undefined,
  discipline: undefined,
  climbingActivities: undefined,
};

function supportsCategoryGroups(metric) {
  return metric === 'time' || metric === 'count';
}

export function chartGroupOptions(chart) {
  if (!supportsCategoryGroups(chart.metric)) return intervals;
  if (chart.discipline || chart.climbingActivities || chart.group === 'scope') {
    return { activity: groups.activity, scope: groups.scope, ...intervals };
  }
  return groups;
}

export function supportsPieChart(metric) {
  return metric !== 'finger_strength' && metric !== 'rpe';
}

// Follow the metric's default title until the user supplies a custom one.
export function metricChanges(chart, metric) {
  const changes = { metric };
  if (supportsCategoryGroups(metric)) {
    changes.group = supportsCategoryGroups(chart.metric) ? chart.group : 'workout';
  } else {
    changes.group = Object.hasOwn(intervals, chart.group) ? chart.group : 'week';
  }
  if (chart.title === metrics[chart.metric]) changes.title = metrics[metric];
  if (!supportsPieChart(metric) && chart.type === 'pie') changes.type = 'bar';
  return metric === 'finger_strength' ? { ...emptyClimbingFilters, ...changes } : changes;
}

export function activityChanges(chart, selection) {
  const specificTypes = selection === 'specificTypes';
  const leaveScopeGroup = chart.group === 'scope' && (!selection || specificTypes);
  return {
    ...emptyClimbingFilters,
    group: leaveScopeGroup ? 'activity' : chart.group,
    ...(specificTypes
      ? { climbingActivities: allActivityKeys }
      : { discipline: selection || undefined }),
  };
}

// Scope grouping implies climbing. Explicit activity lists and scope filters are mutually exclusive.
export function applyChartChanges(chart, changes) {
  const updated = { ...chart, ...changes };
  if (updated.group === 'scope') {
    updated.discipline ||= 'all';
    updated.climbingActivities = undefined;
  } else if ((updated.climbingActivities || updated.discipline) && !intervals[updated.group]) {
    updated.group = 'activity';
  }
  return updated;
}
