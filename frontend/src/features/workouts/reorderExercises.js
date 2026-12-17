export function reorderExercises(exercises, from, insertion) {
  if (
    !Number.isInteger(from) ||
    from < 0 ||
    from >= exercises.length ||
    !Number.isInteger(insertion) ||
    insertion < 0 ||
    insertion > exercises.length
  )
    return exercises;
  const to = insertion > from ? insertion - 1 : insertion;
  if (to === from) return exercises;
  const next = [...exercises];
  const [exercise] = next.splice(from, 1);
  next.splice(to, 0, exercise);
  return next;
}
