import React from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '../ui/chart.jsx';
export default function AssessmentPlot({ data, series, unit, type, scale }) {
  const format = (value) =>
    scale ? `${(value * 100).toFixed(1)}% BW` : `${Number(value).toFixed(2)} ${unit}`;
  const axis = scale
    ? {
        domain: scale.domain,
        ticks: scale.ticks,
        interval: 0,
        width: 52,
        tickFormatter: (value) => `${+(value * 100).toFixed(1)}%`,
      }
    : { width: 38, domain: [0, 'auto'] };
  const colors = ['#496745', '#617f91'];
  const keys = Object.keys(series),
    config = Object.fromEntries(
      keys.map((key, i) => [key, { label: series[key], color: colors[i] }]),
    );
  const Plot = type === 'bar' ? BarChart : LineChart;
  return (
    <div className="min-w-0 mt-3">
      <ChartContainer config={config} className="h-[220px] w-full aspect-auto min-w-0">
        <Plot data={data} accessibilityLayer margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} syncWithTicks={!!scale} />
          <XAxis
            dataKey="label"
            tickFormatter={(value) => value.slice(5)}
            minTickGap={24}
            axisLine={false}
            tickLine={false}
          />
          <YAxis {...axis} axisLine={false} tickLine={false} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, name) => (
                  <span>
                    {series[name]}: {format(value)}
                  </span>
                )}
              />
            }
          />
          <ChartLegend content={<ChartLegendContent />} />
          {keys.map((key) =>
            type === 'bar' ? (
              <Bar
                key={key}
                dataKey={key}
                fill={`var(--color-${key})`}
                maxBarSize={24}
                radius={[3, 3, 0, 0]}
                isAnimationActive={false}
              />
            ) : (
              <Line
                key={key}
                dataKey={key}
                stroke={`var(--color-${key})`}
                strokeWidth={2}
                dot={{ r: 3 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            ),
          )}
        </Plot>
      </ChartContainer>
      <details className="text-xs mt-2">
        <summary className="cursor-pointer">
          Data · {data.length} {data.length === 1 ? 'entry' : 'entries'}
        </summary>
        <div className="overflow-auto max-h-48">
          <table className="w-full">
            <thead>
              <tr>
                <th className="text-left">Date</th>
                {keys.map((key) => (
                  <th key={key} className="text-right">
                    {series[key]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  {keys.map((key) => (
                    <td key={key} className="text-right">
                      {row[key] == null ? '—' : format(row[key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
