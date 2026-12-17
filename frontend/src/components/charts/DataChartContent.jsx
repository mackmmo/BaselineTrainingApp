import { formatDuration } from '../../lib/duration.js';
import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '../ui/chart.jsx';

const colors = ['#496745', '#849b64', '#bb9750', '#617f91', '#a57068', '#8b7a9c', '#777b58'];
const shortLabel = (value) =>
  String(value).length > 16 ? `${String(value).slice(0, 15)}…` : value;
const shortDate = (value) =>
  new Date(Number(value)).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

export default function DataChart({
  data,
  type = 'bar',
  title,
  unit,
  integer = false,
  dateAxis = false,
  domain = [0, 'auto'],
}) {
  const rows = data.map((row, index) => ({
    ...row,
    segment: `item${index}`,
    fill: colors[index % colors.length],
    ...(dateAxis
      ? { timestamp: Date.parse(row.label.length === 7 ? `${row.label}-01` : row.label) }
      : {}),
  }));
  const config = {
    value: { label: unit, color: colors[0] },
    ...Object.fromEntries(rows.map((row) => [row.segment, { label: row.label, color: row.fill }])),
  };
  const format = (value) =>
    Number(value).toLocaleString(undefined, { maximumFractionDigits: integer ? 0 : 1 });
  const formattedValue = (value) =>
    unit === 'min' ? formatDuration(value) : `${format(value)} ${unit}`;
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const tooltip = (
    <ChartTooltip
      content={
        <ChartTooltipContent
          hideLabel
          formatter={(value, name, item) => (
            <div className="flex max-w-64 items-center justify-between gap-3 text-xs">
              <span className="break-words">{item.payload.label}</span>
              <span className="shrink-0 font-medium tabular-nums">{formattedValue(value)}</span>
            </div>
          )}
        />
      }
    />
  );
  const plotHeight = type === 'bar' ? Math.max(160, rows.length * 28 + 28) : 220;
  const xAxis = dateAxis
    ? {
        dataKey: 'timestamp',
        type: 'number',
        scale: 'time',
        domain: ['dataMin', 'dataMax'],
        tickFormatter: shortDate,
      }
    : { dataKey: 'label', tickFormatter: shortLabel };
  return (
    <div className="min-w-0 mt-3" aria-label={title}>
      {type === 'pie' && total === 0 ? (
        <p className="py-8 text-sm text-muted-foreground">All recorded values are zero.</p>
      ) : (
        <div className={type === 'bar' ? 'max-h-64 overflow-y-auto overflow-x-hidden' : 'min-w-0'}>
          <ChartContainer
            config={config}
            className="w-full min-w-0 aspect-auto"
            style={{ height: plotHeight }}
          >
            {type === 'pie' ? (
              <PieChart accessibilityLayer>
                {tooltip}
                <Pie
                  data={rows}
                  dataKey="value"
                  nameKey="segment"
                  innerRadius="48%"
                  outerRadius="75%"
                  paddingAngle={rows.length > 1 ? 2 : 0}
                  strokeWidth={2}
                  isAnimationActive={false}
                />
                <ChartLegend
                  content={
                    <ChartLegendContent
                      nameKey="segment"
                      className="max-h-14 flex-wrap overflow-y-auto gap-x-3 gap-y-1 pt-1 text-[10px] [&>div]:min-w-0 [&>div]:max-w-full [&>div]:break-words"
                    />
                  }
                />
              </PieChart>
            ) : type === 'line' ? (
              <LineChart
                accessibilityLayer
                data={rows}
                margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
              >
                <CartesianGrid vertical={false} />
                <XAxis
                  {...xAxis}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                  tickMargin={8}
                  height={30}
                />
                <YAxis
                  domain={domain}
                  width={30}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={!integer}
                  tickCount={5}
                />
                {tooltip}
                <Line
                  dataKey="value"
                  type="linear"
                  stroke="var(--color-value)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                />
              </LineChart>
            ) : (
              <BarChart
                accessibilityLayer
                data={rows}
                layout="vertical"
                margin={{ top: 4, right: 12, bottom: 0, left: 0 }}
              >
                <CartesianGrid horizontal={false} />
                <XAxis
                  type="number"
                  domain={domain}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={!integer}
                  tickCount={4}
                />
                <YAxis
                  dataKey="label"
                  type="category"
                  width={92}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={shortLabel}
                  interval={0}
                />
                {tooltip}
                <Bar
                  dataKey="value"
                  fill="var(--color-value)"
                  radius={[0, 3, 3, 0]}
                  maxBarSize={18}
                  isAnimationActive={false}
                />
              </BarChart>
            )}
          </ChartContainer>
        </div>
      )}
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-muted-foreground">
          Data · {rows.length} {rows.length === 1 ? 'entry' : 'entries'}
        </summary>
        <div className="max-h-48 overflow-auto mt-2">
          <table className="w-full text-xs">
            <caption className="sr-only">{title}</caption>
            <thead className="sr-only">
              <tr>
                <th>Label</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.segment} className="border-b">
                  <td className="py-1.5 pr-2 break-words">{row.label}</td>
                  <td className="py-1.5 text-right tabular-nums whitespace-nowrap">
                    {formattedValue(row.value)}
                    {type === 'pie' && total > 0
                      ? ` · ${Math.round((row.value / total) * 100)}%`
                      : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
