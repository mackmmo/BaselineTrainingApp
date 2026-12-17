// Drafts are independent of the provider's saved workouts and the exercise library.
export function createWorkoutDraft(workout, copyShared = false) {
  if (!workout) return { name: '', category: 'Strength', minutes: 45, exercises: [] };
  const draft = structuredClone(workout);
  if (copyShared) {
    delete draft.id;
    draft.is_shared = false;
    draft.copiedFrom = workout.creator;
  }
  return draft;
}

export function exerciseForDraft(exercise) {
  const { name, target, activity, config, prescription } = exercise;
  return {
    name,
    target,
    activity: activity || 'unclassified',
    ...(config ? { config: structuredClone(config) } : {}),
    ...(prescription ? { prescription: structuredClone(prescription) } : {}),
  };
}

export function workoutPayload(draft) {
  return {
    name: draft.name.trim(),
    category: draft.category,
    minutes: Number(draft.minutes),
    exercises: draft.exercises,
    is_shared: Boolean(draft.is_shared),
  };
}

export function appendExercises(draft, exercises) {
  return {
    ...draft,
    exercises: [
      ...draft.exercises.filter((exercise) => exercise.name.trim() || exercise.target.trim()),
      ...exercises.map((exercise) => ({ ...exercise })),
    ],
  };
}
