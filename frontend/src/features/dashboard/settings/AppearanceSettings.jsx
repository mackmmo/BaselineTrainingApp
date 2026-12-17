import React from 'react';
import { AppInput, AppLabel } from '../../../components/app-ui.jsx';
import { SettingsSection, SettingsSelect, fieldGridClass } from './SettingsFields.jsx';
import { Segments } from '../Segments.jsx';

import { supportsPieChart } from './widgetRules.js';

const chartTypes = { bar: 'Bar', line: 'Line', pie: 'Pie' };
export function AppearanceSettings({ chart, updateChart, width, updateWidth }) {
  return (
    <SettingsSection title="Appearance">
      {chart && (
        <div className={fieldGridClass}>
          <AppLabel>
            Chart title
            <AppInput
              maxLength={120}
              value={chart.title}
              onChange={(event) => updateChart({ title: event.target.value })}
            />
          </AppLabel>
          <SettingsSelect
            label="Chart type"
            value={chart.type}
            options={supportsPieChart(chart.metric) ? chartTypes : { bar: 'Bar', line: 'Line' }}
            onChange={(type) => updateChart({ type })}
          />
        </div>
      )}
      <div className="min-w-0">
        <p className="mb-2 text-sm font-medium">Widget width</p>
        <Segments
          label="Widget width"
          value={width}
          options={{ full: 'Full width', half: 'Half width', third: 'One-third width' }}
          onChange={updateWidth}
        />
      </div>
    </SettingsSection>
  );
}
