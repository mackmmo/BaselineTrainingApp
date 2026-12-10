# Session → Workout → Exercise

## Domain contract

A **Session** is one scheduled training occasion. It owns the date, cycle, day order, status, a single timer, effort, duration, and notes. A session can contain multiple workouts. Begin starts the session once; Complete advances through exercises in workout order without additional start actions.

A **SessionWorkout** is a session-owned snapshot of a reusable workout. It owns its name, category, estimated minutes, order, dropped flag, exercises, and results. Its optional source points to the reusable `Workout` library record. Editing or deleting the template never changes a scheduled snapshot. Deleting a session cascades to its snapshots; deleting a template only clears the source reference.

An **Exercise** belongs to one session workout. Its JSON record contains a stable UUID, name, target, and optional configuration (weight, unit, sets, reps, hold/rest duration, notes). Results currently remain an aligned array on the same workout. All structural mutations move/delete the exercise and its result together, transactionally. IDs survive moves and are regenerated when a template is scheduled again.

## Storage and compatibility

`SessionWorkout.session` is a real foreign key. Exercises are embedded JSON children, not separate database rows. This matches the current small-app use case while defining an explicit parent boundary.

The old `Session.exercises`, `Session.results`, and `Session.minutes` fields remain compatibility projections of non-dropped workouts. `session_structure.project()` is their write path. New UI code receives `workouts[]`, plus a flattened exercise sequence annotated with `workout_id` and `workout_name` for the step-by-step flow. Do not add new independently editable state to the flat projections. A later migration can remove them once all clients use nested workouts and results addressed by stable exercise IDs.

The older `Workout` model and `/api/workouts/` resource are reusable **templates**, not scheduled children. This distinction avoids turning one template edit into changes to every scheduled session.

## Editing rules

- Home remains Home; the upcoming card is **Next Session**.
- Upcoming sessions can be selected, renamed/rescheduled, and have workouts added or dropped. Their exercises can be inspected, reordered within their owning workout, or deleted.
- Deleting an exercise removes its session-specific result after confirmation; the reusable template is untouched.
- Dropping a workout sets `dropped=true`, retains its exercises and recorded results, and excludes its remaining work from the flow and planned duration. Recorded results remain viewable. It does not claim unfinished exercises were completed.
- Completed sessions reject exercise structural edits and workout add/drop operations.
- Assessments remain independent dated records. They are not silently converted into exercises or session children. Their existing day ordering still works.
- A session with no remaining exercises can be finished if already in progress. An empty planned session cannot begin from the UI; add a workout or delete the session.

## API

- `POST /api/sessions/` with `workout_id` creates a session and its first snapshot.
- `POST /api/sessions/{id}/workouts/` with `{operation: "add", workout_id}` appends a template snapshot; `{operation: "drop", id}` drops a child workout.
- `PATCH /api/sessions/{id}/` supports session name/date, `delete_exercise` (current flattened index), or `exercise_order` (complete index permutation, constrained to each workout). These compatibility operations should eventually become stable-ID endpoints with revision checking for concurrent-device edits.
- Existing result/timer updates remain supported and are synchronized to the owning workout snapshots.
- All mutation paths enforce session/template ownership.

## Migration

Migration `0011_sessionworkout` copies every existing session into exactly one child workout, preserving exercise order, configuration, and results, and assigns exercise UUIDs. Existing sessions on the same date are not merged: they may represent distinct training occasions. Dates, timers, cycle links, effort, duration, notes, and completion status remain on the original session.

The copy has no destructive reverse transformation. Rolling back after adding multiple workouts is not a supported way to preserve new nested history; restore a database backup instead.
