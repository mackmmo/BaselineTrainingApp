import React from 'react';
import { chartLabels, metrics, intervals } from '../chartLabels.js';
import { dashboardPeriods } from '../dashboardData.js';
import { SettingsSection, SettingsSelect, fieldGridClass } from './SettingsFields.jsx';
import { chartGroupOptions, metricChanges } from './widgetRules.js';
import { FingerStrengthSettings } from './FingerStrengthSettings.jsx';
import { ClimbingFilters } from './ClimbingFilters.jsx';

export function ChartSettings({ chart, sessions, dateRange, updateChart }) {
  const labels = chartLabels(chart, sessions);
  const selectedGroup =
    chart.climbingActivities && !intervals[chart.group] ? 'activity' : chart.group;
  return (
    <>
      <SettingsSection title="What to show">
        <div aria-live="polite" className="rounded-md bg-muted p-3 text-xs leading-5">
          <strong>{labels.summary}</strong>
          <p>
            {dateRange.period === 'custom'
              ? [dateRange.start, dateRange.end].join(' – ')
              : dashboardPeriods[dateRange.period]}{' '}
            · {labels.detail}
          </p>
        </div>
        <div className={fieldGridClass}>
          <SettingsSelect
            label="Metric"
            value={chart.metric}
            options={metrics}
            onChange={(metric) => updateChart(metricChanges(chart, metric))}
          />
          <SettingsSelect
            label="Group by"
            value={selectedGroup}
            options={chartGroupOptions(chart)}
            onChange={(group) => updateChart({ group })}
          />
        </div>
      </SettingsSection>
      {chart.metric === 'finger_strength' ? (
        <FingerStrengthSettings chart={chart} updateChart={updateChart} />
      ) : (
        <ClimbingFilters chart={chart} sessions={sessions} updateChart={updateChart} />
      )}
    </>
  );
}
