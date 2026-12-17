import React from 'react';
import { Button } from '../../../components/ui/button.jsx';
import { activityGroups } from '../climbingRecords.js';
import { SwitchOptions } from './SettingsFields.jsx';
import { allActivityKeys } from './widgetRules.js';
export function ActivityPicker({ selected, onChange }) {
  return (
    <div className="rounded-md border p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {selected.length} of {allActivityKeys.length} selected
        </span>
        <div>
          <Button size="xs" variant="ghost" onClick={() => onChange(allActivityKeys)}>
            Select all
          </Button>
          <Button size="xs" variant="ghost" onClick={() => onChange([])}>
            Clear
          </Button>
        </div>
      </div>
      {Object.entries(activityGroups).map(([name, options]) => (
        <fieldset key={name} className="mt-2 min-w-0">
          <legend className="text-xs font-semibold text-muted-foreground">{name}</legend>
          <SwitchOptions options={options} selected={selected} onChange={onChange} />
        </fieldset>
      ))}
      {!selected.length && (
        <p className="text-xs text-destructive">Select at least one activity.</p>
      )}
    </div>
  );
}
