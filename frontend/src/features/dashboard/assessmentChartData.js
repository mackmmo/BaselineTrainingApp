const poundsPerKg = 2.2046226218;

function relativeScale(data, series) {
  const values = data
    .flatMap((row) => Object.keys(series).map((key) => row[key]))
    .filter(Number.isFinite);
  if (!values.length) return null;
  const min = Math.min(...values) * 100,
    max = Math.max(...values) * 100;
  const midpoint = (min + max) / 2;
  const span = Math.max(10, (max - min) * 2);
  const magnitude = 10 ** Math.floor(Math.log10(span / 5));
  const step = [1, 2, 2.5, 5, 10]
    .map((factor) => factor * magnitude)
    .find((value) => value >= span / 5);
  const low = Math.max(0, Math.round(midpoint / step - 2.5) * step);
  const ticks = Array.from({ length: 6 }, (_, index) => (low + index * step) / 100);
  return { domain: [ticks[0], ticks[5]], ticks };
}

export function assessmentChartData(assessments, chart, range, profile) {
  const hand = chart.hand_display || 'separate',
    relative = chart.strength_mode === 'relative';
  const valid = (row) =>
    Number.isFinite(Number(row?.weight)) &&
    Number(row.weight) > 0 &&
    ['kg', 'lb'].includes(row.weight_unit);
  // The API returns newest first, including the latest entry for repeated weigh-ins on a day.
  const weights = relative ? (profile?.weights || []).filter(valid) : [];
  const fallback = relative && valid(profile) ? profile : null;
  let omitted = 0;
  const series =
    hand === 'separate'
      ? { left: 'Left', right: 'Right' }
      : hand === 'combined'
        ? { combined: 'Left + right' }
        : { [hand]: hand === 'left' ? 'Left' : 'Right' };
  const buckets = new Map();
  if (relative && !fallback && !weights.length) {
    return { data: [], series, missingWeight: true, scale: null, unit: '% BW' };
  }
  for (const a of assessments) {
    if (
      a.status !== 'completed' ||
      a.protocol !== 'force_sensor' ||
      a.measurement !== (chart.measurement || 'ten_second') ||
      a.date > range.end ||
      (range.start && a.date < range.start)
    )
      continue;
    if (
      a.grip.trim().toLowerCase() !== (chart.grip || 'Half crimp').trim().toLowerCase() ||
      Number(a.edge_mm) !== Number(chart.edge_mm || 20)
    )
      continue;
    // Never apply a later weigh-in to an older assessment. Fall back to the profile weight.
    const weighIn = relative
      ? (weights.find((row) => row.recorded_date <= a.date) ?? fallback)
      : null;
    if (relative && !weighIn) {
      omitted++;
      continue;
    }
    const unit = relative ? weighIn.weight_unit : chart.unit || 'kg';
    const conversion = a.unit === unit ? 1 : unit === 'lb' ? poundsPerKg : 1 / poundsPerKg;
    const result = (value) =>
      value == null || value === ''
        ? null
        : (Number(value) * conversion) / (relative ? Number(weighIn.weight) : 1);
    const left = result(a.hand === 'separate' ? a.left_load : a.hand === 'left' ? a.load : null),
      right = result(a.hand === 'separate' ? a.right_load : a.hand === 'right' ? a.load : null);
    const values =
      hand === 'combined'
        ? { combined: left !== null && right !== null ? left + right : null }
        : { left, right };
    let label = a.date;
    if (chart.group === 'month') label = a.date.slice(0, 7);
    if (chart.group === 'week') {
      const d = new Date(a.date + 'T12:00:00Z');
      d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
      label = d.toISOString().slice(0, 10);
    }
    for (const key of Object.keys(series))
      if (values[key] != null) {
        if (!buckets.has(label)) buckets.set(label, { label, sums: {}, counts: {} });
        const b = buckets.get(label);
        b.sums[key] = (b.sums[key] || 0) + values[key];
        b.counts[key] = (b.counts[key] || 0) + 1;
      }
  }
  const data = [...buckets.values()]
    .sort((a, b) => a.label.localeCompare(b.label))
    .map((b) => ({
      label: b.label,
      ...Object.fromEntries(
        Object.keys(series).map((key) => [key, b.counts[key] ? b.sums[key] / b.counts[key] : null]),
      ),
    }));
  const scale = relative ? relativeScale(data, series) : null;
  return {
    data,
    series,
    missingWeight: false,
    omitted,
    scale,
    unit: relative ? '% BW' : (chart.unit || 'kg') === 'kg' ? 'kgf' : 'lbf',
  };
}
