export const activityTypes = {
  bouldering: 'Bouldering',
  hangboarding: 'Hangboarding',
  strength: 'Strength',
  recovery: 'Recovery',
  physical_therapy: 'Physical Therapy',
  route_climbing: 'Route climbing',
  campus_board: 'Campus board',
  warm_up: 'Warm-up',
  unclassified: 'Unclassified',
};
export const activityLabel = (value) => activityTypes[value] || activityTypes.unclassified;
export function presetActivity(p) {
  if (p.group === 'Warm-up') return 'warm_up';
  if (['Shoulder', 'Elbow', 'Knee'].includes(p.group)) return 'physical_therapy';
  if (p.group?.startsWith('Hangboard')) return 'hangboarding';
  if (p.group === 'Campus board') return 'campus_board';
  if (p.id === 'lead-volume') return 'route_climbing';
  if (p.group === 'Climbing') return 'bouldering';
  if (p.group === 'General strength') return 'strength';
  return 'unclassified';
}

export const activityShortLabels = {
  bouldering: 'Bldr',
  hangboarding: 'HB',
  strength: 'Str',
  recovery: 'Rec',
  physical_therapy: 'PT',
  route_climbing: 'Rope',
  campus_board: 'Campus',
  warm_up: 'Warm-up',
  unclassified: 'Other',
};
