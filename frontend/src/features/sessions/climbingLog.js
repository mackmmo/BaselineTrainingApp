export const routeGrades = [
  '5.6',
  '5.7',
  '5.8',
  '5.9',
  ...[10, 11, 12, 13, 14].flatMap((level) =>
    ['a', 'b', 'c', 'd'].map((letter) => `5.${level}${letter}`),
  ),
];
export const climbOutcomes = {
  attempted: 'Attempt',
  flash: 'Flash',
  onsight: 'Onsight',
  redpoint: 'Redpoint',
};
export const outcomeLabel = (value) => climbOutcomes[value] || (value === 'sent' ? 'Sent' : value);

export const problemGrades = ['VB', ...Array.from({ length: 18 }, (_, level) => 'V' + level)];
export const routeTags = [
  'Warmup',
  'Body Tension',
  'Technical',
  'Powerful',
  'One-move-wonder',
  'Pockets',
  'Crimps',
  'Slopers',
  'Slab',
  'Pinches',
  'Sustained',
  'Pumpy',
  'Short',
  'Long',
  'Scary',
  'Soft',
  'Sandbagged',
  'Classic',
  'Balance',
  'High-steps',
  'Dyno',
  'Deadpoint',
  'Hot-temps',
  'Cold-temps',
  'Weakness',
  'Strength',
  'Sharp',
  'Heinous',
  'Steep',
  'Fun',
  'Injury',
  'Hard-fight',
  'Tired',
  'Beta-intensive',
];
