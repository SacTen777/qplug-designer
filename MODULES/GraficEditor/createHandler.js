// createHandler.js – element selection, ported 1:1 from the reference app.
// Click toggles the "selected01" class, Moveable is rebuilt per selection with
// the ".selected01" selector as (group) target, exactly like the reference.
// The editor owns the selection; changes are pushed to the store (TOP) so the
// other panes stay in sync.

function selectDiv(divElement, arg) {
  if (!shift && !arg) clearSelectedClass();
  if (!divElement.classList.contains('selected01')) {
    divElement.classList.add('selected01');
    objectSelection(divElement);
    syncSelectionToStore();
  } else {
    deselectDiv(divElement);
  }
}

function deselectDiv(divElement) {
  divElement.classList.remove('selected01');
  if (moveable) { moveable.destroy(); moveable = null; }
  document.querySelectorAll('.selected01').forEach(el => objectSelection(el));
  syncSelectionToStore();
}

function clearSelectedClass() {
  if (ctrl) return; // ctrl keeps the current selection (multi-select)
  document.querySelectorAll('.pv-item').forEach(el => el.classList.remove('selected01'));
}

// one delegated click listener (like the reference)
var suppressNextClick = false; // a drag must not end in a (de)selecting click

function createHandler() {
  document.addEventListener('click', function (e) {
    if (suppressNextClick) { suppressNextClick = false; return; }
    // keep the ctrl/shift flags in sync with the click modifiers
    if (e.ctrlKey || e.metaKey) ctrl = true;
    if (e.shiftKey) shift = true;
    // elements can contain child nodes (spans, labels) – always resolve the item
    const item = e.target && e.target.closest ? e.target.closest('.pv-item') : null;
    if (item) selectDiv(item);
  });
}
createHandler();

// rebuild Moveable for the current ".selected01" set (reference pattern)
async function objectSelection(element) {
  if (moveable) { moveable.destroy(); moveable = null; }

  // only elements of the active page are selectable
  const sel = TOP.elementByKey(element.dataset.key);
  if (!sel || !TOP.layoutOnPage(sel.item, P().activePage)) { syncSelectionToStore(); return; }

  moveable = new Moveable(document.getElementById('viewer'), {
    target: '.selected01',
    draggable: true,
    origin: false,
    originDraggable: false,
    resizable: true,
    scalable: false,
    rotatable: false, // Q-SYS layouts do not rotate
    pinchable: false,
    hideChildMoveableDefaultLines: false,
    useAccuratePosition: true,
    keepRatio: false,
    edge: true,
    useResizeObserver: true,
    throttleDrag: 1,
    throttleResize: 1,
    snappable: true,
    snapGap: false,
    // no numeric snap-distance labels while dragging / resizing
    isDisplaySnapDigit: false,
    isDisplayInnerSnapDigit: false,
    renderDirections: ['nw', 'n', 'ne', 'w', 'e', 'sw', 's', 'se'],
    dragFocusedInput: true,
    maxSnapElementGuidelineDistance: 2000,
    maxSnapElementGapDistance: 80,
    // snap to the other elements AND to the edges of the plugin area (viewport)
    elementGuidelines: Array.prototype.slice.call(document.querySelectorAll('.pv-item')).concat([document.getElementById('viewport')]),
    snapDirections: { top: true, left: true, bottom: true, right: true, center: false, middle: false },
    elementSnapDirections: { top: true, left: true, bottom: true, right: true, center: false, middle: false }
  });

  if (document.querySelectorAll('.selected01').length > 1) moveable.rotatable = false;

  moveable.on('drag', e => {
    removeSelectBox();
    e.target.style.transform = e.transform;
  });
  moveable.on('dragEnd', e => {
    suppressNextClick = true; // the mouseup must not deselect via click
    if (!e.lastEvent) return;
    commitTransform(e.target);
  });

  moveable.on('dragGroup', e => {
    removeSelectBox(); // the reference kills the selectbox on every drag event
    (e.events || []).forEach(ev => {
      ev.target.style.transform = ev.transform;
    });
  });
  moveable.on('dragGroupEnd', e => {
    suppressNextClick = true; // the mouseup must not deselect the group via click
    (e.events || []).forEach(ev => commitTransform(ev.target, true));
    // one snapshot + broadcast for the whole group move
    TOP.saveWorkSteps();
    TOP.broadcast('projectChanged');
  });

  moveable.on('resize', e => {
    e.target.style.width = Math.round(e.width) + 'px';
    e.target.style.height = Math.round(e.height) + 'px';
    e.target.style.transform = e.drag.transform;
    // live preview: redraw the element for the new size (rAF-throttled, see createViewer.js)
    if (typeof scheduleLiveResize === 'function') scheduleLiveResize(e.target, e.width, e.height);
  });
  moveable.on('resizeEnd', e => {
    if (!e.lastEvent) return;
    const it = editTargetOf(e.target);
    if (it) it.Size = [Math.max(5, Math.round(e.lastEvent.width)), Math.max(5, Math.round(e.lastEvent.height))];
    commitTransform(e.target);
  });
  // group resize is intentionally not supported; keep the elements as they are
  moveable.on('resizeGroup', () => { moveable.updateRect(); });
  moveable.on('resizeGroupEnd', () => { moveable.updateRect(); });
}

function removeHandler(arg) {
  if (!arg) clearSelectedClass();
  if (moveable) { moveable.destroy(); moveable = null; }
  syncSelectionToStore();
}

// push the current DOM selection to the store (Layers / Control Properties sync)
// (the array element index is passed too — No Stacking mode edits single elements)
function syncSelectionToStore() {
  const els = Array.from(document.querySelectorAll('.selected01'));
  const last = els.length ? els[els.length - 1] : null;
  const idx = (last && last.dataset.kind === 'ctrl') ? (parseInt(last.dataset.index, 10) || null) : null;
  TOP.setSelected(els.map(el => el.dataset.key), idx);
}

// external selection (Layers pane click etc.) -> apply it in the editor
function selectionChanged(keys) {
  keys = keys || TOP.selectedKeys || [];
  const current = Array.from(document.querySelectorAll('.selected01')).map(el => el.dataset.key).sort().join('|');
  const wanted = keys.slice().sort().join('|');
  if (current === wanted) return; // nothing to do (avoids ping-pong)
  document.querySelectorAll('.selected01').forEach(el => el.classList.remove('selected01'));
  keys.forEach(k => {
    const el = findElementByKey(k);
    if (el) el.classList.add('selected01');
  });
  const first = document.querySelector('.selected01');
  if (first) objectSelection(first);
  else if (moveable) { moveable.destroy(); moveable = null; }
}

// double-click: controls rename, graphics edit their text
document.addEventListener('dblclick', ev => {
  const item = ev.target && ev.target.closest ? ev.target.closest('.pv-item') : null;
  if (!item) return;
  openRenameEditor(item);
});

function openRenameEditor(el) {
  const it = TOP.elementByKey(el.dataset.key);
  if (!it) return;
  if (it.kind === 'ctrl') {
    TOP.promptDialog('Rename control "' + it.name + '"', it.name).then(v => {
      if (v && v.trim() && v.trim() !== it.name) TOP.renameControl(it.name, v.trim());
    });
  } else {
    const g = TOP.Project.graphics[it.index];
    if (!g) return;
    TOP.promptDialog('Text for ' + g.Type + ':', g.Text || '').then(v => {
      if (v != null) TOP.updateGraphicText(it.index, v);
    });
  }
}

// ctrl/shift flags + moveable adjustments while held (reference behavior)
document.addEventListener('keydown', function (event) {
  if (event.shiftKey) {
    shift = true;
    if (moveable) {
      moveable.keepRatio = true;
      moveable.resizable = false;
      moveable.draggable = false;
      const area = document.querySelector('.moveable-area');
      if (area) area.style.pointerEvents = 'none';
    }
  }
  if (event.ctrlKey) {
    ctrl = true;
    if (moveable) moveable.snappable = false;
  }
  moveableOnArrowKey(event);
});

document.addEventListener('keyup', function () {
  if (moveable) {
    moveable.keepRatio = false;
    moveable.resizable = true;
    moveable.snappable = true;
    moveable.draggable = true;
    const area = document.querySelector('.moveable-area');
    if (area) area.style.pointerEvents = '';
  }
  shift = false;
  ctrl = false;
});

// arrow keys nudge the selection by 1px (reference feature)
function moveableOnArrowKey(event) {
  if (!moveable) return;
  if (!event.ctrlKey && event.key === 'ArrowUp') { event.preventDefault(); moveable.request('draggable', { deltaX: 0, deltaY: -1 }, true); }
  else if (!event.ctrlKey && event.key === 'ArrowDown') { event.preventDefault(); moveable.request('draggable', { deltaX: 0, deltaY: 1 }, true); }
  else if (!event.ctrlKey && event.key === 'ArrowRight') { event.preventDefault(); moveable.request('draggable', { deltaX: 1, deltaY: 0 }, true); }
  else if (!event.ctrlKey && event.key === 'ArrowLeft') { event.preventDefault(); moveable.request('draggable', { deltaX: -1, deltaY: 0 }, true); }
}

// click on empty space (canvas, viewport or anywhere outside the plugin area) clears the selection
window.addEventListener('mousedown', ev => {
  if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  if (ev.button !== 0) return;
  const t = ev.target;
  if (!t || !t.closest) return;
  // clicks on an element, its moveable handles, the viewer scrollbars or the
  // floating toolbars / sidebar keep the selection
  if (t.closest('.pv-item') || t.closest('.moveable-control-box') || t.closest('.moveable-line') ||
      t.closest('.moveable-area') || t.closest('.infinite-viewer-scroll-bar') ||
      t.closest('.align-controls') || t.closest('.zoom-controls') || t.closest('#sidebar')) return;
  removeHandler();
}, true);

var dragActive = false;
