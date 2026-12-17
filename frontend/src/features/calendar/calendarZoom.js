export const clampZoom = (value) => Math.min(3, Math.max(1, value));
export function calendarTypeSize(width, zoom) {
  return Math.min(18, Math.max(12, ((width * clampZoom(zoom)) / 7) * 0.18));
}
export function zoomScroll(scroll, anchor, previous, next) {
  return Math.max(0, ((scroll + anchor) * next) / previous - anchor);
}
