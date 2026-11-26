# Baseline training reference

Reviewed November 26, 2026. This is a source-grounded working reference for the climbing app. It records patterns from the supplied archive and distinguishes them from proposed software behavior. It is not a new training prescription or an independent validation of the archive's physiological claims.

## Product direction

The app is a practical training log and planning tool for experienced climbers. Keep Calendar, Workouts, Overview, session details and workout execution direct. Use the Baseline mark, restrained color, compact tables, readable metrics and short action labels. No slogans, promotional landing page, motivational filler or explanations of obvious buttons. Detailed exercise instructions belong in an expandable reference.

The archive supports this direction. Many plans already operate as a calendar, an exercise table, a weekly allocation of sessions, and a log of what actually happened. The software should make those existing tools easier to use.

## What the plans have in common

**Climbing goals determine the training.** Plans connect physical work to particular route demands: small edges, crux intensity, steep-wall tension, sustained sequences, recovery between moves, and projecting tactics. Several plans prescribe simulation boulders, then add preceding climbing to reproduce arriving at a crux fatigued. Training grades are often relative to the athlete's flash, onsight or project level, rather than a universal grade.

**Climbing practice is a distinct part of the program.** Limit bouldering, perfect repeats, intervals, volume, ARC, onsighting, second-go redpoints and outdoor projecting have different purposes. Footwork drills and beta rehearsal matter alongside strength. A strength-only exercise tracker would miss much of the coaching method.

**The structure changes with the season and athlete.** The archive includes base/stability phases, strength and power phases, capacity/endurance blocks, in-season maintenance, deloads, assessment weeks, and trip preparation. Some programs are linear or overlapping phases; others alternate emphases. There is no single universal Baseline cycle length or deload week.

**Individual response changes the plan.** Warm-up quality, recovery, declining performance, available equipment, work schedules, injury, outdoor conditions and upcoming trips influence session selection and load. Several plans explicitly allow postponing or skipping a session when recovery is poor. This argues against a punitive streak or a dashboard that rewards accumulated volume without context.

**The prescription and the result are separate records.** Logs ask for the planned sets/reps/seconds, completion or the point of failure, adjusted weight, date and notes. Failure sometimes means losing the prescribed grip or body position, even if the athlete could continue hanging another way. A single session checkbox cannot describe this.

Evidence families: generic Winter and Send Ready packets; multiple 2020–2023 client plan families; home hangboard plans; phase-based and in-season plans. Particularly useful source IDs: `Da15da43243`, `Dd521863841`, `D96f1394af1`, `Dd9d0ea9900`, `Dd2331e06cd`, `D8c98570656`, `D0e8855ecf1`.

## Planning models to preserve

| Model in the archive | Meaning for the app |
|---|---|
| Calendar with exercises on dates | Schedule multiple sessions or blocks on a day; distinguish a rest day from an empty day. |
| Weekly frequency without assigned weekdays | Keep planned sessions unscheduled until the athlete places them. |
| Target number of sessions across a phase | Track completed versus target sessions independently of calendar duration. |
| Fixed phase dates with flexible completion | Do not automatically extend every phase until all sessions are complete. |
| Overlapping/tapering phases | Allow an emphasis to decrease as the next one increases. |
| Half sessions | In some plans, 0.5 means half the sets with the same reps and intensity. Store the actual prescription, not just a 0.5 label. |
| AM/PM sessions | Multiple sessions on one date must remain separately loggable. |
| Conditional weeks | A projecting block contains alternative deload timing depending on progress. Keep this as an explicit revision/choice. |
| Assessments/check-ins | Represent these as scheduled activities, with consistent test conditions and a record of changes. |

The generic Winter packet describes 14 weeks including pre/post assessment and 12 training weeks. Its weekly layout differs from the later 2023 packet, which alternates two-week strength and endurance emphases. The older nine-week finger-strength family describes eight training weeks plus a deload week. Other plans span four, six, eight, ten or twelve weeks, or several linked blocks. These are distinct program variants, not interchangeable templates.

Evidence: `Da15da43243`, `D96f1394af1`, `Dedc051a440`, `Dd9d0ea9900`, `D2922520bff`, `D5aaa8be3b7`, `Df201b0ad84`.

## Exercise vocabulary

Names alone do not identify a protocol. Keep the family, variant, equipment and loading method together.

| Family | Variants found | Important fields |
|---|---|---|
| Maximum finger strength | MAW/MAX/MH, 20/15/10 mm, minimum-edge hangs, pinch | Edge/hold, grip, digits, side, hanging versus block lift, duration, added/removed load, rest |
| Finger recruitment | One/two-arm recruitment pulls, trapped pulls, short pulses | Work/rest timing, repetitions, intent, fixed versus free load, feet supported |
| Finger capacity | Density hangs, 7:3, 7:13, other repeaters | Work seconds, rest seconds, rounds, sets, between-set rest, actual failure point |
| Pulling | Bodyweight/loaded lockoffs, quarter levers, strength/volume/power pullups, rows | Joint angle, tempo, hold duration, side, reps, load, assistance |
| Bouldering | Limit, perfect repeats, intervals, 4x4, volume, pyramids | Problem count, relative difficulty, attempts/laps, rest, session cap, movement quality |
| Routes | Lead volume, onsight, second-go redpoint, projecting, ARC | Route, grade system, attempt style, laps, duration, falls/takes, rest, beta notes |
| Campus | Max moves, slap measurements, ladders, jump/latch, down-campus variants | Rung size/spacing, sequence, side, attempts, distance, rest |
| Supplemental strength | KB1/KB2 light/moderate/heavy, swings, TGU, presses, deadlifts, squats, complexes | Load/unit, sets/reps, side, tempo, sequence, rest |
| Stability/antagonist | IYT, TRX, pushups, wrist work, isometrics | Variation, duration/reps, resistance, circuit order |
| Warm-up/mobility | No-hangs, submax lockoffs, progressive loading, halos, high steps, thoracic rotation | Optional repeatable block, duration, equipment, specific form cues |
| Cardio | Zone sessions, pickups, hill intervals, running/hiking/biking | Activity, time, distance, elevation, intensity method and units |

Keep `sets → rounds/repetitions → timed work/rest` distinct. A repeater set is not the same thing as one hang. A circuit or complex may alternate exercises within a round; the app must not flatten it into completing all sets of one exercise before the next. Some plans intentionally alternate hangs, climbing and supplemental exercises to create longer local recovery.

Not all percentages mean the same thing. The archive uses perceived intensity, percentages of measured force, percentages of a particular repetition/duration maximum, and informal effort cues. A field labeled only “80%” loses that distinction. Similarly, “weight” can mean external load, bodyweight, assistance, total hanging load or measured force.

Useful evidence: `Dadfa020170`, `D96f1394af1`, `Dc83409c2ba`, `D9894efb5e1`, `D4e6ceb2b43`, `D7e3dfb77bf`.

## Progression and recovery

The plans vary resistance through added load, reduced assistance, smaller edges, increased sets/rounds, changed session frequency, or more demanding movements. Other progressions reduce load and emphasize speed. The six-week shoulder-stability example raises circuit rounds in the middle weeks and reduces them toward the end. Several interval programs build the number of sets before reaching the named full protocol.

These are separate variables. A generic “increase difficulty” action should not silently alter several of them. Show the previous prescription and actual result when editing the next session. Preserve deliberate reductions as well as increases.

Warm-ups are both preparation and an informal check of readiness. The app can record recovery before a session and perceived effort afterward, but those are different measurements. The source packets use different scales; retain a scale identifier and direction rather than merging all scores into one chart.

The record should support complete, partial, skipped and rescheduled sessions, with an optional reason. Partial work can still be meaningful. An athlete stopping at the prescribed quality limit should not be represented as having failed the whole training day.

Evidence: `D652c58fd1a`, `Ddbf7d8a1e0`, `D887bc02140`, `D0e8855ecf1`, `Db30291069c`, `D6e85986e1a`.

## Assessments and metrics

There are at least two materially different assessment systems in the archive:

1. Baseline hanging assessments, including an older 3–5-second failure protocol with specific grip, edge and position requirements; later plans also use 10-second hanging tests and repeated time-to-failure capacity tests.
2. Force-sensor workbooks and reports using a C4HP/Camp4 template family. These contain peak-force tests, 10/30-second efforts, repeated contraction tests, rate-of-force-development/impulse measures, side comparisons and estimated training loads.

Do not plot these as one generic “finger strength” metric. Comparison requires matching protocol/version, equipment, edge, grip/digits, side, elbow/body position, loading method and units. Preserve bodyweight measured at the test date. A left/right sum is a derived estimate, not a directly measured two-arm effort.

The sensor template includes 20/15/10 mm finger tests; pulling and pressing at 90/120 degrees; deadlift tests; contact strength; campus slap; jump measures; 10:50 × 5 and 5:3/7:3 repeated efforts. Some reports contain formulas, cached results, blanks, zero placeholders and spreadsheet errors. These are not clean production datasets. No formulas were recalculated or clinically validated during this review.

For the first app version, manually logged assessment results with explicit units and a protocol label would capture much of the value. Raw trace import, calibration, signal processing and derived loading recommendations require a separate implementation and validation effort. Keep force distinct from power even where historical headings use “power” loosely.

Evidence: `D76cc914c8d`, `Dbfbd089931`, `D0329bc3a34`, `Dc6d4230922`, `D8fa079f6b9`, `D89f8eb41cc`.

## Intake, goals and coaching

The questionnaires cover motivation, achievements, long/short-term goals, obstacles, strengths, limitations, exercise history/frequency, training likes/dislikes, experience of overtraining, expectations, priorities, other sports and injuries. Variants add available equipment, running mileage, elevation/distance goals and timelines. These provide useful optional profile fields; they do not need to become a mandatory long signup form.

A/B/C goals recur. One generic goal sheet describes A as aspirational, B as roughly five to eight sessions, and C as roughly two to three sessions. The later packet uses one A, three B and four C goals with SMART prompts. Preserve these as template choices, not rigid constraints for every athlete. Route, grade, crag, season, partner/access logistics, target date and completion date are all useful.

The questionnaires and logs show that adherence, scheduling and choosing an appropriate progression are recurring practical needs. The app should make the next planned session, recent loads and cycle progress obvious. Check-in notes should remain short and useful. The archive's coaching language is often direct and specific, even when its introductory pages are promotional; the user's explicit preference is to remove that promotional framing.

Goal sequencing is individual, too. One coaching email explicitly prioritizes the hard project immediately after a training peak, rather than first accumulating easier routes; other plans encourage C goals during an earlier block. Do not interpret A/B/C as a mandatory C-then-B-then-A workflow. That email also emphasizes route style, aesthetics, motivation and beta maps, reinforcing that grade alone is not the definition of progress. Source: `Df2d099fecb`.

Evidence: `D141a1f3921`, `Dbb70f2957b`, `Db1a942e6a6`, `Da9e0cc9d8b`, `D96f1394af1`, `D5399f26f2b`.

## Conflicts and import traps

| Finding | Treatment |
|---|---|
| Some “7-3” descriptions say seven seconds hanging and five seconds resting. Some “7-13” text instead describes three-second rests. | Preserve the conflicting source and flag it; do not silently choose timing. |
| Minimum-edge table and explanatory prose sometimes specify different edge sizes. | Require a selected variant before turning it into a preset. |
| IYT reps and interval counts differ between exercise sheets and packets. | Store source/version with each preset; do not average the prescriptions. |
| A six-week filename describes eight weeks; the Winter 2023 filename has a Winter 2022 cover; a 2023 packet has contradictory start/end dates. | Dates and duration must come from verified schedule content, not filename alone. |
| Several folders contain renamed copies of another athlete's template, old revisions, blanks and recovered files. | The folder or filename is not proof of authorship, client identity or version precedence. |
| “Volume Moon Board” appears twice where one description is clearly limit work. | Keep an editorial correction separate from source text. |
| “5 sets 10 sets” occurs in a finger-roll description. | Treat as unresolved, not a usable prescription. |
| Force sheets include error values, cached formulas and default dates/zeros. | Import with validation; missing values are not measured zeros. |
| Recovery scales and intensity meanings vary. | Store scale/unit/context with each metric. |
| Some material originates in external templates, linked videos or studies. | Preserve provenance; the archive is not evidence that every statement is authored by Baseline or independently validated. |

Examples: `D9d63d3acdc`, `De9deef3973`, `D0329bc3a34`, `Dadfa020170`, `Da15da43243`, `D96f1394af1`, `Dbd71bcbeb7`, `D9fdedbfb99`.

## Client-specific and rehabilitation material

The archive contains completed questionnaires, names, goals, personal assessment data, injury details, individual loading instructions and unrelated administrative records. These remain private reference material. They are not public examples, default user data or generic prescriptions.

Rehabilitation documents are useful evidence that a record may need side, digit, symptoms, response after a session and coach adjustments. Their pain thresholds, massage instructions, diagnostic interpretations and loading rules should not become automatic defaults. This review records their presence without endorsing them as general medical guidance.

The app's preset library should begin with generalized, clearly specified exercise structures. Athlete-specific weights, goals and schedules should be supplied by the athlete or coach. An editable template is not a recommendation that every climber should use it.

## Implications for the data model

These are design conclusions from the review, not claims that the current app implements them:

- Separate reusable exercise/protocol definitions, workout templates, cycle phases, scheduled sessions and actual set results.
- Save a snapshot of the prescription in a scheduled session. Editing a template must not rewrite completed history.
- Support ordered blocks, circuits and timed intervals without forcing every exercise into a sets × reps model.
- Record planned and actual load, duration/reps, side, equipment/edge, rest and quality/failure notes where relevant.
- Store assessment protocols and units explicitly; derive comparisons only between compatible tests.
- Represent goals, rest/deload periods, unscheduled session targets and plan revisions without requiring additional primary navigation pages.
- Keep source/version references on presets and imported plans. Preserve unresolved source conflicts for review.

The existing React/Django REST/PostgreSQL direction remains suitable for this information model. The document review itself does not create a need to change the API architecture.

## Coverage and retrieval

The review inventoried all 1,604 files in the three supplied local directories. The accompanying private `baseline-review/coverage.json` records every path, extraction status, duplicate extracted-text matches, topics, worksheet names and limitations. Source IDs in this document resolve through that record. Extracted text remains in the working archive for targeted follow-up.

The review combined machine extraction and thematic indexing with close reading of representative and distinct training passages, cross-version comparisons, and visual triage of 128 low-text PDF pages. It is not a claim of line-by-line semantic review of every file. Large sensor worksheets were sampled, formulas were not recalculated, media was inventoried rather than watched, and native InDesign/Pages contents were not fully decoded. External video/study links were not followed. The local inventory was not reconciled against every remote Dropbox item.

This document preserves the learning as project reference material. Before implementing a precise protocol, return to its source and resolve any ambiguity. Historical coaching instructions, source-derived patterns and new app design choices should remain distinguishable.
