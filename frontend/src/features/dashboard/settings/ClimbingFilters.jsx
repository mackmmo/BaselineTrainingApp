import React from 'react';
import { disciplines, media, boardOptions, scopeOptions } from '../chartLabels.js';
import { SettingsSection, SettingsSelect, fieldGridClass } from './SettingsFields.jsx';
import { ActivityPicker } from './ActivityPicker.jsx';
import { activityChanges } from './widgetRules.js';

export function ClimbingFilters({ chart, sessions, updateChart }) {
  const selectedActivities = chart.climbingActivities;
  const discipline = chart.discipline || (chart.group === 'scope' ? 'all' : '');
  const scopeChoices = scopeOptions(sessions, chart.medium === 'board' ? 'bouldering' : discipline);
  function changeMedium(medium) {
    const changes = { medium: medium || undefined, board: undefined };
    if (medium === 'board' && !scopeOptions(sessions, 'bouldering')[chart.scope])
      changes.scope = undefined;
    updateChart(changes);
  }
  return (
    <SettingsSection title="Filters">
      <div className={fieldGridClass}>
        <SettingsSelect
          label="Activity"
          value={selectedActivities ? 'specificTypes' : discipline}
          options={{
            '': 'All training',
            ...disciplines,
            specificTypes: 'Specific climbing types',
          }}
          onChange={(selection) => updateChart(activityChanges(chart, selection))}
        />
        {discipline && (
          <SettingsSelect
            label="Scope"
            value={chart.scope || ''}
            options={{ '': 'All scopes', ...scopeChoices }}
            onChange={(scope) => updateChart({ scope: scope || undefined })}
          />
        )}
        {discipline && (
          <SettingsSelect
            label="Medium"
            value={chart.medium || ''}
            options={{
              '': 'All media',
              ...(discipline === 'rope' ? { indoor: media.indoor, outdoor: media.outdoor } : media),
            }}
            onChange={changeMedium}
          />
        )}
        {chart.medium === 'board' && (
          <SettingsSelect
            label="Board"
            value={chart.board || ''}
            options={{ '': 'All boards', ...boardOptions }}
            onChange={(board) => updateChart({ board: board || undefined })}
          />
        )}
      </div>
      {selectedActivities && (
        <ActivityPicker
          selected={selectedActivities}
          onChange={(climbingActivities) => updateChart({ climbingActivities })}
        />
      )}
    </SettingsSection>
  );
}
