import React from 'react';
import { AppInput, AppLabel } from '../../../components/app-ui.jsx';
import { SettingsSection, SettingsSelect, fieldGridClass } from './SettingsFields.jsx';
import { dashboardPeriods } from '../dashboardData.js';

export function DateRangeSettings({ dateRange, updatePeriod }) {
  return (
    <SettingsSection title="Date range">
      <SettingsSelect
        label="Period"
        value={dateRange.period}
        options={dashboardPeriods}
        onChange={(period) => updatePeriod({ period })}
      />
      {dateRange.period === 'custom' && (
        <div className={fieldGridClass}>
          <AppLabel>
            From
            <AppInput
              type="date"
              value={dateRange.start || ''}
              onChange={(event) => updatePeriod({ start: event.target.value })}
            />
          </AppLabel>
          <AppLabel>
            Through
            <AppInput
              type="date"
              min={dateRange.start || undefined}
              value={dateRange.end || ''}
              onChange={(event) => updatePeriod({ end: event.target.value })}
            />
          </AppLabel>
        </div>
      )}
    </SettingsSection>
  );
}
