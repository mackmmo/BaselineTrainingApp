# Preset library

The library contains 42 editable library entries: 4 climbing, 6 general strength, 5 hangboard strength, 4 hangboard endurance, 4 elbow, 8 shoulder, 4 knee, and 7 campus board entries. Search covers names, categories, equipment, and exercises. Add exercise appends one exercise to the current workout draft; Add all appends the complete displayed group, including its warm-up. Existing exercises, workout name, focus, duration, and editing state are preserved. Review workout opens the editor; only Save workout persists the composed workout. Only saved workouts appear in the calendar scheduling selector. New workout clears the editor for a custom session. Saving and scheduling use the existing API; there is no database migration or automatic insertion into user libraries.

Archive-derived entries cite private review IDs or generic workbook rows in their exercise details. These identify the reviewed source without publishing client names, personal loads, or test results. Changes to rung selection, loading, rest or volume are identified as adaptations. Session durations are estimates, including warm-up where listed. Repeaters retain distinct 7:13 and 7:3 protocols rather than merging conflicting archive variants.

The elbow and selected shoulder/knee options supplement the archive with selected exercises from AAOS conditioning resources. These are general conditioning templates, not individualized rehabilitation plans. Source links and a short clinician/pain note appear in the expanded details. They do not reproduce full treatment schedules or progression rules:

- https://www.orthoinfo.org/globalassets/pdfs/exercise-program-for-epicondylitis.pdf
- https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/
- https://www.orthoinfo.org/bodypart/kneelower-leg/knee-conditioning-program/

Source/equipment notes are library metadata; saved workouts retain the exercise names and targets shown in the editor. User-specific loads, edge sizes, assistance, completed rounds, rung sequences, and side differences can be entered in the existing result fields. There are no new automatic timers, load calculators, or medical progression rules.

Composition validation: Node tests cover combining groups, preserving metadata and partial custom exercises, discarding empty placeholders, and keeping library definitions immutable.

Validation: the initial 36 presets satisfied the actual Django WorkoutSerializer. All 42 entries pass unique-ID and exercise field-length checks; Vite production build passes. No production data changed during this update.

Lock-off additions: feet-supported submaximal holds follow the archive warm-up; 90° and 140° holds adapt the archive shoulder circuit with explicit assistance, shorter hold options, and rest. The standalone isometric push-up adapts the same circuit and generic exercise workbook. Standard and incline push-up set/rep targets are app-authored editable defaults. These are conditioning options, not diagnosis-specific PT prescriptions. Individual exercises can be added independently; warm-up is not automatically inserted.
