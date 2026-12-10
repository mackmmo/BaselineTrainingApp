# Dashboard and activity reporting

## Implemented

Home has user-specific section visibility and ordering, persisted by `DashboardPreference` through `/api/dashboard-preferences/`. The ⋮ handles in Customize reorder sections. Preferences are account-backed, so they follow the user across devices.

Reporting periods: this week (Monday through today), this month through today, last 28 calendar days including today, all dates through today, and an inclusive custom date range. Dates use the app's local calendar day. The period applies to the summary and session history, intersecting the selected cycle filter. Summary uses completed sessions only: session count, recorded actual minutes, and average of recorded session RPE. Missing values are not invented. Upcoming/in-progress sessions and the goal countdown remain operational sections independent of the reporting range. PRs remain explicitly all-time and setup-specific.

The previous unscoped Scheduled/Completed/Training time strip has been removed.

## Activity pie charts: future data contract

Current categories describe a training emphasis (Strength, Endurance, Technique, Recovery), not an activity. They cannot reliably distinguish bouldering from hangboarding. Add an explicit activity type to reusable workout templates and copy it to each scheduled SessionWorkout. Suggested controlled values: bouldering, routes, hangboarding, campus, strength, recovery, other/unclassified. Do not silently classify old records from their names. Let the user classify them; preserve an unclassified bucket.

The chart's measure must be explicit:

- Workout count: count eligible workout snapshots within completed sessions in the chosen date range, grouped by activity. A multi-workout session contributes multiple workouts. Define partially performed/dropped workouts separately rather than marking their remaining work complete.
- Recorded time: the current session-wide timer does not measure individual workouts. Do not attribute all session minutes to every child workout, or present planned-duration proportions as measured time. If time distribution is desired, record workout-level elapsed intervals automatically on transitions, with a defined treatment of rests/pauses and manual corrections. No individual exercise Start button is needed. Historical sessions without that breakdown must show unallocated time.

Keep chart aggregation separate from presentation so the same grouped values can drive a pie/donut and an accessible table. Always include the reporting dates, unit (workouts or minutes), total, legend, and unclassified/unallocated values. The new dashboard preferences provide a place to enable and position that chart when its data contract is implemented.
