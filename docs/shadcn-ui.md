# Compact shadcn UI

The frontend uses Tailwind CSS v4 and local shadcn/ui components generated with the official CLI (new-york style, neutral base). Setup references: https://ui.shadcn.com/docs/installation/vite and https://ui.shadcn.com/docs/installation/manual . `components.json` declares the registry configuration; `src/styles/theme.css` holds the compact Baseline colors, typography, and spacing.

## Component coverage

- Buttons, inputs, textareas, labels, native selects, checkboxes, cards, tables, progress, and alerts are shadcn components. `components/app-ui.jsx` adapts existing form contracts without changing API payloads. Native selects are shadcn's Native Select component; date/color/number controls use shadcn Input with native input types.
- Session inspection, exercise editing, and assessment editing use Dialog. Destructive confirmations use Alert Dialog rather than `window.confirm`.
- Expandable exercise instructions/results use Collapsible. Navigation and calendar panel selectors use Tabs.
- The month view uses shadcn Calendar (react-day-picker), with a custom DayButton composition using its exported CalendarDayButton to show dates, scheduled activities, and cycle bands. Selecting a day opens the mobile detail view or desktop side panel. Cycle start/end picking remains on the month view.
- The heatmap overlay and pan/pinch/zoom components are removed from the app. Historical metric calculation utilities remain isolated; they are not connected to the calendar UI.
- Workouts uses shadcn Scroll Area for the category-filtered exercise list, workout editor, and saved-workout picker. Add buttons replace chips and dragging; exercise rows have plain numbers. A header action group opens the saved-workout Popover or a custom-exercise Dialog. Custom exercises are configured before being added to the current workout; saved workouts open without schedule/delete actions. Session/day drag sorting remains application logic because shadcn has no drag-and-drop primitive.

Generated components are in `src/components/ui`. Card has a small polymorphic `as` extension to retain semantic form/section/article elements. Native Select uses a full-width wrapper. The utility function uses clsx/tailwind-merge. These changes are project-owned, as expected for shadcn.

The prior CSS remains in a low-priority `legacy` cascade layer for layout rules while shadcn utilities control the shared UI. The old generic `.grid` class is namespaced so it cannot override Tailwind's grid utility inside dialogs. No external font request is required.

## Local review

From the repository root, run the Django server with DEBUG=true and the local SQLite configuration on 127.0.0.1:8000. Run `npm --prefix frontend run dev -- --port 5173`. Visit http://127.0.0.1:5173/ . The Vite proxy sends /api requests to Django. No production deployment is included in this change.

Validated: production build; frontend unit tests; Django training tests; local browser Home, calendar day details at mobile/desktop widths, session/assessment dialogs, exercise editor Apply changes, keyboard exercise reordering, dashboard checkbox/reorder controls, and confirmation cancellation. Browser inspection reported no console errors or warnings at the end. Pointer drag behavior is retained, but this pass did not test it on physical touch hardware.


## Charts

Dashboard bar, donut, and line charts and the Health Check recovery trend use the
official shadcn `ChartContainer`, tooltip, and legend components with Recharts 3.
The shared renderer lives in `src/components/charts/` and is loaded on demand.
Charts resize with their cards, use compact fixed plot heights, and expose full
labels and exact values through tooltips and an expandable Data table. Long bar
series scroll within the chart rather than stretching the dashboard. Existing
analytics queries, saved chart settings, and period controls are unchanged.

Source: https://ui.shadcn.com/docs/components/radix/chart
