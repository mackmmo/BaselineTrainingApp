# Training analytics and dashboard editing

Home has one Edit dashboard mode for visibility, reporting dates, layout, widths, and chart definitions. Layout uses an ordered two-column grid with full- or half-width widgets, and collapses to one column on mobile. Pointer dragging and arrow-key movement are supported. Save persists settings through the authenticated dashboard-preferences endpoint; Cancel discards the draft. Bar, pie, and line charts support measured exercise time, session counts, and average session RPE. Existing history remains usable for counts/RPE.

## Timing contract

Session.timer retains its existing wall-clock anchors and accumulated elapsed milliseconds. New optional fields are exercise_id (the active session-snapshot exercise UUID), exercise_anchor_ms (session elapsed time at last allocation), and exercise_ms (UUID to accumulated milliseconds). Completion settles the current exercise and binds the next at the same instant. Session pause/resume excludes paused time. Cache uses the existing user/session key; saving progress and completion persist the entire ledger to Django. Drop workout settles timing before changing the active exercise, and dropped workout snapshots retain their measured time. Deleting an exercise intentionally removes its snapshot; its old ledger entry is shown as Unallocated time, never assigned to another exercise.

No timing migration is required: this extends the validated timer JSON. Existing sessions do not get inferred exercise durations. Session duration corrections do not distribute arbitrary minutes across exercises. Rest between sets counts as time spent in the current exercise. Time after the last exercise remains session-only until the session is finished. Multiple-device concurrent timing has no conflict-resolution protocol; use one active timer at a time.

Time charts aggregate completed sessions only, using raw milliseconds before converting to minutes. They group by exercise/workout display name, existing workout category, or day/week/month. Dropped workout time is included when its exercise snapshot remains. Counts/RPE aggregate by calendar period. Week labels are Monday dates; partial weeks respect the selected date filter. Cycle scope includes explicit assignment and unassigned records within inclusive cycle dates, but excludes records assigned to another cycle. PR assessments are also scoped to the selected cycle.

## Activity classification

Each exercise has an activity code independent of workout focus. Supported labels: Bouldering, Hangboarding, Strength, Recovery, Physical Therapy, Route climbing, Campus board, Warm-up, and Unclassified. Library entries carry explicit defaults derived from their preset groups. The workout editor allows overrides; scheduling copies the label into the session snapshot. Session details also allow reclassification, including completed sessions, without changing the template, timing, or results. The endpoint checks session ownership and validates activity codes.

Migration 0013 backfills templates and snapshots only on frozen exact exercise name + target matches. Unknown/custom entries become Unclassified. Existing explicit labels are preserved. New activity charts default to grouping measured time by these codes; unknown time remains visible as Unclassified rather than being omitted. No retrospective time is invented.

Home shows all training with reporting-date controls in Edit dashboard. Its header has no cycle filter or cycle-planning action. Calendar retains cycle filtering and planning.

Next Session and Upcoming Sessions are fixed below the welcome header. They always display and are excluded from dashboard layout/visibility controls. Existing preference keys remain accepted for backward compatibility, but cannot hide these header elements.

Upcoming Sessions is a text-style popover trigger inside Next Session, limited to today through six days ahead (inclusive). Selecting an entry opens its editing dialog. The default analytics layout pairs summary, goal, force PRs, and history in half-width widgets, with new charts also half-width. Explicit saved widths win; Reset layout clears placement/width overrides without deleting charts or changing reporting filters. Mobile remains single-column.

Widget content uses container queries: metric typography, chart dimensions, label wrapping, form columns, and table spacing respond to the actual widget width. Wide pie widgets place their values beside the plot; narrow widgets stack content. Font sizes are bounded for readability.

The weekly snapshot now uses the current calendar week (Monday–Sunday), with seven horizontal clickable day columns and all session statuses. Day selection opens a dialog containing that day's sessions, exercise details, and edits for unfinished sessions. Empty days link to the selected calendar day. The Next Session card background and its keyboard-accessible View session action open full details; Begin remains separate.

The Monday–Sunday schedule is now always visible inside the extended Next Session card, below a horizontal separator and Week Schedule heading. The former week popover trigger is removed; day buttons still open their editing dialog.

## Authoritative chart data

POST /api/analytics/ validates metric, grouping, and inclusive reporting dates, then aggregates only the authenticated user’s completed sessions. React renders the returned values and displays loading/errors with retry. Legacy actual_minutes and timer elapsed time without a matching exercise snapshot are retained as Unallocated time; date groups include that time in their totals. Unclassified means a timed exercise exists without an activity label, while Unallocated means its exercise breakdown is unknown. Raw milliseconds are converted after allocation; totals never discard orphaned timing entries. Average RPE ignores missing ratings and uses bars or lines, never pie slices. No historical exercise durations are invented.

Count charts support the same groupings as time. Workout/category/date groups count non-dropped workout occurrences in completed sessions (including repeated workouts within a session). Activity/exercise groups count completed exercises by result position; legacy snapshots without results count their exercises. Session count remains a separate metric. Switching time/count preserves the grouping.

## Per-widget controls

The global dashboard edit mode is replaced by settings within each widget. Each widget saves or cancels its own edits, supports half/full width and removal, and has an always-available drag handle that persists layout immediately. Add widget creates charts or restores hidden standard widgets. Charts, summary, and history store independent reporting periods under widgetPeriods keyed by widget ID. Existing preferences fall back to the old reporting period until overridden. Force PRs remain all-time with their existing setup selector; goals retain their own edit form.

## Climbing sessions and health checks

Session.kind distinguishes training (workout snapshots) from climbing (location/type, timer, optional climb log). Indoor allows bouldering/rope; outdoor allows bouldering/sport/trad. Climbing never creates a synthetic workout or exercise. Completion pauses the timer and offers Save & complete or Skip & complete; closing the dialog leaves the session paused and unfinished. Route grades retain their grading system; attempts, quantity and outcome are stored separately. Time charts allocate climbing duration once to Bouldering/Route climbing or Climbing category. Workout/exercise counts exclude standalone climbing; session counts include it.

Health check is a dedicated navigation destination with recovery trends, soreness frequencies, new-injury report counts and history. The pre-workout prompt appears at most once per cycle-relative seven-day week, on/after a deterministic random training date in that week. Scheduled training dates are used so short weeks can be sampled; without dates the current start is eligible. When cycles overlap, explicit session assignment wins; unassigned sessions use the active cycle with the latest start. No prompts outside an active cycle, on resume/completed sessions, or for climbing. Skip is recorded and suppresses the prompt for that cycle week. Missed weeks are not backfilled. Recovery is self-reported 1–5, injury yes/no plus optional notes, and soreness multiple areas. These are reported observations, not injury diagnoses or calculated recovery. The workout timer starts only after saving/skipping. Authenticated read-only history and owner-scoped submission preserve the data for later analyses. Existing dashboard widgets remain separate.

Health check now owns a per-user prompt frequency: off, every new workout, daily, weekly (default), or every two weeks. All automatic modes require an active cycle; randomized timing is retained for seven/fourteen-day windows. Saved/skipped automatic prompts satisfy their interval. Manual Add check-in uses the same questionnaire, works without a cycle or workout and with prompts off, and does not consume automatic prompts. Records distinguish manual/prompt sources; multiple manual records per day are supported. Daily is capped across cycles and every-workout is capped by session. Cycle deletion preserves check-in history with a null cycle.
