// index.js – editor globals + small glue (zoom buttons)
var shift = false;
var ctrl = false;

function zoomIn() {
  if (window.markViewAdjusted) markViewAdjusted();
  if (window.setZoom) setZoom(viewer.getZoom() * 1.25);
}
function zoomOut() {
  if (window.markViewAdjusted) markViewAdjusted();
  if (window.setZoom) setZoom(viewer.getZoom() / 1.25);
}
