import { defaultWidgetWidths } from './dashboardData.js';

export function widgetWidth(settings, widgetKey) {
  return (
    settings.widths?.[widgetKey] ||
    defaultWidgetWidths[widgetKey] ||
    (widgetKey.startsWith('chart:') ? 'half' : 'full')
  );
}

// Older layouts can contain fixed header keys, missing widgets or duplicates.
export function visibleWidgetOrder(settings, cards) {
  const visibleKeys = settings.order.filter(
    (key) => settings.visible.includes(key) && cards[key] && !['next', 'upcoming'].includes(key),
  );
  const chartKeys = (settings.charts ?? []).map((chart) => 'chart:' + chart.id);
  const availableKeys = [...visibleKeys, ...chartKeys];
  const savedOrder = (settings.layout ?? []).filter((key) => availableKeys.includes(key));
  return [...new Set([...savedOrder, ...availableKeys])];
}

export function addChart(settings, order, cell, id) {
  const chart = { id, title: 'Training time', metric: 'time', group: 'activity', type: 'bar' };
  return placeWidget(
    { ...settings, charts: [...(settings.charts ?? []), chart] },
    order,
    'chart:' + id,
    cell,
  );
}

// Built-in cards can be restored with their settings. Custom charts are deleted.
export function removeWidget(settings, order, widgetKey) {
  if (!widgetKey.startsWith('chart:')) {
    return { ...settings, visible: settings.visible.filter((key) => key !== widgetKey) };
  }
  const widths = { ...settings.widths };
  const widgetPeriods = { ...settings.widgetPeriods };
  delete widths[widgetKey];
  delete widgetPeriods[widgetKey];
  return {
    ...settings,
    widths,
    widgetPeriods,
    layout: order.filter((key) => key !== widgetKey),
    charts: settings.charts.filter((chart) => 'chart:' + chart.id !== widgetKey),
  };
}

// Match the six-column desktop grid. A single spare column is too narrow for a widget.
export function dashboardCells(order, widthFor) {
  const cells = [];
  let remainingColumns = 6;
  function fillRowGaps(index) {
    const width = remainingColumns === 3 ? 'half' : 'third';
    const columnSpan = width === 'half' ? 3 : 2;
    while (remainingColumns >= columnSpan && remainingColumns < 6) {
      cells.push({ index, width });
      remainingColumns -= columnSpan;
    }
  }
  order.forEach((key, index) => {
    const columnSpan = { third: 2, half: 3 }[widthFor(key)] ?? 6;
    if (columnSpan > remainingColumns) {
      fillRowGaps(index);
      remainingColumns = 6;
    }
    cells.push({ key, index });
    remainingColumns -= columnSpan;
  });
  fillRowGaps(order.length);
  cells.push({ index: order.length, mobileOnly: cells.at(-1)?.width != null });
  return cells;
}

export function placeWidget(settings, order, key, { index, width }) {
  const layout = [...order];
  layout.splice(index, 0, key);
  return width
    ? { ...settings, layout, widths: { ...settings.widths, [key]: width } }
    : { ...settings, layout };
}
