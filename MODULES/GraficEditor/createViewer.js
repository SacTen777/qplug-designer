// createViewer.js – infinite viewer + Moveable + rendering (core of the Graphic Editor)
var viewer = null;
var moveable = null;
var firstRenderDone = false;
var viewFitted = false;

// ---------- project access (always read fresh from the store window) ----------
function controlCount(name) { return TOP.controlCount(name); }
function arrayRowH(l) { return TOP.arrayRowH(l); }
function arrayColW(l) { return TOP.arrayColW(l); }

// effective layout of one array element (1-based idx):
//  - No Stacking ('none'): the element's own PageElements override (base + override) or base
//  - stacking (v/h): auto-position formula; a legacy element override replaces it
function arrayElementLayout(l, page, idx, n) {
  const ov = (l.PageElements && l.PageElements[page] && l.PageElements[page][String(idx)]) || null;
  const el = Object.assign({}, l, ov || {});
  if (l.Direction === 'none') return el;
  if (ov && ov.Position) return el;
  const horiz = l.Direction === 'h';
  el.Position = [
    l.Position[0] + (horiz ? (idx - 1) * arrayColW(l) : 0),
    l.Position[1] + (horiz ? 0 : (idx - 1) * arrayRowH(l))
  ];
  return el;
}

function contentHeight() {
  // Panel height is the configured minimum; the canvas grows if elements of the
  // ACTIVE page extend below it
  const page = P().activePage;
  let max = Math.max(50, parseInt(P().info.Height) || 200);
  P().graphics.forEach(g => { if (g.Page === page) max = Math.max(max, g.Position[1] + g.Size[1]); });
  Object.keys(P().layout).forEach(name => {
    const l = P().layout[name];
    if (!TOP.layoutOnPage(l, page)) return;
    if (l.Invisible) return;                      // hidden in the Layers list
    const n = controlCount(name);
    for (let i = 1; i <= n; i++) {
      const el = (n > 1) ? arrayElementLayout(l, page, i, n) : l;
      max = Math.max(max, el.Position[1] + el.Size[1]);
    }
  });
  return max;
}
function contentWidth() {
  const page = P().activePage;
  let max = Math.max(50, parseInt(P().info.Width) || 300);
  P().graphics.forEach(g => { if (g.Page === page) max = Math.max(max, g.Position[0] + g.Size[0]); });
  Object.keys(P().layout).forEach(name => {
    const l = P().layout[name];
    if (!TOP.layoutOnPage(l, page)) return;
    if (l.Invisible) return;                      // hidden in the Layers list
    const n = controlCount(name);
    for (let i = 1; i <= n; i++) {
      const el = (n > 1) ? arrayElementLayout(l, page, i, n) : l;
      max = Math.max(max, el.Position[0] + el.Size[0]);
    }
  });
  return max;
}
function canvasHeight() { return contentHeight(); }
function canvasWidth() { return contentWidth(); }

// ---------- render ----------
// Render the ACTIVE PAGE's graphics and controls into #elements.
// Stacking (zIndex) follows the Layers list within the page — same scheme for
// graphics and controls, exactly like Q-SYS's ZOrder.
function pageRank(kind, id) {
  const key = kind + ':' + id;
  const order = Array.isArray(P().layerOrder) ? P().layerOrder : [];
  let rank = 0;
  for (let i = 0; i < order.length; i++) {
    const k = order[i];
    if (k === key) return rank;
    const item = k.startsWith('gfx:') ? P().graphics[+k.slice(4)] : P().layout[k.slice(5)];
    if (item && TOP.layoutOnPage(item, P().activePage)) rank++;
  }
  return rank;
}

function render() {
  const els = document.getElementById('elements');
  els.innerHTML = '';
  const page = P().activePage;

  P().graphics.forEach((g, i) => {
    if (g.Page !== page) return;
    if (g.Invisible) return;                      // hidden in the Layers list
    let d = null;
    if (g.Type === 'GroupBox') d = renderGroupBox(g, i);
    else if (g.Type === 'Label') d = renderLabel(g, i);
    else if (g.Type === 'Text') d = renderTextfeld(g, i);
    else if (g.Type === 'Header') d = renderHeader(g, i);
    else if (g.Type === 'Rectangle') d = renderRechteck(g, i);
    else if (g.Type === 'Image' || g.Type === 'Svg') d = renderBild(g, i);
    if (!d) return;
    placeElement(d, g.Position[0], g.Position[1], g.Size[0], g.Size[1]);
    d.style.zIndex = 1 + pageRank('gfx', i);
    els.appendChild(d);
  });

  Object.keys(P().layout).forEach(name => {
    const l = P().layout[name];
    if (!TOP.layoutOnPage(l, page)) return;
    if (l.Invisible) return;                      // hidden in the Layers list
    const n = controlCount(name);
    for (let i = 0; i < n; i++) {
      const lEl = (n > 1) ? arrayElementLayout(l, page, i + 1, n) : l;
      let d = null;
      // Q-SYS styles may carry a second word (e.g. "Fader None") -> use the first word
      const st = String(lEl.Style || 'Text').trim().split(/\s+/)[0];
      if (st === 'Button') d = renderButton(lEl, name, i + 1, n);
      else if (st === 'Indicator' || st === 'Led') d = renderIndicator(lEl, name, i + 1, n);
      else if (st === 'Knob') d = renderKnob(lEl, name, i + 1, n);
      else if (st === 'Fader') d = renderFader(lEl, name, i + 1, n);
      else if (st === 'Meter') d = renderMeter(lEl, name, i + 1, n);
      else if (st === 'ListBox' || st === 'ComboBox') d = renderListBox(lEl, name, i + 1, n);
      else if (st === 'Media') d = renderMedia(lEl, name, i + 1, n);
      else if (st === 'None') d = renderNone(lEl, name, i + 1, n);
      else d = renderTextControl(lEl, name, i + 1, n);
      placeElement(d, lEl.Position[0], lEl.Position[1], lEl.Size[0], lEl.Size[1]);
      d.style.zIndex = 1 + pageRank('ctrl', name);
      els.appendChild(d);
    }
  });

  // canvas = plugin area, grows with the content; the viewport must know the
  // content size too (InfiniteViewer.scrollCenter centers the viewport)
  const vp = document.getElementById('viewport');
  const canvas = document.getElementById('canvas');
  const W = canvasWidth(), H = canvasHeight();
  vp.style.width = W + 'px';
  vp.style.height = H + 'px';
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  els.style.width = W + 'px';
  els.style.height = H + 'px';
  document.getElementById('infoboxRight').textContent = W + ' × ' + H + '  ·  ' + page;

  // Q-SYS plugin window title bar (decorative): Q-SYS shows the plugin name only (no version)
  const titleEl = document.getElementById('qsysTitleText');
  if (titleEl) {
    const nm = String(P().info.Name || '').trim() || 'Plugin';
    titleEl.textContent = nm;
    titleEl.title = nm;
  }

  restoreSelection();
  firstRenderDone = true;
}

// ---------- key helpers ----------
function itemKey(el) {
  return el.dataset.key;
}

function findElementByKey(key) {
  const sel = '.pv-item[data-key="' + (CSS.escape ? CSS.escape(key) : key) + '"]';
  return document.querySelector(sel);
}

function findElementsByKey(key) {
  const k = CSS.escape ? CSS.escape(key) : key;
  return Array.from(document.querySelectorAll('.pv-item[data-key="' + k + '"]'));
}

function itemOf(el) {
  if (!el) return null;
  const it = TOP.elementByKey(el.dataset.key);
  return it ? it.item : null;
}

// Layout object that receives canvas edits for this element: in No Stacking mode a single
// array element writes to its own PageElements override, everything else to the base layout
function editTargetOf(el) {
  const key = String((el && el.dataset.key) || '');
  if (key.indexOf('ctrl:') !== 0) return itemOf(el);
  const name = key.slice(5);
  const base = P().layout[name];
  if (!base) return null;
  const idx = parseInt(el.dataset.index, 10) || 0;
  if (idx > 0 && base.Direction === 'none' && controlCount(name) > 1) {
    const ov = TOP.arrayElementOverride(name, idx, false);
    if (ov) return ov;
  }
  return base;
}

// ---------- selection ----------
// The EDITOR owns the selection ("selected01" classes, like the reference);
// changes are pushed to the store via syncSelectionToStore() (createHandler.js).
// After every render the selection is restored from the store.
function restoreSelection() {
  if (dragActive) return; // never rebuild in the middle of a drag
  const keys = (TOP.selectedKeys || []).slice();
  document.querySelectorAll('.selected01').forEach(el => el.classList.remove('selected01'));
  keys.forEach(k => {
    // No Stacking: keep the selection on the picked array element, not on element 1
    let el = null;
    if (k.indexOf('ctrl:') === 0 && TOP.selectedIndex) {
      el = document.querySelector('.pv-item[data-key="' + (CSS.escape ? CSS.escape(k) : k) + '"][data-index="' + TOP.selectedIndex + '"]');
    }
    if (!el) el = findElementByKey(k);
    if (el) el.classList.add('selected01');
  });
  const first = document.querySelector('.selected01');
  if (first) {
    // deferred: never destroy Moveable inside its own dragEnd dispatch
    // (commitTransform -> broadcast -> render ends up here)
    setTimeout(() => {
      const el = document.querySelector('.selected01');
      if (el) objectSelection(el);
    }, 0);
  } else if (moveable) {
    moveable.destroy();
    moveable = null;
  }
}

// ---------- wheel: scroll / ctrl+zoom (reliable, smooth) ----------
function initViewer() {
  if (typeof InfiniteViewer === 'undefined') { console.error('InfiniteViewer not loaded'); return; }
  const viewerEl = document.getElementById('viewer');
  viewer = new InfiniteViewer(viewerEl, document.getElementById('viewport'), {
    useAutoZoom: true,
    useMouseDrag: false,
    useWheelScroll: false,      // wheel handled manually below (reliable + zoomable)
    usePinch: false,
    zoomRange: [0.1, 8],
    useBounceScrollBar: false,
    useOverflowScroll: false,
    displayVerticalScroll: false,
    displayHorizontalScroll: false
  });
  viewer.on('scroll', () => { moveable && moveable.updateRect(); });

  // Capture phase + stopPropagation: InfiniteViewer's internal pinch zooms far
  // too fast (2.2x per tick) and would double-fire with ours.
  viewerEl.addEventListener('wheel', ev => {
    ev.preventDefault();
    ev.stopPropagation();
    if (!viewer) return;
    markViewAdjusted();
    if (ev.ctrlKey) {
      const factor = ev.deltaY < 0 ? 1.1 : 1 / 1.1;
      viewer.setZoom(Math.min(8, Math.max(0.1, viewer.getZoom() * factor)));
    } else {
      viewer.scrollBy(ev.deltaX, ev.deltaY);
    }
    moveable && moveable.updateRect();
  }, { passive: false, capture: true });
}

function setZoom(z) {
  if (!viewer) return;
  viewer.setZoom(Math.min(8, Math.max(0.1, z)));
  moveable && moveable.updateRect();
}

// drop position of a drag&drop image (editor coordinates)
function viewerDropPos(ev) {
  const rect = document.getElementById('viewport').getBoundingClientRect();
  const zoom = viewer ? viewer.getZoom() : 1;
  const x = Math.max(0, Math.round((ev.clientX - rect.left) / zoom));
  const y = Math.max(0, Math.round((ev.clientY - rect.top) / zoom));
  return [x, y];
}

// Moveable lives in createHandler.js (reference pattern: rebuilt per selection
// with the ".selected01" selector as group target).

// Write the visual transform back into the project data (zoom-safe, array-safe).
// silent=true skips the snapshot/broadcast (used once per element in group moves).
function commitTransform(el, silent) {
  const it = editTargetOf(el);
  if (!it) return;
  const t = parseTranslate(el.style.transform);
  if (t) {
    const rx = parseFloat(el.dataset.rx), ry = parseFloat(el.dataset.ry);
    it.Position = [
      Math.max(0, Math.round(it.Position[0] + t[0] - rx)),
      Math.max(0, Math.round(it.Position[1] + t[1] - ry))
    ];
  }
  if (silent) return;
  // persist via the store (snapshot + broadcast to all panes)
  TOP.saveWorkSteps();
  TOP.broadcast('projectChanged');
}

// ---------- live resize preview ----------
// While a resize handle is dragged, Moveable only changes the box size; the inner drawing
// (knob SVG, fader parts, group box notch, text) was rendered for the old size. Rebuild
// just this element's content for the current size so it scales live with the mouse.
// Purely visual – the project data (Size) is written on resizeEnd only.
function liveResizeElement(el, w, h) {
  try {
    const want = [Math.max(5, Math.round(w)), Math.max(5, Math.round(h))];
    const key = String(el.dataset.key || '');
    const kind = el.dataset.kind;
    let fresh = null;
    if (kind === 'gfx') {
      const i = +key.slice(4);
      const g = P().graphics[i];
      if (!g) return;
      const g2 = Object.assign({}, g, { Size: want });
      if (g2.Type === 'GroupBox') fresh = renderGroupBox(g2, i);
      else if (g2.Type === 'Label') fresh = renderLabel(g2, i);
      else if (g2.Type === 'Text') fresh = renderTextfeld(g2, i);
      else if (g2.Type === 'Header') fresh = renderHeader(g2, i);
      else if (g2.Type === 'Rectangle') fresh = renderRechteck(g2, i);
      else if (g2.Type === 'Image' || g2.Type === 'Svg') fresh = renderBild(g2, i);
    } else if (kind === 'ctrl') {
      const name = key.slice(5);
      const baseL = P().layout[name];
      if (!baseL) return;
      const n = controlCount(name);
      const idx = parseInt(el.dataset.index, 10) || 1;
      // effective layout of this element (No Stacking: its own override)
      const eff = (n > 1) ? arrayElementLayout(baseL, P().activePage, idx, n) : baseL;
      const l2 = Object.assign({}, eff, { Size: want });
      const st = String(l2.Style || 'Text').trim().split(/\s+/)[0];
      if (st === 'Button') fresh = renderButton(l2, name, idx, n);
      else if (st === 'Indicator' || st === 'Led') fresh = renderIndicator(l2, name, idx, n);
      else if (st === 'Knob') fresh = renderKnob(l2, name, idx, n);
      else if (st === 'Fader') fresh = renderFader(l2, name, idx, n);
      else if (st === 'Meter') fresh = renderMeter(l2, name, idx, n);
      else if (st === 'ListBox' || st === 'ComboBox') fresh = renderListBox(l2, name, idx, n);
      else if (st === 'Media') fresh = renderMedia(l2, name, idx, n);
      else if (st === 'None') fresh = renderNone(l2, name, idx, n);
      else fresh = renderTextControl(l2, name, idx, n);
    }
    if (!fresh) return;
    const wasSel = el.classList.contains('selected01');
    // take over look + content of the fresh render; keep box geometry, transform & stacking
    const keep = { width: el.style.width, height: el.style.height, transform: el.style.transform, zIndex: el.style.zIndex };
    el.style.cssText = fresh.style.cssText;
    el.style.width = keep.width;
    el.style.height = keep.height;
    el.style.transform = keep.transform;
    el.style.zIndex = keep.zIndex;
    el.className = fresh.className + (wasSel ? ' selected01' : '');
    el.title = fresh.title;
    while (el.firstChild) el.removeChild(el.firstChild);
    while (fresh.firstChild) el.appendChild(fresh.firstChild);
  } catch (err) { /* preview only – must never break a resize */ }
}
let liveResizeRaf = 0, liveResizeTarget = null;
function scheduleLiveResize(el, w, h) {
  liveResizeTarget = { el: el, w: w, h: h };
  if (liveResizeRaf) return;
  liveResizeRaf = requestAnimationFrame(function () {
    liveResizeRaf = 0;
    const t = liveResizeTarget;
    liveResizeTarget = null;
    if (t && t.el) liveResizeElement(t.el, t.w, t.h);
  });
}

// ---------- fit / zoom ----------
// The iframe usually loads before GoldenLayout has sized the panes -> retry the
// centering until the viewer has a real size.
var fitRetryTimer = null;
var lastFitW = 0, lastFitH = 0;   // viewer size at the last fit
var userViewAdjusted = false;     // user zoomed/panned manually -> no auto re-fit
function markViewAdjusted() { userViewAdjusted = true; }

function fitView(maxZoom) {
  if (!viewer) return;
  const rect = document.getElementById('viewer').getBoundingClientRect();
  if (rect.width < 50 || rect.height < 50) {
    viewFitted = false;
    if (!fitRetryTimer) fitRetryTimer = setTimeout(() => { fitRetryTimer = null; ensureView(); }, 150);
    return;
  }
  const w = canvasWidth(), h = canvasHeight();
  const BAR = 27;   // decorative Q-SYS window chrome above the panel (title bar + frame)
  const FRAME = 6;  // frame margin left/right/bottom of the panel
  // safety margin on every side: clears the align-controls (top centre, ~50 px),
  // the zoom-controls (top right, ~50 px wide) and the Q-SYS title bar – the panel
  // stays centred, it is just zoomed out a bit more
  const M = 80;
  const availW = Math.max(40, rect.width - M * 2);
  const availH = Math.max(40, rect.height - M * 2);
  // zoom to fit the pane in both directions (in AND out) – the start view and the
  // Center button (startView) behave exactly the same, so the panel arrives fitted
  const cap = maxZoom || 8;
  const z = Math.min(availW / (w + FRAME * 2), availH / (h + BAR + FRAME), cap);
  viewer.setZoom(Math.max(0.1, z));
  viewer.scrollCenter();
  moveable && moveable.updateRect();
  viewFitted = true;
  lastFitW = rect.width;
  lastFitH = rect.height;
  userViewAdjusted = false;
}
// Center view button: fit zoom + centre (same as the start view)
function startView() { fitView(); }
function ensureView() {
  if (!viewFitted && firstRenderDone) fitView();
}
window.addEventListener('resize', () => {
  if (!viewer) return;
  const r = document.getElementById('viewer').getBoundingClientRect();
  if (r.width < 50 || r.height < 50) return;
  // pane was resized (GoldenLayout restore, window resize): keep the panel fitted + centred
  if (!userViewAdjusted && (Math.abs(r.width - lastFitW) > 2 || Math.abs(r.height - lastFitH) > 2)) {
    fitView();
    return;
  }
  ensureView();
});

// Shift + left mouse button pans the view (exactly like the reference app):
// shift flag + InfiniteViewer's useMouseDrag while Shift is held.
document.addEventListener('keydown', function (event) {
  if (event.shiftKey) {
    shift = true;
    viewer.useMouseDrag = true;
  } else {
    viewer.useMouseDrag = false;
  }
});
document.addEventListener('keyup', function () {
  viewer.useMouseDrag = false;
});

// ---------- images ----------
function addImageDialog(type) {
  TOP.ipcRenderer.invoke('chooseImageFile', 'Insert ' + (type === 'Svg' ? 'SVG' : 'Image')).then(result => {
    if (result && result.dataUrl) addImageFromDataUrl(result.dataUrl, result.ext);
  });
}

function addImageFromDataUrl(dataUrl, ext, pos) {
  const b64 = String(dataUrl).split(',')[1] || '';
  if (!b64) {
    TOP.showAlert('error', 'The image could not be read.');
    return;
  }
  TOP.addImageGraphic(b64, ext, pos || null);
}

// ---------- events from the store window ----------
var lastProjectGen = -1;
function projectChanged() {
  render();
  // a different project was loaded -> fit + centre the view (also at start)
  if (TOP.__projectGen !== lastProjectGen) {
    lastProjectGen = TOP.__projectGen;
    viewFitted = false;
    fitView();
    setTimeout(() => { if (viewer) fitView(); }, 250);
    setTimeout(() => { if (viewer) fitView(); }, 700);
    return;
  }
  ensureView();
}

// full re-init (project loaded / new project)
function applyProject() {
  render();
  fitView();
  // the pane may get its final size a moment later (GoldenLayout) -> centre again
  setTimeout(() => { if (viewer) fitView(); }, 250);
  setTimeout(() => { if (viewer) fitView(); }, 700);
}

// ---------- delete / clipboard ----------
function deleteSelected() {
  TOP.removeSelected();
}

// Delete / Backspace removes the selected element(s); Ctrl+C / Ctrl+X / Ctrl+V /
// Ctrl+D copy, cut, paste and duplicate them (while the editor has focus)
document.addEventListener('keydown', function (event) {
  const t = event.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  if (event.ctrlKey && !event.altKey && !event.metaKey) {
    const k = (event.key || '').toLowerCase();
    if (k === 'c') { event.preventDefault(); TOP.copySelection(); return; }
    if (k === 'x') { event.preventDefault(); TOP.cutSelection(); return; }
    if (k === 'v') { event.preventDefault(); TOP.pasteClipboard(); return; }
    if (k === 'd') { event.preventDefault(); TOP.duplicateSelection(); return; }
  }
  if (event.key !== 'Delete' && event.key !== 'Backspace') return;
  deleteSelected();
  event.preventDefault();
});

// ---------- init ----------
window.addEventListener('DOMContentLoaded', () => {
  initViewer();
  render();
  fitView();
  // the GoldenLayout pane usually gets its real size a moment later
  setTimeout(() => { if (viewer) fitView(); }, 250);
  setTimeout(() => { if (viewer) fitView(); }, 700);
  setTimeout(() => { if (viewer) fitView(); }, 1500);
});
