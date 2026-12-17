import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';
import { Button } from '../../components/ui/button.jsx';
import { AppAlert } from '../../components/app-ui.jsx';
import { dashboardSections } from './dashboardData.js';
import { ChartSettings } from './settings/ChartSettings.jsx';
import { PersonalRecordSettings } from './settings/PersonalRecordSettings.jsx';
import { DateRangeSettings } from './settings/DateRangeSettings.jsx';
import { AppearanceSettings } from './settings/AppearanceSettings.jsx';
import { canSaveWidget, supportsDateRange } from './settings/widgetRules.js';

export function WidgetSettings({
  widgetKey,
  chart,
  sessions = [],
  selectedRecordFields,
  selectedRecordActivities,
  updateRecordSettings,
  dateRange,
  updatePeriod,
  width,
  updateWidth,
  updateChart,
  onSave,
  onCancel,
  onRemove,
  isSaving,
  saveError,
}) {
  const canSave = canSaveWidget({
    widgetKey,
    chart,
    dateRange,
    selectedRecordFields,
    selectedRecordActivities,
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSaving) onCancel();
      }}
    >
      <DialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          event.currentTarget.querySelector('h2')?.focus({ preventScroll: true });
        }}
        aria-describedby={undefined}
        className="widget-settings flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0"
      >
        <DialogHeader className="border-b px-5 py-4 text-left">
          <DialogTitle tabIndex={-1}>
            {chart ? 'Chart settings' : dashboardSections[widgetKey] + ' settings'}
          </DialogTitle>
        </DialogHeader>
        <div className="min-h-0 divide-y overflow-y-auto px-5">
          {widgetKey === 'prs' && (
            <PersonalRecordSettings
              selectedFields={selectedRecordFields}
              selectedActivities={selectedRecordActivities}
              updateRecordSettings={updateRecordSettings}
            />
          )}
          {chart && (
            <ChartSettings
              chart={chart}
              sessions={sessions}
              dateRange={dateRange}
              updateChart={updateChart}
            />
          )}
          {supportsDateRange(widgetKey, chart) && (
            <DateRangeSettings dateRange={dateRange} updatePeriod={updatePeriod} />
          )}
          <AppearanceSettings
            chart={chart}
            updateChart={updateChart}
            width={width}
            updateWidth={updateWidth}
          />
        </div>
        {saveError && <AppAlert>{saveError}</AppAlert>}
        <div className="flex flex-wrap items-center gap-2 border-t px-4 py-3">
          {onRemove && (
            <Button
              size="sm"
              variant="ghost"
              className="mr-auto text-destructive"
              disabled={isSaving}
              onClick={onRemove}
            >
              Remove
            </Button>
          )}
          <Button size="sm" variant="outline" disabled={isSaving} onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" disabled={isSaving || !canSave} onClick={onSave}>
            {isSaving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
