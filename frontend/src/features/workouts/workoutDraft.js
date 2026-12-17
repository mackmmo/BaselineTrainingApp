export function appendExercises(draft, exercises) {
  return {
    ...draft,
    exercises: [
      ...draft.exercises.filter((x) => x.name.trim() || x.target.trim()),
      ...exercises.map((x) => ({ ...x })),
    ],
  };
}
