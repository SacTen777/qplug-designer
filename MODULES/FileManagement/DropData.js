// DropData.js – drops on the UI Editor canvas (elements from the sidebar + image files)
function dragOverHandler(ev) {
  ev.preventDefault();
}

function dragLeaveHandler(ev) {
  ev.preventDefault();
}

// element dragged from the UI Editor sidebar (createSidebar.js)
function dropElement(ev, pos) {
  var el = '';
  try { el = ev.dataTransfer.getData('application/x-qplug-el'); } catch (e) { }
  if (!el) return false;
  var parts = el.split(':');
  var kind = parts[0], type = parts[1];
  if (!type) return true;
  // centre the new element under the cursor
  var size;
  if (kind === 'control') size = (type === 'Button') ? [70, 24] : [100, 24];
  else size = ((typeof GRAPHIC_DEFAULTS !== 'undefined' && GRAPHIC_DEFAULTS[type]) || { Size: [120, 40] }).Size;
  var p = [Math.max(0, Math.round(pos[0] - size[0] / 2)), Math.max(0, Math.round(pos[1] - size[1] / 2))];
  if (kind === 'control') addControl(type, 1, p);
  else if (kind === 'graphic') addGraphic(type, { Position: p });
  return true;
}

function dropHandler(ev, pos) {
  ev.preventDefault();
  if (dropElement(ev, pos)) return;
  const items = ev.dataTransfer.items;
  if (!items) return;
  const file = items[0].getAsFile();
  if (!file) return;
  const gfx = GFX();
  if (!gfx) return;

  if (file.type === 'image/svg+xml') {
    const reader = new FileReader();
    reader.onload = e => gfx.addImageFromDataUrl(e.target.result, 'svg', pos);
    reader.readAsDataURL(file);
  } else if (file.type.match('image.*')) {
    const reader = new FileReader();
    reader.onload = e => gfx.addImageFromDataUrl(e.target.result, (file.name.split('.').pop() || 'png').toLowerCase(), pos);
    reader.readAsDataURL(file);
  } else {
    showAlert('error', 'Only image files (PNG / JPEG / SVG) can be dropped.');
  }
}
