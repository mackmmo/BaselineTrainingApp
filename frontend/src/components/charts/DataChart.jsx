import React, { lazy, Suspense } from 'react';

const Chart = lazy(() => import('./DataChartContent.jsx'));

export function DataChart(props) {
  return (
    <Suspense
      fallback={
        <div
          className="h-[220px] flex items-center justify-center text-sm text-muted-foreground"
          role="status"
        >
          Loading chart…
        </div>
      }
    >
      <Chart {...props} />
    </Suspense>
  );
}
