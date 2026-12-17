import React from 'react';
import { Switch } from '../../../components/ui/switch.jsx';
import { AppLabel, AppSelect } from '../../../components/app-ui.jsx';
export const fieldGridClass = 'grid grid-cols-1 min-[440px]:grid-cols-2 gap-3';

export function SettingsSection({ title, children }) {
  return (
    <section className="space-y-3 py-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}
export function SettingsSelect({ label, value, options, onChange }) {
  return (
    <AppLabel className="min-w-0">
      {label}
      <AppSelect value={value} onChange={(event) => onChange(event.target.value)}>
        {Object.entries(options).map(([id, text]) => (
          <option key={id} value={id}>
            {text}
          </option>
        ))}
      </AppSelect>
    </AppLabel>
  );
}
export function SwitchOptions({ options, selected, onChange }) {
  return (
    <div className="grid min-[420px]:grid-cols-2 gap-x-3 gap-y-1">
      {Object.entries(options).map(([key, text]) => (
        <label key={key} className="flex min-h-8 cursor-pointer items-center gap-2 text-sm">
          <Switch
            checked={selected.includes(key)}
            onCheckedChange={(checked) =>
              onChange(checked ? [...selected, key] : selected.filter((item) => item !== key))
            }
          />
          {text}
        </label>
      ))}
    </div>
  );
}
