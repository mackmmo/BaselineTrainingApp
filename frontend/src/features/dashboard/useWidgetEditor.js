import { useState } from 'react';
import { allActivityKeys, applyChartChanges } from './settings/widgetRules.js';
import { recordFields } from './climbingRecords.js';
import { defaultWidgetWidths } from './dashboardData.js';
import { addChart, placeWidget, removeWidget, widgetWidth } from './dashboardLayout.js';
import { moveItem } from '../calendar/dayOrder.js';

export function useWidgetEditor(preferences, widgetOrder) {
  const { settings, savePreferences, clearSaveError } = preferences;
  const [widgetKey, setWidgetKey] = useState(null);
  const [draft, setDraft] = useState(null);
  const chart = draft?.charts.find((chart) => 'chart:' + chart.id === widgetKey);
  const isNewChart = chart && !settings.charts?.some((saved) => saved.id === chart.id);

  function editWidget(key) {
    clearSaveError();
    setWidgetKey(key);
    setDraft({
      ...settings,
      charts: settings.charts ?? [],
      widths: { ...defaultWidgetWidths, ...settings.widths },
    });
  }

  function createChart(cell) {
    clearSaveError();
    const id = crypto.randomUUID();
    setWidgetKey('chart:' + id);
    setDraft(addChart(settings, widgetOrder, cell, id));
  }

  function cancelEdit() {
    clearSaveError();
    setDraft(null);
    setWidgetKey(null);
  }

  async function commitEdit(nextSettings) {
    if (await savePreferences(nextSettings)) cancelEdit();
  }

  function updatePeriod(changes) {
    setDraft((current) => ({
      ...current,
      widgetPeriods: {
        ...current.widgetPeriods,
        [widgetKey]: {
          period: current.period,
          start: current.start,
          end: current.end,
          ...current.widgetPeriods?.[widgetKey],
          ...changes,
        },
      },
    }));
  }

  function updateRecordSettings(changes) {
    setDraft((current) => ({ ...current, ...changes }));
  }

  function updateWidth(width) {
    setDraft((current) => ({ ...current, widths: { ...current.widths, [widgetKey]: width } }));
  }

  function updateChart(changes) {
    setDraft((current) => ({
      ...current,
      charts: current.charts.map((candidate) =>
        candidate.id === chart.id ? applyChartChanges(candidate, changes) : candidate,
      ),
    }));
  }

  function restoreWidget(key, cell) {
    return savePreferences(
      placeWidget({ ...settings, visible: [...settings.visible, key] }, widgetOrder, key, cell),
    );
  }

  function moveWidget(fromIndex, toIndex) {
    if (toIndex === fromIndex || toIndex < 0 || toIndex >= widgetOrder.length) return;
    return savePreferences({ ...settings, layout: moveItem(widgetOrder, fromIndex, toIndex) });
  }

  // New charts already have a position from the chosen Add widget slot.
  const dialogProps = draft && {
    widgetKey,
    chart,
    selectedRecordFields: draft.prFields ?? Object.keys(recordFields),
    selectedRecordActivities: draft.prActivities ?? allActivityKeys,
    updateRecordSettings,
    updateWidth,
    dateRange: draft.widgetPeriods?.[widgetKey] || draft,
    updatePeriod,
    width: widgetWidth(draft, widgetKey),
    updateChart,
    isSaving: preferences.isSaving,
    saveError: preferences.saveError,
    onCancel: cancelEdit,
    onRemove: isNewChart ? null : () => commitEdit(removeWidget(settings, widgetOrder, widgetKey)),
    onSave: () => commitEdit({ ...draft, layout: isNewChart ? draft.layout : widgetOrder }),
  };
  return { dialogProps, editWidget, createChart, restoreWidget, moveWidget };
}
