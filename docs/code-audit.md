# Code audit and session walkthrough

This is a map of the local checkout with the activity queue changes. Start with the walkthrough, then use the inventory to locate a file. Paths are relative to the repository root.

## Follow a sign-in and a training update

1. [App](../frontend/src/app/App.jsx) calls [useAuth](../frontend/src/features/auth/useAuth.js). Django checks its cookie at `GET /api/auth/`. A failed check offers Retry. A signed-out visitor sees [Login](../frontend/src/features/auth/Login.jsx), which submits credentials and the optional signup code. The API client handles the CSRF token.
2. Once Django returns a username, App mounts [TrainingProvider](../frontend/src/providers/TrainingProvider.jsx) around [TrainingApp](../frontend/src/app/TrainingApp.jsx). The provider requests workouts, sessions, cycles, assessments and goals in parallel. It waits for all five before showing Home. A failed load offers Retry and Sign out.
3. `useTrainingData()` reads the nearest provider. It makes no request. For example, use `const { sessions, isBusy } = useTrainingData()` inside a component to read the current records and pending action state. Changing a shared collection renders consumers again. A screen that only needs display data can still receive props.
4. When Scheduler saves a plan, `planSaved` calls `refreshTrainingData`. When an activity finishes, `saveSession` updates the shared sessions from the saved response. The next Home render sees that update. Only the active session hook holds the unsaved notes and timer edits.
5. Sign out sends DELETE to Django. On success React unmounts the provider and its children, including the workout editor. The browser timer cache remains keyed by username and session ID. A failed sign-out keeps the current data visible and displays the error.

## Naming audit

Use `username` for the signed-in account and `activeSession` for a training record. The provider's `runTrainingAction` manages pending actions and errors. `refreshTrainingData` reloads the five collections. The session hook exposes `beginSession`, `completedSessionId` and `sessionAwaitingLocation`. Home's `scrollToNextSessionDay` selects the day and scrolls the week list. Health check uses `creatineGrams` and `averageRecovery`. API field names and saved dashboard keys remain unchanged.

The audit focused on the React entry point, auth, provider, scheduler and session hooks, and selected dashboard, assessment and health calculations. The workout builder now uses names like `hasUnsavedChanges`, `selectedCategory` and `replaceExercise`.

### Follow a dashboard change

1. HomeDashboard reads the saved preferences through useDashboardPreferences. UpcomingTraining stays above the grid, independent of widget order.
2. DashboardGrid uses visibleWidgetOrder and dashboardCells to find visible cards and available spaces. WidgetToolbar supports dragging and arrow keys.
3. useWidgetEditor saves moves and restored cards immediately. Settings and new charts use a draft until Save. A failed save keeps the draft open.
4. useDashboardPreferences stores the settings returned by Django. Each card uses its own period when present and falls back to the dashboard period. useChartBodyweight shares check-in history across relative strength charts.

### Follow a widget edit

- `WidgetSettings.jsx` chooses the sections and keeps Save, Cancel and Remove together. The section components live in `dashboard/settings/`.
- `ChartSettings.jsx` previews the query and switches between climbing filters and assessment inputs. Personal records share the activity picker with climbing filters.
- `widgetRules.js` handles metric changes, compatible grouping options and validation. `useWidgetEditor.js` applies changes to one draft. Only Save commits form edits.
- `DateRangeSettings.jsx` and `AppearanceSettings.jsx` handle dates and sizing for both charts and built-in widgets. The stored property names remain compatible with Django.

### Follow a workout edit

1. WorkoutBuilder reads saved workouts from the training provider. SavedWorkoutPicker loads other users' workouts only when the Shared tab opens.
2. useWorkoutDraft opens a detached copy. An owned workout keeps its ID for updates. A shared copy loses its ID and starts private.
3. ExerciseLibrary uses one useExerciseLibrary instance for desktop and mobile. Adding an exercise copies its settings into the draft. Saving an exercise to the library is a separate API write.
4. WorkoutEditor sends edits to the draft hook. Save workout writes the draft to Django and refreshes the provider so the Scheduler sees the saved record.

## Trace a Scheduler action

1. [TrainingApp](../frontend/src/app/TrainingApp.jsx) reads shared records and calls [useScheduler](../frontend/src/features/calendar/useScheduler.js) once. It passes the resulting scheduler object to the toolbar and screen. Home uses the same object's goals and day ordering. Selecting Edit in the week strip calls `editScheduledDay`, which opens Scheduler and passes the exact date to `scheduler.editDay`.
2. [SchedulerScreen](../frontend/src/features/calendar/SchedulerScreen.jsx) connects calendar clicks to `scheduler.pickDay`. The hook reads the screen width and dispatches a plain action. [schedulerState](../frontend/src/features/calendar/schedulerState.js) takes the previous state and this action and returns the next state. It has no API calls or browser dependencies. Change `pickDay` there to adjust what the first and second cycle taps do.
3. The Schedule menu calls `openSchedule`. The reducer chooses a day in the displayed month and opens the requested panel. The selected cycle filters Scheduler. Home keeps showing the entire day. The cycle form owns its text fields and submits its own changes.
4. On a successful plan save, `planSaved` refreshes the shared records before closing the editor. The hook also handles reordering and deleting a planned day. [useSession](../frontend/src/features/sessions/useSession.js) owns starting and finishing individual activities and receives `scheduler.selectDate` to keep the selection in sync.
5. [Scheduler tests](../frontend/tests/scheduler.test.js) exercise these transitions and render the planner. Run `node --test tests/scheduler.test.js` from frontend.

## Scheduling after a completed session

[DayPlanner](../frontend/src/features/calendar/DayPlanner.jsx) looks for a planned training session on the selected date. If found, it posts the workout to that session's workouts endpoint. Otherwise it creates a new session. [ClimbingPlanForm](../frontend/src/features/sessions/ClimbingPlanForm.jsx) creates a separate climbing session. Finishing a session leaves both options available on the same day. The API still rejects adding a workout to a completed record. The completed-day check remains for new assessments.

## Trace a climbing day

1. [HomeDashboard](../frontend/src/features/dashboard/HomeDashboard.jsx) asks [homeData](../frontend/src/features/dashboard/homeData.js) for the next stored record. [DayActivities](../frontend/src/features/calendar/DayActivities.jsx) can also start a particular workout by ID.
2. [TrainingApp](../frontend/src/app/TrainingApp.jsx) owns navigation and calls [useSession](../frontend/src/features/sessions/useSession.js). Search that hook for `beginSession` to change the location prompt, check-in or start time. The server returns the updated session. [WorkoutTimer](../frontend/src/features/sessions/WorkoutTimer.jsx) displays it. [workoutTimer.js](../frontend/src/features/sessions/workoutTimer.js) calculates elapsed milliseconds and handles the browser cache.
3. [SessionScreen](../frontend/src/features/sessions/SessionScreen.jsx) renders the active workout, climbing view or Up Next screen. [ClimbingSession](../frontend/src/features/sessions/ClimbingSession.jsx) displays the plan. Change scope defaults in [climbingScopes](../frontend/src/features/sessions/climbingScopes.js). Existing plans retain their saved parameters. [ClimbingCompletion](../frontend/src/features/sessions/ClimbingCompletion.jsx) collects route details. Adding a climb calls `saveClimbs` and leaves the clock running.
4. `requestRating` pauses the clock before RPE. `saveSession` sends the final PATCH. [SessionSerializer](../backend/training/serializers.py) checks duration, results and effort. The saved response drives `advance` so a failed write cannot move the user forward.
5. [dayOrder](../frontend/src/features/calendar/dayOrder.js) expands grouped workouts and interleaves assessments and climbs by position. [activityQueue](../frontend/src/features/sessions/activityQueue.js) excludes completed items and rotates earlier unfinished items to the end. [UpNext](../frontend/src/features/sessions/UpNext.jsx) presents two items. Starting the next item calls `startQueued`. An assessment opens the result form and advances on save.
6. For training, [ExerciseFlow](../frontend/src/features/sessions/ExerciseFlow.jsx) shows the selected block. [checklist](../frontend/src/features/sessions/checklist.js) derives intervals from check times. These include rest while running. [session_structure](../backend/training/session_structure.py) projects workout snapshots back into the flat exercise and result arrays used by the API. Do not reorder those arrays independently.

## Refactoring priorities

1. **Session navigation and timing.** The transitions now live in useSession. The next step is to narrow its public API as the screen evolves. Keep API writes separate from the pure decision about what screen comes next. Cover failed saves, a canceled rating, returning after refresh and dropping the current workout first. Home selects a stored record while the queue selects an ordered day item. Compare both for an interleaved day before consolidating them.
2. **Django session writes.** SessionSerializer and SessionViewSet both coordinate nested data. Extract the operations that change workout snapshots and rebuild the flat projection inside the existing transaction. Keep request validation and user ownership checks at the API boundary. Verify repeated templates, dropped blocks and partially completed workouts.
3. **Dashboard and editor.** Separate assessment protocol metadata from the form so UpNext and DayActivities can import labels independently. Preserve old dashboard preference normalization when changing widget settings.
4. **Styles.** The two stylesheets overlap. Move one feature at a time, starting with the schedule, and compare desktop and narrow screens. Preserve the legacy cascade layer until overrides have been checked. A class-name search alone misses state-dependent selectors.
5. **Cleanup candidates.** The earlier review identified nine icon assets, four JSX components and several helpers outside the main source graph. The workout draft module is now used by the editor. Review the matching tests before retiring helpers. useWorkoutDraft uses `moveItem` from dayOrder, which takes a destination index. The older reorder helper takes an insertion position. Avoid swapping them without checking downward moves. The legacy training-goal endpoint remains registered alongside goals. Check external clients before removal.

## Inventory

The frontend classification follows static and lazy imports from main.jsx using esbuild, with separate entry points for tests and previews. Reachable means a file is referenced, not that every export runs. Django routes, settings, package markers and migrations were checked separately. The inventory excludes local databases, dependencies and build output. Generated migrations, lockfiles and assets are preserved. Draft previews are development tools.


### Repository root

| File | Role or recommendation |
| --- | --- |
| [.dockerignore](../.dockerignore) | Docker build exclusions |
| [.gitignore](../.gitignore) | Local file exclusions |
| [Dockerfile](../Dockerfile) | Build frontend and serve through Django |
| [README.md](../README.md) | Reference documentation |

### backend/config

| File | Role or recommendation |
| --- | --- |
| [__init__.py](../backend/config/__init__.py) | Python package marker |
| [settings.py](../backend/config/settings.py) | Environment, database and authentication configuration |
| [urls.py](../backend/config/urls.py) | REST router and endpoints |
| [wsgi.py](../backend/config/wsgi.py) | Server entry point |

### backend

| File | Role or recommendation |
| --- | --- |
| [manage.py](../backend/manage.py) | Django command entry point |
| [requirements.txt](../backend/requirements.txt) | Backend dependencies |
| [ruff.toml](../backend/ruff.toml) | Python formatter defaults and migration exclusions |

### backend/training

| File | Role or recommendation |
| --- | --- |
| [__init__.py](../backend/training/__init__.py) | Python package marker |
| [activities.py](../backend/training/activities.py) | Canonical activity identifiers |
| [analytics.py](../backend/training/analytics.py) | Chart query validation and aggregation |
| [checkins.py](../backend/training/checkins.py) | Check-in validation and prompt frequency |

### backend/training/migrations

| File | Role or recommendation |
| --- | --- |
| [0001_initial.py](../backend/training/migrations/0001_initial.py) | Keep migration history in sequence |
| [0002_assessment.py](../backend/training/migrations/0002_assessment.py) | Keep migration history in sequence |
| [0003_assessment_status_alter_assessment_load.py](../backend/training/migrations/0003_assessment_status_alter_assessment_load.py) | Keep migration history in sequence |
| [0004_cycle_color.py](../backend/training/migrations/0004_cycle_color.py) | Keep migration history in sequence |
| [0005_assessment_left_load_assessment_right_load_and_more.py](../backend/training/migrations/0005_assessment_left_load_assessment_right_load_and_more.py) | Keep migration history in sequence |
| [0006_assessment_measurement.py](../backend/training/migrations/0006_assessment_measurement.py) | Keep migration history in sequence |
| [0007_alter_assessment_duration_seconds.py](../backend/training/migrations/0007_alter_assessment_duration_seconds.py) | Keep migration history in sequence |
| [0008_session_timer.py](../backend/training/migrations/0008_session_timer.py) | Keep migration history in sequence |
| [0009_traininggoal.py](../backend/training/migrations/0009_traininggoal.py) | Keep migration history in sequence |
| [0010_assessment_position_session_position.py](../backend/training/migrations/0010_assessment_position_session_position.py) | Keep migration history in sequence |
| [0011_sessionworkout.py](../backend/training/migrations/0011_sessionworkout.py) | Keep migration history in sequence |
| [0012_dashboardpreference.py](../backend/training/migrations/0012_dashboardpreference.py) | Keep migration history in sequence |
| [0013_exercise_activities.py](../backend/training/migrations/0013_exercise_activities.py) | Keep migration history in sequence |
| [0014_session_climbing_location_session_climbing_type_and_more.py](../backend/training/migrations/0014_session_climbing_location_session_climbing_type_and_more.py) | Keep migration history in sequence |
| [0015_trainingcheckin.py](../backend/training/migrations/0015_trainingcheckin.py) | Keep migration history in sequence |
| [0016_healthcheckpreference_and_more.py](../backend/training/migrations/0016_healthcheckpreference_and_more.py) | Keep migration history in sequence |
| [0017_userprofile.py](../backend/training/migrations/0017_userprofile.py) | Keep migration history in sequence |
| [0018_workout_sharing.py](../backend/training/migrations/0018_workout_sharing.py) | Keep migration history in sequence |
| [0019_exercise_library.py](../backend/training/migrations/0019_exercise_library.py) | Keep migration history in sequence |
| [0020_board_climbing.py](../backend/training/migrations/0020_board_climbing.py) | Keep migration history in sequence |
| [0021_unplanned_session.py](../backend/training/migrations/0021_unplanned_session.py) | Keep migration history in sequence |
| [0022_goals_and_performance_periods.py](../backend/training/migrations/0022_goals_and_performance_periods.py) | Keep migration history in sequence |
| [0023_climbing_scopes.py](../backend/training/migrations/0023_climbing_scopes.py) | Keep migration history in sequence |
| [0024_workout_day_position.py](../backend/training/migrations/0024_workout_day_position.py) | Keep migration history in sequence |
| [0025_checkin_measurements.py](../backend/training/migrations/0025_checkin_measurements.py) | Keep migration history in sequence |
| [__init__.py](../backend/training/migrations/__init__.py) | Python package marker |

### backend/training

| File | Role or recommendation |
| --- | --- |
| [models.py](../backend/training/models.py) | Database schema |
| [route_tags.py](../backend/training/route_tags.py) | Accepted route tags |
| [serializers.py](../backend/training/serializers.py) | API validation and nested record updates |
| [session_structure.py](../backend/training/session_structure.py) | Workout snapshots and flat projection |
| [test_abort_session.py](../backend/training/test_abort_session.py) | Regression coverage |
| [test_analytics.py](../backend/training/test_analytics.py) | Regression coverage |
| [test_checkins.py](../backend/training/test_checkins.py) | Regression coverage |
| [test_climbing.py](../backend/training/test_climbing.py) | Regression coverage |
| [test_exercise_library.py](../backend/training/test_exercise_library.py) | Regression coverage |
| [test_prescription.py](../backend/training/test_prescription.py) | Regression coverage |
| [test_profile.py](../backend/training/test_profile.py) | Regression coverage |
| [test_workout_sharing.py](../backend/training/test_workout_sharing.py) | Regression coverage |
| [tests.py](../backend/training/tests.py) | Regression coverage |
| [views.py](../backend/training/views.py) | API actions, user ownership and transactions |

### docs

| File | Role or recommendation |
| --- | --- |
| [dashboard.md](../docs/dashboard.md) | Reference documentation |
| [preset-library.md](../docs/preset-library.md) | Reference documentation |
| [session-schema.md](../docs/session-schema.md) | Reference documentation |
| [shadcn-ui.md](../docs/shadcn-ui.md) | Reference documentation |
| [training-analytics.md](../docs/training-analytics.md) | Reference documentation |
| [training-reference.md](../docs/training-reference.md) | Reference documentation |

### frontend

| File | Role or recommendation |
| --- | --- |
| [.prettierignore](../frontend/.prettierignore) | Generated files excluded from formatting |
| [.prettierrc.json](../frontend/.prettierrc.json) | Frontend formatter defaults |
| [README.md](../frontend/README.md) | Reference documentation |
| [components.json](../frontend/components.json) | shadcn generator configuration |
| [index.html](../frontend/index.html) | Browser entry document |
| [jsconfig.json](../frontend/jsconfig.json) | Editor module resolution |
| [package-lock.json](../frontend/package-lock.json) | Reproducible dependency installation |
| [package.json](../frontend/package.json) | Frontend dependencies and scripts |

### frontend/previews/icons

| File | Role or recommendation |
| --- | --- |
| [bouldering-draft.svg](../frontend/previews/icons/bouldering-draft.svg) | Standalone preview or design reference |
| [campus-board-draft.svg](../frontend/previews/icons/campus-board-draft.svg) | Standalone preview or design reference |
| [hangboarding-draft.svg](../frontend/previews/icons/hangboarding-draft.svg) | Standalone preview or design reference |
| [other-activity-draft.svg](../frontend/previews/icons/other-activity-draft.svg) | Standalone preview or design reference |
| [physical-therapy-draft.svg](../frontend/previews/icons/physical-therapy-draft.svg) | Standalone preview or design reference |
| [recovery-draft.svg](../frontend/previews/icons/recovery-draft.svg) | Standalone preview or design reference |
| [rope-climbing-draft.svg](../frontend/previews/icons/rope-climbing-draft.svg) | Standalone preview or design reference |
| [strength-draft.svg](../frontend/previews/icons/strength-draft.svg) | Standalone preview or design reference |
| [warm-up-draft.svg](../frontend/previews/icons/warm-up-draft.svg) | Standalone preview or design reference |

### frontend/previews

| File | Role or recommendation |
| --- | --- |
| [week-schedule.html](../frontend/previews/week-schedule.html) | Standalone preview or design reference |
| [week-schedule.jsx](../frontend/previews/week-schedule.jsx) | Standalone preview or design reference |
| [workout-times.html](../frontend/previews/workout-times.html) | Standalone preview or design reference |
| [workout-times.jsx](../frontend/previews/workout-times.jsx) | Standalone preview or design reference |

### frontend/public

| File | Role or recommendation |
| --- | --- |
| [baseline-logo.png](../frontend/public/baseline-logo.png) | Public logo referenced by login and navigation |

### frontend/src/app

| File | Role or recommendation |
| --- | --- |
| [App.jsx](../frontend/src/app/App.jsx) | Login state and provider mounting |
| [TrainingApp.jsx](../frontend/src/app/TrainingApp.jsx) | Signed-in navigation, page composition and feature hooks |
| [AppNavigation.jsx](../frontend/src/app/AppNavigation.jsx) | Desktop and mobile navigation |

### frontend/src/assets/activity-icons

| File | Role or recommendation |
| --- | --- |
| [bouldering.svg](../frontend/src/assets/activity-icons/bouldering.svg) | Outside the app import graph. Review for removal. |
| [campus-board.svg](../frontend/src/assets/activity-icons/campus-board.svg) | Outside the app import graph. Review for removal. |
| [hangboarding.svg](../frontend/src/assets/activity-icons/hangboarding.svg) | Outside the app import graph. Review for removal. |
| [other-activity.svg](../frontend/src/assets/activity-icons/other-activity.svg) | Outside the app import graph. Review for removal. |
| [physical-therapy.svg](../frontend/src/assets/activity-icons/physical-therapy.svg) | Outside the app import graph. Review for removal. |
| [recovery.svg](../frontend/src/assets/activity-icons/recovery.svg) | Outside the app import graph. Review for removal. |
| [rope-climbing.svg](../frontend/src/assets/activity-icons/rope-climbing.svg) | Outside the app import graph. Review for removal. |
| [strength.svg](../frontend/src/assets/activity-icons/strength.svg) | Outside the app import graph. Review for removal. |
| [warm-up.svg](../frontend/src/assets/activity-icons/warm-up.svg) | Outside the app import graph. Review for removal. |

### frontend/src/components

| File | Role or recommendation |
| --- | --- |
| [ActivityIcon.jsx](../frontend/src/components/ActivityIcon.jsx) | Outside the app import graph. Review for removal. |
| [ConfirmHost.jsx](../frontend/src/components/ConfirmHost.jsx) | Shared confirmation dialogs |
| [DragHandle.jsx](../frontend/src/components/DragHandle.jsx) | Reorder interaction and drop targeting |
| [app-ui.jsx](../frontend/src/components/app-ui.jsx) | Shared application wrappers over UI primitives |

### frontend/src/components/charts

| File | Role or recommendation |
| --- | --- |
| [AssessmentPlot.jsx](../frontend/src/components/charts/AssessmentPlot.jsx) | Finger strength chart rendering |
| [DataChart.jsx](../frontend/src/components/charts/DataChart.jsx) | Lazy chart loading |
| [DataChartContent.jsx](../frontend/src/components/charts/DataChartContent.jsx) | Chart rendering and data presentation |

### frontend/src/components/ui

| File | Role or recommendation |
| --- | --- |
| [alert-dialog.jsx](../frontend/src/components/ui/alert-dialog.jsx) | Shared UI primitive |
| [alert.jsx](../frontend/src/components/ui/alert.jsx) | Shared UI primitive |
| [badge.jsx](../frontend/src/components/ui/badge.jsx) | Shared UI primitive |
| [button.jsx](../frontend/src/components/ui/button.jsx) | Shared UI primitive |
| [calendar.jsx](../frontend/src/components/ui/calendar.jsx) | Shared UI primitive |
| [card.jsx](../frontend/src/components/ui/card.jsx) | Shared UI primitive |
| [chart.jsx](../frontend/src/components/ui/chart.jsx) | Shared UI primitive |
| [checkbox.jsx](../frontend/src/components/ui/checkbox.jsx) | Shared UI primitive |
| [collapsible.jsx](../frontend/src/components/ui/collapsible.jsx) | Shared UI primitive |
| [dialog.jsx](../frontend/src/components/ui/dialog.jsx) | Shared UI primitive |
| [input.jsx](../frontend/src/components/ui/input.jsx) | Shared UI primitive |
| [label.jsx](../frontend/src/components/ui/label.jsx) | Shared UI primitive |
| [native-select.jsx](../frontend/src/components/ui/native-select.jsx) | Shared UI primitive |
| [popover.jsx](../frontend/src/components/ui/popover.jsx) | Shared UI primitive |
| [progress.jsx](../frontend/src/components/ui/progress.jsx) | Shared UI primitive |
| [scroll-area.jsx](../frontend/src/components/ui/scroll-area.jsx) | Shared UI primitive |
| [separator.jsx](../frontend/src/components/ui/separator.jsx) | Shared UI primitive |
| [switch.jsx](../frontend/src/components/ui/switch.jsx) | Shared UI primitive |
| [table.jsx](../frontend/src/components/ui/table.jsx) | Shared UI primitive |
| [tabs.jsx](../frontend/src/components/ui/tabs.jsx) | Shared UI primitive |
| [textarea.jsx](../frontend/src/components/ui/textarea.jsx) | Shared UI primitive |
| [tooltip.jsx](../frontend/src/components/ui/tooltip.jsx) | Shared UI primitive |

### frontend/src/features/assessments

| File | Role or recommendation |
| --- | --- |
| [AssessmentDialog.jsx](../frontend/src/features/assessments/AssessmentDialog.jsx) | Modal form and save callback |
| [Assessments.jsx](../frontend/src/features/assessments/Assessments.jsx) | Assessment form, protocol labels and results |

### frontend/src/features/auth

| File | Role |
| --- | --- |
| [Login.jsx](../frontend/src/features/auth/Login.jsx) | Sign-in and registration form |
| [useAuth.js](../frontend/src/features/auth/useAuth.js) | Django account checks, sign-in and sign-out |

### frontend/src/features/calendar

| File | Role or recommendation |
| --- | --- |
| [BlockManager.jsx](../frontend/src/features/calendar/BlockManager.jsx) | Cycle editing and calendar range selection |
| [CycleOverview.jsx](../frontend/src/features/calendar/CycleOverview.jsx) | Multi-month cycle views |
| [DayActivities.jsx](../frontend/src/features/calendar/DayActivities.jsx) | Shared ordered day list |
| [DayPlanner.jsx](../frontend/src/features/calendar/DayPlanner.jsx) | Planned and immediate activity creation |
| [Goals.jsx](../frontend/src/features/calendar/Goals.jsx) | Goal widget and editing |
| [SchedulerScreen.jsx](../frontend/src/features/calendar/SchedulerScreen.jsx) | Toolbar, scheduler panels and Home day summary |
| [schedulerState.js](../frontend/src/features/calendar/schedulerState.js) | Date, view, cycle and planning transitions |
| [useScheduler.js](../frontend/src/features/calendar/useScheduler.js) | Scheduler actions, filtering and day updates |
| [ScheduleMenu.jsx](../frontend/src/features/calendar/ScheduleMenu.jsx) | Scheduler actions |
| [TrainingCalendar.jsx](../frontend/src/features/calendar/TrainingCalendar.jsx) | Calendar display and day selection |
| [calendarBlocks.js](../frontend/src/features/calendar/calendarBlocks.js) | Cycle colors and inclusive date membership |
| [calendarMetrics.js](../frontend/src/features/calendar/calendarMetrics.js) | Test-only helper. Review with its tests. |
| [calendarZoom.js](../frontend/src/features/calendar/calendarZoom.js) | Test-only helper. Review with its tests. |
| [cycleOverview.js](../frontend/src/features/calendar/cycleOverview.js) | Overview date calculations |
| [dayOrder.js](../frontend/src/features/calendar/dayOrder.js) | Mixed item order, deletion targets and workout rows |
| [goals.js](../frontend/src/features/calendar/goals.js) | Goal and performance date calculations |

### frontend/src/features/dashboard

| File | Role or recommendation |
| --- | --- |
| [AnalyticsChart.jsx](../frontend/src/features/dashboard/AnalyticsChart.jsx) | API requests and local assessment chart selection |
| [ClimbingRecords.jsx](../frontend/src/features/dashboard/ClimbingRecords.jsx) | Climbing record table and inspection links |
| [DashboardControls.jsx](../frontend/src/features/dashboard/DashboardControls.jsx) | Outside the app import graph. Review for removal. |
| [DashboardGrid.jsx](../frontend/src/features/dashboard/DashboardGrid.jsx) | Visible widgets, chart rendering and toolbar placement |
| [useDashboardPreferences.js](../frontend/src/features/dashboard/useDashboardPreferences.js) | Load and save preferences |
| [useChartBodyweight.js](../frontend/src/features/dashboard/useChartBodyweight.js) | Profile and weight history for relative strength |
| [useWidgetEditor.js](../frontend/src/features/dashboard/useWidgetEditor.js) | Widget drafts and layout changes |
| [WidgetToolbar.jsx](../frontend/src/features/dashboard/WidgetToolbar.jsx) | Pointer and keyboard movement |
| [AddWidget.jsx](../frontend/src/features/dashboard/AddWidget.jsx) | Empty grid slots |
| [UpcomingTraining.jsx](../frontend/src/features/dashboard/UpcomingTraining.jsx) | Next session and Week Schedule |
| [PersonalRecords.jsx](../frontend/src/features/dashboard/PersonalRecords.jsx) | Finger strength and climbing records |
| [History.jsx](../frontend/src/features/dashboard/History.jsx) | History list and selection |
| [HomeDashboard.jsx](../frontend/src/features/dashboard/HomeDashboard.jsx) | Home summary, week and dashboard composition |
| [NextWorkout.jsx](../frontend/src/features/dashboard/NextWorkout.jsx) | Outside the app import graph. Review for removal. |
| [Segments.jsx](../frontend/src/features/dashboard/Segments.jsx) | Segmented controls |
| [WeekSchedule.jsx](../frontend/src/features/dashboard/WeekSchedule.jsx) | Week selection and proportional rings |
| [WidgetSettings.jsx](../frontend/src/features/dashboard/WidgetSettings.jsx) | Widget configuration |
| [assessmentChartData.js](../frontend/src/features/dashboard/assessmentChartData.js) | Hand selection, weight lookup and scaling |
| [chartLabels.js](../frontend/src/features/dashboard/chartLabels.js) | Chart labels and API query construction |
| [climbingRecords.js](../frontend/src/features/dashboard/climbingRecords.js) | Grade ranking by climbing activity |
| [dashboardData.js](../frontend/src/features/dashboard/dashboardData.js) | Date ranges, defaults and preference compatibility |
| [dashboardLayout.js](../frontend/src/features/dashboard/dashboardLayout.js) | Grid spacing and widget placeholders |
| [historyData.js](../frontend/src/features/dashboard/historyData.js) | History grouping |
| [homeData.js](../frontend/src/features/dashboard/homeData.js) | Next record, activity titles and PRs |
| [nextWorkout.js](../frontend/src/features/dashboard/nextWorkout.js) | Test-only helper. Review with its tests. |

### frontend/src/features/health

| File | Role or recommendation |
| --- | --- |
| [HealthCheck.jsx](../frontend/src/features/health/HealthCheck.jsx) | Check-in forms and preferences |
| [HomeCheckIn.jsx](../frontend/src/features/health/HomeCheckIn.jsx) | Home prompt trigger |

### frontend/src/features/profile

| File | Role or recommendation |
| --- | --- |
| [Profile.jsx](../frontend/src/features/profile/Profile.jsx) | Account settings and weight |

### frontend/src/features/sessions

| File | Role or recommendation |
| --- | --- |
| [ClimbingCompletion.jsx](../frontend/src/features/sessions/ClimbingCompletion.jsx) | Add, finish and edit log forms |
| [ClimbingPlanForm.jsx](../frontend/src/features/sessions/ClimbingPlanForm.jsx) | Select scope, medium and board |
| [ClimbingSession.jsx](../frontend/src/features/sessions/ClimbingSession.jsx) | Climbing prescription, labels and log list |
| [CompletionBubble.jsx](../frontend/src/features/sessions/CompletionBubble.jsx) | Exercise completion control |
| [ExerciseFlow.jsx](../frontend/src/features/sessions/ExerciseFlow.jsx) | Workout checklist and results |
| [RouteName.jsx](../frontend/src/features/sessions/RouteName.jsx) | Debounced route search |
| [RouteTagPicker.jsx](../frontend/src/features/sessions/RouteTagPicker.jsx) | Route tag selection and display |
| [ScopeFields.jsx](../frontend/src/features/sessions/ScopeFields.jsx) | Scope-specific parameters |
| [SessionEffort.jsx](../frontend/src/features/sessions/SessionEffort.jsx) | RPE control and finish dialog |
| [SessionExercises.jsx](../frontend/src/features/sessions/SessionExercises.jsx) | Scheduled exercise detail and editing |
| [SessionScreen.jsx](../frontend/src/features/sessions/SessionScreen.jsx) | Active training, climbing and Up Next screens |
| [SessionInspect.jsx](../frontend/src/features/sessions/SessionInspect.jsx) | Shared details and inspection dialog |
| [UpNext.jsx](../frontend/src/features/sessions/UpNext.jsx) | Next two activities and start action |
| [WorkoutTimer.jsx](../frontend/src/features/sessions/WorkoutTimer.jsx) | Clock display and pause or adjust controls |
| [activityQueue.js](../frontend/src/features/sessions/activityQueue.js) | Next unfinished items for the day |
| [boards.js](../frontend/src/features/sessions/boards.js) | Board labels |
| [checklist.js](../frontend/src/features/sessions/checklist.js) | Exercise completion and interval recalculation |
| [climbingLog.js](../frontend/src/features/sessions/climbingLog.js) | Grade scales and outcomes |
| [climbingScopes.js](../frontend/src/features/sessions/climbingScopes.js) | Scope presets and previous climb matching |
| [exerciseTiming.js](../frontend/src/features/sessions/exerciseTiming.js) | Exercise allocations and corrections |
| [useSession.js](../frontend/src/features/sessions/useSession.js) | Session state, start prompts, saving, queue transitions and abort |
| [workoutTimer.js](../frontend/src/features/sessions/workoutTimer.js) | Clock arithmetic and local cache |

### frontend/src/features/workouts

| File | Role or recommendation |
| --- | --- |
| [ExerciseInfo.jsx](../frontend/src/features/workouts/ExerciseInfo.jsx) | Instructions and equipment |
| [PresetLibrary.jsx](../frontend/src/features/workouts/PresetLibrary.jsx) | Outside the app import graph. Review for removal. |
| [WorkoutBuilder.jsx](../frontend/src/features/workouts/WorkoutBuilder.jsx) | Coordinates the editor, picker and exercise dialogs |
| [workoutDraft.js](../frontend/src/features/workouts/workoutDraft.js) | Draft copies and API payloads |
| [useWorkoutDraft.js](../frontend/src/features/workouts/useWorkoutDraft.js) | Draft operations and saving |
| [WorkoutEditor.jsx](../frontend/src/features/workouts/WorkoutEditor.jsx) | Workout fields and exercise rows |
| [SavedWorkoutPicker.jsx](../frontend/src/features/workouts/SavedWorkoutPicker.jsx) | Owned and shared workout selection |
| [ExerciseLibrary.jsx](../frontend/src/features/workouts/ExerciseLibrary.jsx) | Exercise browser |
| [useExerciseLibrary.js](../frontend/src/features/workouts/useExerciseLibrary.js) | Preset filters, custom exercises and sharing |
| [WorkoutDetails.jsx](../frontend/src/features/workouts/WorkoutDetails.jsx) | Exercise configuration |
| [activityTypes.js](../frontend/src/features/workouts/activityTypes.js) | Activity names and classification |
| [exerciseGuidance.js](../frontend/src/features/workouts/exerciseGuidance.js) | Exercise instructions |
| [prescription.js](../frontend/src/features/workouts/prescription.js) | Prescription normalization and summary |
| [presets.js](../frontend/src/features/workouts/presets.js) | Base exercise library |
| [reorderExercises.js](../frontend/src/features/workouts/reorderExercises.js) | Test-only helper. Review with its tests. |
| [trainingPresets.js](../frontend/src/features/workouts/trainingPresets.js) | Additional exercise definitions |

### Shared hooks and providers

| File | Role |
| --- | --- |
| [useToday.js](../frontend/src/hooks/useToday.js) | Local day rollover and wake-up checks |
| [TrainingProvider.jsx](../frontend/src/providers/TrainingProvider.jsx) | Shared records, action state and useTrainingData |

### frontend/src/lib

| File | Role or recommendation |
| --- | --- |
| [api.js](../frontend/src/lib/api.js) | Session credentials and CSRF handling |
| [apiResponse.js](../frontend/src/lib/apiResponse.js) | Parse API responses and errors |
| [dragOrder.js](../frontend/src/lib/dragOrder.js) | List drop position |
| [dates.js](../frontend/src/lib/dates.js) | Local date keys and day headings |
| [duration.js](../frontend/src/lib/duration.js) | Time display and weekly shares |
| [utils.js](../frontend/src/lib/utils.js) | Tailwind class merging |

### frontend/src

| File | Role or recommendation |
| --- | --- |
| [main.jsx](../frontend/src/main.jsx) | Mount React and global providers |

### frontend/src/styles

| File | Role or recommendation |
| --- | --- |
| [style.css](../frontend/src/styles/style.css) | Legacy layout and responsive rules |
| [theme.css](../frontend/src/styles/theme.css) | Tailwind theme, imports and overrides |

### frontend/tests

| File | Role or recommendation |
| --- | --- |
| [activityQueue.test.js](../frontend/tests/activityQueue.test.js) | Regression coverage |
| [apiResponse.test.js](../frontend/tests/apiResponse.test.js) | Regression coverage |
| [assessmentChartData.test.js](../frontend/tests/assessmentChartData.test.js) | Regression coverage |
| [calendarBlocks.test.js](../frontend/tests/calendarBlocks.test.js) | Regression coverage |
| [calendarMetrics.test.js](../frontend/tests/calendarMetrics.test.js) | Regression coverage |
| [calendarZoom.test.js](../frontend/tests/calendarZoom.test.js) | Regression coverage |
| [checklist.test.js](../frontend/tests/checklist.test.js) | Regression coverage |
| [climbingRecords.test.js](../frontend/tests/climbingRecords.test.js) | Regression coverage |
| [climbingRecordsView.test.js](../frontend/tests/climbingRecordsView.test.js) | Regression coverage |
| [climbingScopes.test.js](../frontend/tests/climbingScopes.test.js) | Regression coverage |
| [cycleOverview.test.js](../frontend/tests/cycleOverview.test.js) | Regression coverage |
| [dashboardData.test.js](../frontend/tests/dashboardData.test.js) | Regression coverage |
| [dashboardLayout.test.js](../frontend/tests/dashboardLayout.test.js) | Regression coverage |
| [dayActivityTypes.test.js](../frontend/tests/dayActivityTypes.test.js) | Regression coverage |
| [dayOrder.test.js](../frontend/tests/dayOrder.test.js) | Regression coverage |
| [dragOrder.test.js](../frontend/tests/dragOrder.test.js) | Regression coverage |
| [duration.test.js](../frontend/tests/duration.test.js) | Regression coverage |
| [exerciseTiming.test.js](../frontend/tests/exerciseTiming.test.js) | Regression coverage |
| [goals.test.js](../frontend/tests/goals.test.js) | Regression coverage |
| [homeData.test.js](../frontend/tests/homeData.test.js) | Regression coverage |
| [nextWorkout.test.js](../frontend/tests/nextWorkout.test.js) | Regression coverage |
| [prescription.test.js](../frontend/tests/prescription.test.js) | Regression coverage |
| [reorderExercises.test.js](../frontend/tests/reorderExercises.test.js) | Regression coverage |
| [authentication.test.js](../frontend/tests/authentication.test.js) | Startup, login and provider rendering |
| [scheduler.test.js](../frontend/tests/scheduler.test.js) | Day selection, cycle ranges, goals and planner rendering |
| [sessionFlow.test.js](../frontend/tests/sessionFlow.test.js) | Same-day scheduling and session rendering |
| [sessionDisplay.test.js](../frontend/tests/sessionDisplay.test.js) | Regression coverage |
| [sessionSnapshot.test.js](../frontend/tests/sessionSnapshot.test.js) | Regression coverage |
| [workoutDraft.test.js](../frontend/tests/workoutDraft.test.js) | Regression coverage |
| [workoutTimer.test.js](../frontend/tests/workoutTimer.test.js) | Regression coverage |

### frontend

| File | Role or recommendation |
| --- | --- |
| [vite.config.js](../frontend/vite.config.js) | React build, aliases and API proxy |

### Repository root

| File | Role or recommendation |
| --- | --- |
| [render.separate.yaml](../render.separate.yaml) | Alternative split-service blueprint |
| [render.yaml](../render.yaml) | Docker deployment blueprint |

## Reproduce the checks

From frontend run `node --test tests/*.test.js` and `npm run build`. The records view test uses Vite to render JSX in memory. From backend with dependencies installed, set DEBUG to true and DATABASE_URL to sqlite:///:memory: for this shell, then run `python manage.py test --noinput`. Use Prettier 3.5.3 for frontend source and tests and Ruff 0.11.12 for backend Python. Both formatter configurations are in the repository. Formatter binaries are separate development tools.
