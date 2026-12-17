import React, { useState } from 'react';
import { AppAlert } from '../../components/app-ui.jsx';
import { dashboardRange, dashboardSections } from './dashboardData.js';
import { dashboardCells, visibleWidgetOrder, widgetWidth } from './dashboardLayout.js';
import { chartLabels } from './chartLabels.js';
import { useWidgetEditor } from './useWidgetEditor.js';
import { useChartBodyweight } from './useChartBodyweight.js';
import { WidgetSettings } from './WidgetSettings.jsx';
import { WidgetToolbar } from './WidgetToolbar.jsx';
import { AddWidget } from './AddWidget.jsx';
import { AnalyticsChart } from './AnalyticsChart.jsx';

const MAX_CHARTS = 12;

export function DashboardGrid({ preferences, cards, sessions, assessments, today }) {
  const { settings, isLoading, isSaving, saveError } = preferences;
  const charts = settings.charts ?? [];
  const widgetOrder = visibleWidgetOrder(settings, cards);
  const cells = dashboardCells(widgetOrder, (key) => widgetWidth(settings, key));
  const { dialogProps, editWidget, createChart, restoreWidget, moveWidget } = useWidgetEditor(
    preferences,
    widgetOrder,
  );
  const { profile, reloadProfile } = useChartBodyweight(charts);
  const [dropTargetIndex, setDropTargetIndex] = useState(null);
  const controlsDisabled = isLoading || isSaving || !!dialogProps;

  return (
    <section className="dashboard-builder">
      {dialogProps && <WidgetSettings sessions={sessions} {...dialogProps} />}
      {!dialogProps && saveError && <AppAlert>{saveError}</AppAlert>}
      <div className="dashboard-widget-grid">
        {cells.map((cell, position) => {
          const { key: widgetKey, index } = cell;
          if (!widgetKey)
            return (
              <AddWidget
                key={'add:' + position}
                cell={cell}
                disabled={controlsDisabled}
                canAddChart={charts.length < MAX_CHARTS}
                visibleWidgetKeys={settings.visible}
                onAdd={(key) => restoreWidget(key, cell)}
                onCreateChart={() => createChart(cell)}
              />
            );

          const chart = charts.find((chart) => 'chart:' + chart.id === widgetKey);
          const toolbar = (
            <WidgetToolbar
              name={chart ? chartLabels(chart).title : dashboardSections[widgetKey]}
              index={index}
              disabled={controlsDisabled}
              onMove={moveWidget}
              onHighlight={setDropTargetIndex}
              onEdit={() => editWidget(widgetKey)}
            />
          );
          const width = widgetWidth(settings, widgetKey);
          const highlight = dropTargetIndex === index ? ' widget-drop-target' : '';
          return (
            <div
              key={widgetKey}
              data-widget={widgetKey}
              className={`dashboard-widget widget-${width}${highlight}`}
            >
              {chart ? (
                <AnalyticsChart
                  profile={profile}
                  retryProfile={reloadProfile}
                  assessments={assessments}
                  chart={chart}
                  sessions={sessions}
                  range={dashboardRange(settings.widgetPeriods?.[widgetKey] || settings, today)}
                  controls={toolbar}
                />
              ) : (
                cards[widgetKey](toolbar)
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
