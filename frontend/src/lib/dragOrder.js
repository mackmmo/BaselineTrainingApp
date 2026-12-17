export function dropIndex(midpoints, y, from) {
  let insertion = midpoints.findIndex((mid) => y < mid);
  if (insertion < 0) insertion = midpoints.length;
  return Math.max(0, Math.min(midpoints.length - 1, insertion > from ? insertion - 1 : insertion));
}
