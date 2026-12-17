import { chartLabels, chartQuery } from './chartLabels.js';
import { assessmentChartData } from './assessmentChartData.js';
import { Button } from '../../components/ui/button.jsx';
import React, { useEffect, useState, lazy, Suspense } from 'react';
import { api } from '../../lib/api.js';
import { AppCard } from '../../components/app-ui.jsx';
import { DataChart } from '../../components/charts/DataChart.jsx';
const AssessmentPlot = lazy(() => import('../../components/charts/AssessmentPlot.jsx'));
// Finger strength uses assessment and weigh-in history locally. Other metrics come from Django.
export function AnalyticsChart({
  chart,
  sessions,
  assessments = [],
  range,
  controls,
  profile,
  retryProfile,
}) {
  const [result, setResult] = useState(null),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    if (chart.metric === 'finger_strength') return;
    let active = true;
    setLoading(true);
    setError('');
    setResult(null);
    api('analytics/', 'POST', chartQuery(chart, range))
      .then((value) => {
        if (active) setResult(value);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    chart.metric,
    chart.group,
    chart.climbingActivities,
    chart.discipline,
    chart.scope,
    chart.medium,
    chart.board,
    range.start,
    range.end,
    sessions,
    retry,
  ]);
  const { title, summary, detail } = chartLabels(chart, sessions);
  const heading = (
    <>
      <h2>{title}</h2>
      <p className="text-xs text-muted-foreground">
        {range.label} · {summary}
      </p>
      <p className="text-xs text-muted-foreground">{detail}</p>
    </>
  );
  if (chart.metric === 'finger_strength') {
    const result = assessmentChartData(assessments, chart, range, profile);
    if (result.missingWeight)
      return (
        <AppCard className="panel" as="section">
          {controls}
          {heading}
          {!profile ? (
            <p role="status">Loading profile…</p>
          ) : profile.failed ? (
            <div role="alert">
              Couldn’t load weight history.{' '}
              <Button size="sm" onClick={retryProfile}>
                Retry
              </Button>
            </div>
          ) : (
            <p>Log a weight in Health check or set your profile weight.</p>
          )}
        </AppCard>
      );
    return (
      <AppCard className="panel" as="section">
        {controls}
        {heading}
        {chart.strength_mode === 'relative' && (
          <p className="text-xs text-muted-foreground">
            Latest weigh-in on or before each test
            {Number(profile.weight) > 0 &&
              ` · Profile fallback ${Number(profile.weight)} ${profile.weight_unit}`}
          </p>
        )}
        {result.omitted > 0 && (
          <p className="text-xs text-muted-foreground">
            {result.omitted} without a prior weight. Set a profile weight to include them.
          </p>
        )}
        {result.data.length ? (
          <Suspense fallback={<p>Loading chart…</p>}>
            <AssessmentPlot {...result} type={chart.type === 'bar' ? 'bar' : 'line'} />
          </Suspense>
        ) : result.omitted ? null : (
          <p className="py-6 text-sm text-muted-foreground">
            No matching assessments in this period.
          </p>
        )}
      </AppCard>
    );
  }
  const data = result?.data || [];
  const unit =
    result?.unit ||
    (chart.metric === 'time'
      ? 'min'
      : chart.metric === 'rpe'
        ? 'RPE'
        : chart.metric === 'count'
          ? 'count'
          : 'sessions');
  const type = chart.metric === 'rpe' && chart.type === 'pie' ? 'bar' : chart.type;
  return (
    <AppCard className="panel" as="section">
      {controls}
      {heading}
      {result?.unallocated_minutes > 0 && (
        <p className="text-xs text-muted-foreground">
          {result.unallocated_minutes.toFixed(1)} min cannot be assigned to this grouping. Shown as
          unallocated
          {['day', 'week', 'month'].includes(chart.group) ? ' within each date total' : ''}.
        </p>
      )}
      {chart.metric === 'rpe' && chart.type === 'pie' && (
        <p className="text-xs text-muted-foreground">
          Average RPE is shown as bars; it isn't a share of a total.
        </p>
      )}
      {error ? (
        <div role="alert" className="py-3 text-sm">
          <p>{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </Button>
        </div>
      ) : loading ? (
        <p role="status" className="py-6 text-sm text-muted-foreground">
          Loading chart…
        </p>
      ) : !data.length ? (
        <p className="py-6 text-sm text-muted-foreground">No matching data in this period.</p>
      ) : (
        <DataChart
          data={data}
          type={type}
          title={title}
          unit={unit}
          integer={['count', 'sessions'].includes(chart.metric)}
          dateAxis={['day', 'week', 'month'].includes(chart.group)}
          domain={chart.metric === 'rpe' ? [0, 10] : [0, 'auto']}
        />
      )}
    </AppCard>
  );
}
