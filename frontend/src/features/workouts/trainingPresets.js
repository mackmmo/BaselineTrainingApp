// Archive-derived variants and explicitly attributed conditioning options.
// Durations are planning estimates. No client names, test values or personal loads.
const shoulder =
  'https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/';
const knee = 'https://www.orthoinfo.org/bodypart/kneelower-leg/knee-conditioning-program/';
const elbow = 'https://www.orthoinfo.org/globalassets/pdfs/exercise-program-for-epicondylitis.pdf';
const archive = 'Baseline archive · D96f1394af1 · exercise tables';
const jointNote =
  'General conditioning. For an injury or post-op rehab, use your clinician’s prescription. Stop if painful.';
const fingerNote =
  'Warm up before loading. Set load or assistance for your current capacity; stop when grip or shoulder position breaks down.';
const campusNote =
  'Advanced, uninjured climbers only for feet-off work. Warm up first; stop when contact or movement quality drops. Rung numbers depend on your board.';
const ex = (name, target) => ({ name, target });
const warm = ex(
  'Finger warm-up',
  '15–30 min progressive warm-up · easy climbing and progressively loaded hangs · no maximal test',
);
const campusWarm = ex(
  'Campus warm-up',
  '15–20 min easy climbing and progressive pulls on large holds · finish fresh',
);
function preset(
  id,
  name,
  group,
  category,
  minutes,
  equipment,
  source,
  exercises,
  note = '',
  sourceUrl = '',
) {
  return {
    id,
    name,
    group,
    category,
    minutes,
    equipment,
    source,
    exercises,
    note,
    sourceUrl,
    estimated: true,
  };
}
const joint = (id, name, group, minutes, equipment, url, exercises) =>
  preset(
    id,
    name,
    group,
    'Recovery',
    minutes,
    equipment,
    'AAOS conditioning · selected exercises; editable session',
    exercises,
    jointNote,
    url,
  );
const combinedPresets = [
  preset(
    'lockoff-supported',
    'Lock-off · feet supported',
    'Shoulder',
    'Recovery',
    5,
    'Pull-up bar or large jugs; stable foot support',
    archive + ' · sub-max lock-off warm-up; effort adapted',
    [
      ex(
        'Feet-supported lock-off',
        '3 × 30s · 30s rest · elbow angle 90–120° (180° = straight) · keep feet supported, pull gently; stop if painful',
      ),
    ],
    jointNote,
  ),
  preset(
    'lockoff-90',
    'Isometric lock-off · 90°',
    'Shoulder',
    'Recovery',
    5,
    'Pull-up bar or large jugs; foot support or pulley',
    'Baseline archive · Ddbf7d8a1e0 · 30s hold; sets, rest and assistance adapted',
    [
      ex(
        'Isometric lock-off · 90°',
        '3 × 10–30s · 60–90s rest · elbow bent to a right angle · use foot/pulley assistance; log hold time and assistance; stop if painful',
      ),
    ],
    jointNote + ' Warm up first. Use assistance to keep the holds submaximal.',
  ),
  preset(
    'lockoff-140',
    'Isometric lock-off · 140°',
    'Shoulder',
    'Recovery',
    5,
    'Pull-up bar or large jugs; foot support or pulley',
    'Baseline archive · Ddbf7d8a1e0 · 30s hold; sets, rest and assistance adapted',
    [
      ex(
        'Isometric lock-off · 140°',
        '3 × 10–30s · 60–90s rest · elbow angle 140° (180° = straight) · use foot/pulley assistance; log hold time and assistance; stop if painful',
      ),
    ],
    jointNote + ' Warm up first. Use assistance to keep the holds submaximal.',
  ),
  preset(
    'pushup-standard',
    'Push-ups',
    'General strength',
    'Strength',
    5,
    'Floor or mat',
    'App-authored editable strength template',
    [
      ex(
        'Push-up',
        '3 × 8–12 · 60–90s rest · controlled full reps in a comfortable range; stop before form breaks · log completed reps',
      ),
    ],
    jointNote,
  ),
  preset(
    'pushup-incline',
    'Push-ups · incline',
    'General strength',
    'Strength',
    5,
    'Stable bench or counter',
    'App-authored editable regression of standard push-ups',
    [
      ex(
        'Incline push-up',
        '3 × 8–12 · 60–90s rest · hands on stable elevated support · choose height for controlled, pain-free reps; log height and reps',
      ),
    ],
    jointNote,
  ),
  preset(
    'pushup-isometric',
    'Isometric push-up · 90°',
    'Shoulder',
    'Recovery',
    5,
    'Floor or stable elevated support',
    'Baseline archive · Ddbf7d8a1e0 and Send Ready Exercises A3:D3 · hold duration and assistance adapted',
    [
      ex(
        'Isometric push-up · 90°',
        '3 × 10–30s · 60s rest · hold with elbows near a right angle, trunk steady · use an incline as needed; log hold time and support height; stop if painful',
      ),
    ],
    jointNote + ' Warm up first; choose a comfortable hold depth.',
  ),
  preset(
    'hang-20',
    '20 mm hangs · 10 seconds',
    'Hangboard strength',
    'Strength',
    30,
    '20 mm edge, weights or pulley',
    archive,
    [
      warm,
      ex(
        '20 mm half-crimp hangs',
        '5 × 10s · 60s rest · source target: 80% of 10s maximum load · adjust added weight / assistance',
      ),
    ],
    fingerNote,
  ),
  preset(
    'hang-10',
    '10 mm hangs · 10 seconds',
    'Hangboard strength',
    'Strength',
    15,
    '10 mm edge, weights or pulley',
    archive,
    [
      warm,
      ex(
        '10 mm half-crimp hangs',
        '4 × 10s · 60s rest · source target: 80% of 10s maximum load · record added weight / assistance',
      ),
    ],
    fingerNote,
  ),
  preset(
    'block-strength',
    '20 mm block lifts',
    'Hangboard strength',
    'Strength',
    15,
    'Tension block, weights',
    'Baseline archive · Dec54510fae · adapted; individual load removed',
    [
      warm,
      ex(
        'Half-crimp block lift',
        '4 × 12s each side · 3 min rest · 20 mm edge · choose your load; log left/right separately',
      ),
    ],
    fingerNote,
  ),
  preset(
    'pinch-strength',
    'Pinch block lifts',
    'Hangboard strength',
    'Strength',
    15,
    'Pinch block, weights',
    archive,
    [
      warm,
      ex(
        'Pinch block lift',
        '4 × 10s each side · 60s rest · source target: 80% of 10s maximum · log block width and load',
      ),
    ],
    fingerNote,
  ),
  preset(
    'hang-long-rest',
    '20 mm hangs · long rest',
    'Hangboard strength',
    'Strength',
    20,
    '20 mm edge, weights or pulley',
    'Baseline archive · D01bd1d6dd4 · MAW variant; conservative completion target',
    [
      warm,
      ex(
        '20 mm half-crimp hangs',
        '3 × 10s · 5 min rest · choose load / assistance to complete with consistent form; log each set',
      ),
    ],
    fingerNote,
  ),
  preset(
    'repeat-7-13',
    'Repeaters · 7:13',
    'Hangboard endurance',
    'Endurance',
    15,
    'Hangboard, interval timer, weights or pulley',
    archive + ' · explicit 7:13 variant',
    [
      warm,
      ex(
        '7:13 repeaters',
        '3 sets × 5 rounds · 7s hang / 13s rest · 3 min between sets · choose edge and load; record both',
      ),
    ],
    fingerNote,
  ),
  preset(
    'repeat-7-3',
    'Repeaters · 7:3',
    'Hangboard endurance',
    'Endurance',
    15,
    'Hangboard, interval timer, weights or pulley',
    archive + ' · explicit 7:3 variant',
    [
      warm,
      ex(
        '7:3 repeaters',
        '3 sets × 8 rounds · 7s hang / 3s rest · 3 min between sets · choose edge and load; log completed rounds',
      ),
    ],
    fingerNote,
  ),
  preset(
    'repeat-block',
    'Block repeaters · 7:13',
    'Hangboard endurance',
    'Endurance',
    15,
    'Tension block, weights, interval timer',
    archive + ' · deadlift-style schedule; left/right adaptation',
    [
      warm,
      ex(
        'Block repeaters',
        '3 sets × 5 rounds each side · 7s lift / 13s rest · 3 min between sets · use 20 mm edge; log left/right loads',
      ),
    ],
    fingerNote,
  ),
  preset(
    'repeat-capacity',
    'Repeaters · 12 rounds',
    'Hangboard endurance',
    'Endurance',
    25,
    '20 mm edge, pulley, interval timer',
    'Baseline archive · Dc83409c2ba · 7:3 table; individual assistance removed',
    [
      warm,
      ex(
        '20 mm repeaters',
        '4 sets × 12 rounds · 7s hang / 3s rest · 3 min between sets · add assistance as needed; log any mid-set load changes',
      ),
    ],
    fingerNote,
  ),
  joint('elbow-extension', 'Wrist extension', 'Elbow', 2, 'Light dumbbell, table', elbow, [
    ex(
      'Supported wrist extension',
      'Up to 30 controlled reps · palm down, forearm supported · 1-count hold / 3-count lowering · start unloaded; use pain-free range',
    ),
  ]),
  joint('elbow-flexion', 'Wrist flexion', 'Elbow', 2, 'Light dumbbell, table', elbow, [
    ex(
      'Supported wrist flexion',
      'Up to 30 controlled reps · palm up, forearm supported · 1-count hold / 3-count lowering · start unloaded; use pain-free range',
    ),
  ]),
  joint('elbow-rotation', 'Forearm rotation', 'Elbow', 3, 'Light dumbbell, table', elbow, [
    ex(
      'Pronation / supination',
      'Up to 30 slow rotations · supported forearm, elbow bent · palm up → neutral → palm down → neutral · start unloaded; pain-free range',
    ),
  ]),
  joint('elbow-mobility', 'Forearm mobility', 'Elbow', 3, 'None', elbow, [
    ex('Wrist extension stretch', '5 × 15s each side · gentle pressure; no pain'),
    ex('Wrist flexion stretch', '5 × 15s each side · gentle pressure; no pain'),
  ]),
  joint(
    'shoulder-rotation',
    'Shoulder rotation · band',
    'Shoulder',
    5,
    'Resistance band, secure anchor',
    shoulder,
    [
      ex(
        'External rotation',
        '3 × 8 each side · elbow by side · light band, slow return, pain-free range',
      ),
      ex(
        'Internal rotation',
        '3 × 8 each side · elbow by side · light band, slow return, pain-free range',
      ),
    ],
  ),
  joint(
    'shoulder-row',
    'Shoulder rows · band',
    'Shoulder',
    5,
    'Resistance band, secure anchor',
    shoulder,
    [
      ex(
        'Standing row',
        '3 × 8 · elbows close to torso · controlled pull and return · pain-free range',
      ),
    ],
  ),
  preset(
    'shoulder-scap',
    'Scapular pull-ups',
    'Shoulder',
    'Recovery',
    3,
    'Bar or jugs; assistance if needed',
    'Baseline archive · Ddbf7d8a1e0 · load removed, rest adapted',
    [
      ex('Warm-up', '5–10 min easy movement; use your usual shoulder warm-up'),
      ex('Scapular pull-up', '3 × 8 · 60–90s rest · use assistance for control; stop if painful'),
    ],
    jointNote,
  ),
  preset(
    'shoulder-iyt',
    'IYT · shoulder control',
    'Shoulder',
    'Recovery',
    5,
    'Light weights or suitable suspension setup',
    'Send Ready Exercises.xlsx · Exercises A7:D7 · equipment adaptation',
    [
      ex('Warm-up', '5–10 min easy movement; use your usual shoulder warm-up'),
      ex(
        'IYT',
        '2 × 20 of your familiar IYT sequence · 60s rest · light resistance, controlled movement; stop if painful',
      ),
    ],
    jointNote,
  ),
  joint('knee-squat', 'Knee · half squats', 'Knee', 5, 'Chair or wall for balance', knee, [
    ex('Warm-up', '5–10 min walking or easy cycling'),
    ex(
      'Half squat',
      '3 × 10 · bodyweight initially · 5s hold in a comfortable range; stop if painful',
    ),
  ]),
  joint('knee-extension', 'Knee · extension control', 'Knee', 5, 'Chair, mat', knee, [
    ex('Warm-up', '5–10 min walking or easy cycling'),
    ex('Seated knee extension', '3 × 10 · 5s hold · slow return; pain-free range'),
    ex('Straight-leg raise', '3 × 10 · 5s hold · keep knee straight; pain-free range'),
  ]),
  joint('knee-posterior', 'Knee · hamstrings and calves', 'Knee', 5, 'Chair for balance', knee, [
    ex('Warm-up', '5–10 min walking or easy cycling'),
    ex('Standing hamstring curl', '3 × 10 · 5s hold · bodyweight initially; pain-free range'),
    ex('Supported calf raise', '2 × 10 each side · controlled lift and lower; pain-free range'),
  ]),
  preset(
    'knee-split',
    'Split squat and bridge',
    'Knee',
    'Strength',
    5,
    'Bench, mat; optional band',
    'Baseline archive · Dec54510fae · adapted general-strength circuit; personal loads and pain cues removed',
    [
      ex('Warm-up', '5–10 min walking or cycling, then easy rehearsal sets'),
      ex(
        'Split squat',
        '2 × 8 each side · bodyweight · 2 min rest · controlled, comfortable depth; stop if painful',
      ),
      ex(
        'Glute bridge',
        '2 × 12 · bodyweight · 60s rest · controlled rise and lower; stop if painful',
      ),
    ],
    jointNote,
  ),
  preset(
    'campus-power',
    'Campus · power pulls',
    'Campus board',
    'Strength',
    5,
    'Campus board, medium/large rungs',
    archive + ' · campus table; rung selection adapted',
    [
      campusWarm,
      ex(
        'Power pulls',
        '3 × 5 · pull from a matched rung toward lock-off · 5s between reps, 1 min between sets · log rung and assistance',
      ),
    ],
    campusNote,
  ),
  preset(
    'campus-latch',
    'Campus · jump and latch',
    'Campus board',
    'Strength',
    5,
    'Campus board, medium/large rungs',
    archive + ' · campus table; target rung adapted',
    [
      campusWarm,
      ex(
        'Jump and latch',
        '3 × 5 · choose a reachable target rung · 5s between reps, 1 min between sets · record target and successful catches',
      ),
    ],
    campusNote,
  ),
  preset(
    'campus-feet',
    'Campus · feet-on descent',
    'Campus board',
    'Technique',
    5,
    'Campus board with footholds',
    archive + ' · campus table; rung selection adapted',
    [
      campusWarm,
      ex(
        'Feet-on down-campus',
        '3 × 5 controlled descents · feet supported · 1 min between sets · choose manageable rung spacing; log sequence',
      ),
    ],
    'Keep feet supported throughout; use controlled contacts. Warm up first and stop if painful.',
  ),
  preset(
    'campus-down',
    'Campus · down-campus',
    'Campus board',
    'Strength',
    5,
    'Campus board, medium/large rungs',
    archive + ' · campus table; rung selection adapted',
    [
      campusWarm,
      ex(
        'Down-campus',
        '3 × 5 · controlled descent between selected rungs · 2 min between sets · feet-off advanced variant; record sequence',
      ),
    ],
    campusNote,
  ),
  preset(
    'campus-rapid',
    'Campus · rapid ladders',
    'Campus board',
    'Strength',
    5,
    'Campus board, large rungs',
    'Baseline archive · D0329bc3a34 · campus protocol',
    [
      campusWarm,
      ex(
        'Rapid ladder',
        '3 ascents · adjacent rungs, no downward sequence · 2 min rest · alternate leading hand; record sequence',
      ),
    ],
    campusNote,
  ),
  preset(
    'campus-max',
    'Campus · max ladders',
    'Campus board',
    'Strength',
    5,
    'Campus board, large rungs',
    'Baseline archive · D0329bc3a34 · campus protocol; progression adapted',
    [
      campusWarm,
      ex(
        'Max ladder',
        '3 attempts each lead hand · 2 min rest · choose a repeatable long-reach sequence; log rungs and side',
      ),
    ],
    campusNote,
  ),
  preset(
    'campus-reverse',
    'Campus · reverse ladders on jugs',
    'Campus board',
    'Strength',
    5,
    'Campus board with jug rungs',
    archive + ' · campus table; sequence adapted',
    [
      campusWarm,
      ex(
        'Slow reverse ladder',
        '2 controlled descending sequences on jugs · 2 min rest · record starting/ending rung and leading hand',
      ),
    ],
    campusNote,
  ),
];

// Warm-ups are explicit library choices, never prepended to exercise presets.
const isWarmup = (x) => /warm[ -]?up/i.test(x.name);
const warmups = [
  ...new Map(
    combinedPresets
      .flatMap((p) =>
        p.exercises
          .filter(isWarmup)
          .map((x) => ({ ...x, name: x.name === 'Warm-up' ? `${p.group} warm-up` : x.name })),
      )
      .map((x) => [x.target, x]),
  ).values(),
];
export const trainingPresets = [
  ...combinedPresets.map((p) => ({ ...p, exercises: p.exercises.filter((x) => !isWarmup(x)) })),
  ...warmups.map((x, i) => ({
    id: `warmup-${i}`,
    name: x.name === 'Warm-up' ? `Warm-up · ${i + 1}` : x.name,
    group: 'Warm-up',
    category: 'Recovery',
    minutes: x.name === 'Finger warm-up' ? 30 : x.name === 'Campus warm-up' ? 20 : 10,
    source: 'Baseline exercise library · optional warm-up',
    exercises: [x],
  })),
];
