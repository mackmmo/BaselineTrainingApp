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


## Workout bucket editor

The Workouts screen now presents exercise chips beside named workout buckets. Create any number of buckets and drag library chips onto the destination bucket to append exercises. Clicking a chip only opens Workout Details; it does not add an exercise. Duplicate identical library chips within a category are collapsed; different prescriptions remain available. Targets, focus, duration, exercise order, and custom exercises remain editable. Each bucket saves one Workout through the existing API. Saved workouts reopen as buckets and can be scheduled directly with the calendar selector prefilled. Drafts survive navigation within the signed-in app but are not saved across reloads; the Saved/Unsaved indicator shows their state. Closing an unsaved bucket asks before discarding it.

## Assessment metrics

Overview has Training and Assessment metrics tabs. Assessment records are private to each account and optionally belong to the selected cycle. Fields: date, protocol (weighted/assisted hang, block lift, force sensor), hand, grip, edge in mm, duration in seconds, load, unit, optional bodyweight and notes. For hangs, load means added weight (positive) or assistance (negative). Block lifts store lifted load. Force sensors store the displayed kgf/lbf reading, without inferring peak/average force; record device and measurement details in notes. Values are not automatically converted between units or compared across protocols.

Records can be created, edited, deleted, and filtered by protocol/cycle. No maximal-test protocol is prescribed. Database migration 0002_assessment is required and runs through the existing Render pre-deploy migration command. Validation covers authentication, ownership, foreign cycle rejection, decimal bounds, assisted-hang validation, partial updates and CRUD. Backend suite: 13 tests pass on SQLite; frontend production build passes.

Browser verification: composed and saved two separate workout buckets, reopened them after reload, verified Schedule preselects the correct workout, and saved/reloaded a finger-strength assessment. Mobile (390px viewport) and desktop (1280px viewport) checks showed no horizontal overflow. Preview data exists only in the local SQLite development database.


Compact interaction update: library chips no longer show an inline Target disclosure. Bucket chips no longer show an inline Edit target disclosure. Both open a native modal dialog; bucket details allow editing and reordering. Library details have no Add button. Pointer dragging (mouse, pen, touch) is the only library-to-bucket insertion action, with a highlighted destination and edge auto-scroll. Custom exercise creation remains available. Browser checks verified mouse drag insertion, click-only details, Escape dismissal, editing persistence in the draft, and the popup at a 390px mobile viewport. Physical touch dragging has not been device-tested.

Compact frames: library chips now use 32px minimum height on desktop (36px on phones), with no repeated category subtitle. Desktop library and bucket frames share a bounded height; long exercise lists scroll inside their panels. Additional buckets scroll horizontally rather than forming more rows. New/selected buckets scroll into view. Phone layout uses a 190px library and 310px bucket rail. Save controls remain at the bottom of each bucket. Drag auto-scroll supports the internal lists and horizontal bucket rail. Verified desktop mouse drop and 390px mobile layout without page-level horizontal overflow; build passes.

Session deletion: Delete session is available for planned, in-progress, and completed sessions in calendar details, for completed sessions in Overview history, and in the session log. Confirmation identifies the workout/date and warns that logged results are removed. Successful deletion refreshes calendar/history totals and returns an open deleted session to the calendar. The saved workout template is retained. Regression tests cover all three states, template preservation, and owner-only deletion.

Scheduled assessments: select a calendar day and use Schedule assessment. Scheduled records store the protocol, hand, grip, edge, duration, unit and optional cycle with no required measured load. Calendar cells include assessment events; the day panel supports Record results, Edit schedule and Delete assessment. Recording results updates the same assessment, rather than creating a duplicate. Completed assessments require a load (zero is valid); existing records remain completed through migration 0003. Assessments remain separate from workout duration/effort totals. Backend suite: 17 tests pass, including scheduling, rescheduling, completion validation and compatibility. Frontend production build passes; migration applied locally.

Training blocks: existing cycles now have a validated six-digit hex color (default muted green). The calendar Cycle planner supports creation and editing of names, inclusive start/end dates, and colors. Date cells show up to two colored block bands, with an overflow count; selected-day details list every matching block. Block names label starts, Mondays and month starts, with full names in accessible day labels. The cycle filter applies to the range overlay as well as scheduled items. Blocks display on days without workouts. Migration 0004 assigns existing cycles the default color. Validation: 18 backend tests, inclusive/overlapping/year-boundary range checks, and production frontend build pass.


Calendar workspace: Day details and Cycle planner share a tabbed side panel on desktop and a panel beneath the calendar on phones. The calendar fits the viewport and panel content scrolls independently. Select Cycle planner, click the first and last date directly on the calendar, then enter a name/color and save. Reverse selections are normalized; month navigation retains the first date. Editing a cycle loads its range and opens its starting month. Overview links to this planner instead of duplicating a date-picker form.
