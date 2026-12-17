import { presetActivity } from './activityTypes.js';
// Generic exercise definitions only. No athlete rows or individualized loads.
const workbook = 'Send Ready Exercises.xlsx · Exercises';
import { trainingPresets } from './trainingPresets.js';
const basePresets = [
  {
    id: 'perfect-repeat',
    name: 'Perfect repeats',
    category: 'Technique',
    minutes: 45,
    source: workbook + ' · A30:D30',
    description: 'Repeat three boulders with deliberate movement and consistent execution.',
    exercises: [
      {
        name: 'Perfect repeats',
        target: '45 minutes · 3 boulders · 3 minutes rest between efforts',
      },
    ],
  },
  {
    id: 'interval',
    name: 'Bouldering intervals',
    category: 'Endurance',
    minutes: 45,
    source: workbook + ' · A31:D31',
    description: 'A bouldering interval session from the Send Ready exercise library.',
    exercises: [
      { name: 'Bouldering intervals', target: '45 minutes · 4 boulders · 1 minute rests' },
    ],
  },
  {
    id: 'limit',
    name: 'Limit bouldering',
    category: 'Strength',
    minutes: 45,
    source: 'Baseline Winter Training Program 2023.pdf · page 5',
    description: 'Work on one boulder, with enough rest for each effort.',
    exercises: [
      { name: 'Limit bouldering', target: '45 minutes · 1 boulder · rest as long as needed' },
    ],
  },
  {
    id: 'lead-volume',
    name: 'Lead volume',
    category: 'Endurance',
    minutes: 90,
    source: 'Baseline Winter Training Program 2023.pdf · page 5',
    description: 'A dedicated volume session on routes.',
    exercises: [
      {
        name: 'Lead volume',
        target:
          '90 minutes · as many routes as appropriate in the allotted time · rest between routes',
      },
    ],
  },
  {
    id: 'kb-light',
    name: 'KB1 · Light',
    category: 'Strength',
    minutes: 15,
    estimated: true,
    source: workbook + ' · A10:E10',
    description:
      'The light kettlebell sequence. Choose loads with your coach; adjust the estimated session time.',
    exercises: [
      { name: 'Kettlebell swings', target: '3 × 20 · 1 minute rest between exercises' },
      { name: 'Turkish get-up', target: '3 sets × 3 each side · 1 minute rest between exercises' },
      { name: 'Military press', target: '3 sets × 12 each side · 1 minute rest between exercises' },
    ],
  },
  {
    id: 'kb-medium',
    name: 'KB1 · Moderate',
    category: 'Strength',
    minutes: 15,
    estimated: true,
    source: workbook + ' · A11:E11',
    description:
      'The moderate kettlebell sequence. Choose loads with your coach; adjust the estimated session time.',
    exercises: [
      { name: 'Kettlebell swings', target: '3 × 10 · 2 minutes rest between exercises' },
      { name: 'Turkish get-up', target: '3 sets × 2 each side · 2 minutes rest between exercises' },
      {
        name: 'Military press',
        target: '3 sets × 10 each side · 2 minutes rest between exercises',
      },
    ],
  },
  {
    id: 'antagonist',
    name: 'Upper-body antagonist',
    category: 'Strength',
    minutes: 15,
    estimated: true,
    source: workbook + ' · A3:D7',
    description:
      'Five movements from the generic exercise sheet. Percentages are the source’s perceived intensity, not calculated loading.',
    exercises: [
      {
        name: 'Isometric push-up',
        target: '3 × 30 seconds · 70% perceived intensity · 1 minute rest',
      },
      {
        name: 'Single-arm dumbbell bench',
        target: '4 × 10 · 70% perceived intensity · 1 minute rest',
      },
      {
        name: 'Single-arm bent-over row',
        target: '4 × 10 · 70% perceived intensity · 1 minute rest',
      },
      { name: 'Scapular pull-up', target: '3 × 10 · 60% perceived intensity · 1 minute rest' },
      { name: 'IYTs', target: '2 × 20 · 60% perceived intensity · 1 minute rest' },
    ],
  },
  {
    id: 'power-pull',
    name: 'Power pull-ups',
    category: 'Strength',
    minutes: 5,
    estimated: true,
    source: workbook + ' · G6:J6',
    description:
      'A pulling block to adapt to your session. Percentages refer to the source’s perceived intensity.',
    exercises: [
      { name: 'Power pull-ups', target: '5 × 5 · 60% perceived intensity · 1 minute rest' },
    ],
  },
];

export const presets = [
  ...basePresets.map((p, i) => ({ ...p, group: i < 4 ? 'Climbing' : 'General strength' })),
  ...trainingPresets,
].map((p) => ({
  ...p,
  exercises: p.exercises.map((e) => ({ ...e, activity: e.activity || presetActivity(p) })),
}));
