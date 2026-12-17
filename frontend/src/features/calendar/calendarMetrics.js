export const baseMetrics = [
  { id: 'off', label: 'Off' },
  {
    id: 'rpe',
    label: 'RPE',
    unit: '/10',
    description: 'Mean RPE of completed sessions',
    min: 1,
    max: 10,
  },
];
const valid = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
export function assessmentSeries(rows) {
  const series = new Map();
  for (const a of rows.filter((a) => a.status === 'completed')) {
    const sides = a.hand === 'separate' ? ['left', 'right'] : [a.hand];
    for (const hand of sides) {
      const key = JSON.stringify([
        a.protocol,
        a.measurement || 'custom',
        hand,
        a.grip.trim().toLowerCase(),
        Number(a.edge_mm),
        a.duration_seconds == null ? null : Number(a.duration_seconds),
        a.unit,
      ]);
      const id = 'assessment:' + key;
      if (!series.has(id))
        series.set(id, {
          id,
          label: `${a.protocol === 'force_sensor' ? 'Tindeq' : a.protocol === 'weighted_hang' ? 'Hang' : 'Block lift'} · ${a.measurement === 'peak_force' ? 'peak' : a.measurement === 'ten_second' ? '10s avg' : 'custom'} · ${hand} · ${a.grip} · ${a.edge_mm}mm${a.duration_seconds ? ' · ' + a.duration_seconds + 's' : ''} · ${a.unit}`,
          unit: a.protocol === 'force_sensor' ? (a.unit === 'kg' ? 'kgf' : 'lbf') : a.unit,
          description: 'Daily mean of matching assessment results',
          samples: [],
        });
      const value = a.hand === 'separate' ? a[hand + '_load'] : a.load;
      if (valid(value)) series.get(id).samples.push({ date: a.date, value: Number(value) });
    }
  }
  return [...series.values()].sort((a, b) => a.label.localeCompare(b.label));
}
export function metricData(metric, sessions) {
  const groups = new Map();
  const add = (date, value) => groups.set(date, [...(groups.get(date) || []), value]);
  if (metric.samples) {
    for (const s of metric.samples) add(s.date, s.value);
  } else if (metric.id === 'rpe')
    for (const s of sessions.filter((s) => s.status === 'completed')) {
      if (valid(s.effort)) add(s.date, Number(s.effort));
    }
  const values = new Map(
    [...groups].map(([date, x]) => [date, x.reduce((a, b) => a + b, 0) / x.length]),
  );
  const nums = [...values.values()];
  return {
    values,
    min: metric.min ?? (nums.length ? Math.min(...nums) : 0),
    max: metric.max ?? (nums.length ? Math.max(...nums) : 0),
  };
}
export function heatColor(value, min, max) {
  if (value == null) return null;
  const t = max === min ? 0.5 : Math.max(0, Math.min(1, (value - min) / (max - min)));
  return `hsl(${Math.round(205 - 180 * t)} 60% ${Math.round(94 - 22 * t)}%)`;
}
export const metricNumber = (value) => Number(value.toFixed(1)).toLocaleString();

export function heatForDate(date, data) {
  const points = [...data.values]
    .map(([d, v]) => [Date.parse(d + 'T00:00:00Z') / 86400000, v])
    .sort((a, b) => a[0] - b[0]);
  const day = Date.parse(date + 'T00:00:00Z') / 86400000;
  const at = (x) => {
    if (!points.length || x < points[0][0] || x > points.at(-1)[0]) return null;
    const next = points.findIndex((p) => p[0] >= x);
    if (points[next][0] === x) return points[next][1];
    const [a, av] = points[next - 1],
      [b, bv] = points[next];
    return av + ((bv - av) * (x - a)) / (b - a);
  };
  const value = at(day);
  if (value == null) return { value: null, interpolated: false, background: null };
  const left = at(day - 0.5) ?? value,
    right = at(day + 0.5) ?? value;
  return {
    value,
    interpolated: !data.values.has(date),
    background: `linear-gradient(90deg,${heatColor(left, data.min, data.max)},${heatColor(value, data.min, data.max)} 50%,${heatColor(right, data.min, data.max)})`,
  };
}
