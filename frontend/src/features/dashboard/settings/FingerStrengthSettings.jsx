import React from 'react';
import { AppInput, AppLabel } from '../../../components/app-ui.jsx';
import { SettingsSection, SettingsSelect, fieldGridClass } from './SettingsFields.jsx';
import { hands } from '../chartLabels.js';

export function FingerStrengthSettings({ chart, updateChart }) {
  return (
    <SettingsSection title="Assessment">
      <div className={fieldGridClass}>
        <SettingsSelect
          label="Test"
          value={chart.measurement || 'ten_second'}
          options={{ peak_force: 'Peak force', ten_second: '10-second average' }}
          onChange={(measurement) => updateChart({ measurement })}
        />
        <SettingsSelect
          label="Values"
          value={chart.strength_mode || 'force'}
          options={{ force: 'Force', relative: 'Strength to weight' }}
          onChange={(mode) => updateChart({ strength_mode: mode })}
        />
        <AppLabel>
          Grip
          <AppInput
            maxLength={80}
            value={chart.grip ?? 'Half crimp'}
            onChange={(event) => updateChart({ grip: event.target.value })}
          />
        </AppLabel>
        <AppLabel>
          Edge (mm)
          <AppInput
            type="number"
            min="0.1"
            step="0.1"
            value={chart.edge_mm ?? 20}
            onChange={(event) => updateChart({ edge_mm: event.target.value })}
          />
        </AppLabel>
        <SettingsSelect
          label="Hands"
          value={chart.hand_display || 'separate'}
          options={hands}
          onChange={(display) => updateChart({ hand_display: display })}
        />
        {chart.strength_mode !== 'relative' && (
          <SettingsSelect
            label="Force unit"
            value={chart.unit || 'kg'}
            options={{ kg: 'kgf', lb: 'lbf' }}
            onChange={(unit) => updateChart({ unit })}
          />
        )}
      </div>
    </SettingsSection>
  );
}
