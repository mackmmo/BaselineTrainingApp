# Training analytics and dashboard editing

Home has one Edit dashboard mode for visibility, reporting dates, layout, widths, and chart definitions. Layout uses an ordered two-column grid with full- or half-width widgets, and collapses to one column on mobile. Pointer dragging and arrow-key movement are supported. Save persists settings through the authenticated dashboard-preferences endpoint; Cancel discards the draft. Bar, pie, and line charts support measured exercise time, session counts, and average session RPE. Existing history remains usable for counts/RPE.

## Timing contract

Session.timer retains its existing wall-clock anchors and accumulated elapsed milliseconds. New optional fields are exercise_id (the active session-snapshot exercise UUID), exercise_anchor_ms (session elapsed time at last allocation), and exercise_ms (UUID to accumulated milliseconds). Completion settles the current exercise and binds the next at the same instant. Session pause/resume excludes paused time. Cache uses the existing user/session key; saving progress and completion persist the entire ledger to Django. Drop workout settles timing before changing the active exercise, and dropped workout snapshots retain their measured time. Deleting an exercise intentionally removes its snapshot; its old ledger entry is not assigned to another exercise or included in distribution charts.

No timing migration is required: this extends the validated timer JSON. Existing sessions do not get inferred exercise durations. Session duration corrections do not distribute arbitrary minutes across exercises. Rest between sets counts as time spent in the current exercise. Time after the last exercise remains session-only until the session is finished. Multiple-device concurrent timing has no conflict-resolution protocol; use one active timer at a time.

Time charts aggregate completed sessions only, using raw milliseconds before converting to minutes. They group by exercise/workout display name, existing workout category, or day/week/month. Dropped workout time is included when its exercise snapshot remains. Counts/RPE aggregate by calendar period. Week labels are Monday dates; partial weeks respect the selected date filter. Cycle scope includes explicit assignment and unassigned records within inclusive cycle dates, but excludes records assigned to another cycle. PR assessments are also scoped to the selected cycle.

## Activity classification

Each exercise has an activity code independent of workout focus. Supported labels: Bouldering, Hangboarding, Strength, Recovery, Physical Therapy, Route climbing, Campus board, Warm-up, and Unclassified. Library entries carry explicit defaults derived from their preset groups. The workout editor allows overrides; scheduling copies the label into the session snapshot. Session details also allow reclassification, including completed sessions, without changing the template, timing, or results. The endpoint checks session ownership and validates activity codes.

Migration 0013 backfills templates and snapshots only on frozen exact exercise name + target matches. Unknown/custom entries become Unclassified. Existing explicit labels are preserved. New activity charts default to grouping measured time by these codes; unknown time remains visible as Unclassified rather than being omitted. No retrospective time is invented.

Home shows all training with reporting-date controls in Edit dashboard. Its header has no cycle filter or cycle-planning action. Calendar retains cycle filtering and planning.

Next Session and Upcoming Sessions are fixed below the welcome header. They always display and are excluded from dashboard layout/visibility controls. Existing preference keys remain accepted for backward compatibility, but cannot hide these header elements.

Upcoming Sessions is a text-style popover trigger inside Next Session, limited to today through six days ahead (inclusive). Selecting an entry opens its editing dialog. The default analytics layout pairs summary, goal, force PRs, and history in half-width widgets, with new charts also half-width. Explicit saved widths win; Reset layout clears placement/width overrides without deleting charts or changing reporting filters. Mobile remains single-column.

Widget content uses container queries: metric typography, chart dimensions, label wrapping, form columns, and table spacing respond to the actual widget width. Wide pie widgets place their values beside the plot; narrow widgets stack content. Font sizes are bounded for readability.
