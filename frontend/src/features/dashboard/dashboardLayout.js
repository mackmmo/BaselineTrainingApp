// Match the six-column desktop grid. A single spare column is too narrow for a widget.
export function dashboardCells(order, widthFor) {
  const cells = [];
  let remaining = 6;
  function fill(index) {
    const width = remaining === 3 ? 'half' : 'third';
    const span = width === 'half' ? 3 : 2;
    while (remaining >= span && remaining < 6) {
      cells.push({ index, width });
      remaining -= span;
    }
  }
  order.forEach((key, index) => {
    const span = { third: 2, half: 3 }[widthFor(key)] ?? 6;
    if (span > remaining) {
      fill(index);
      remaining = 6;
    }
    cells.push({ key, index });
    remaining -= span;
  });
  fill(order.length);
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
