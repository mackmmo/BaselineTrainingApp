import React from 'react';
import { recordFields } from '../climbingRecords.js';
import { SettingsSection, SwitchOptions } from './SettingsFields.jsx';
import { ActivityPicker } from './ActivityPicker.jsx';

export function PersonalRecordSettings({
  selectedFields,
  selectedActivities,
  updateRecordSettings,
}) {
  return (
    <>
      <SettingsSection title="Climbing PRs · columns">
        <SwitchOptions
          options={recordFields}
          selected={selectedFields}
          onChange={(prFields) => updateRecordSettings({ prFields })}
        />
        {!selectedFields.length && (
          <p className="text-xs text-destructive">Select at least one column.</p>
        )}
      </SettingsSection>
      <SettingsSection title="Climbing activities · rows">
        <ActivityPicker
          selected={selectedActivities}
          onChange={(prActivities) => updateRecordSettings({ prActivities })}
        />
      </SettingsSection>
    </>
  );
}
