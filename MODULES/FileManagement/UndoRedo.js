// UndoRedo.js – snapshot-based undo/redo of the whole project (top window)
var workSteps = [];
var currentIndex = -1;
var undoTimer = null;
var restoring = false;
var MAX_STEPS = 50;

// ---------- stack helpers ----------
function pushSnapshot() {
  // the live fields are the working copy of the active state -> commit them first
  // (snapshot switches and the undo history always see consistent state slots)
  if (typeof commitActiveSnapshot === 'function') commitActiveSnapshot();
  var json = JSON.stringify(Project);
  // nothing changed since the current step -> keep the redo branch alive
  // (derived syncs, layout messages … must never truncate the history)
  if (currentIndex >= 0 && workSteps[currentIndex] === json) return;
  workSteps = workSteps.slice(0, currentIndex + 1);
  workSteps.push(json);
  currentIndex = workSteps.length - 1;
  if (workSteps.length > MAX_STEPS) {
    workSteps.shift();
    currentIndex--;
  }
  updateUndoButtons();
}

// a pending (debounced) snapshot is written immediately: undo/redo must never
// run against a stack that still misses the last change
function flushWorkSteps() {
  if (!undoTimer) return;
  clearTimeout(undoTimer);
  undoTimer = null;
  pushSnapshot();
}

function saveWorkSteps() {
  if (restoring) return;
  if (window.__qplugQuiet) return;   // MCP bulk batch: one snapshot at the end
  if (undoTimer) clearTimeout(undoTimer);
  // coalesce rapid changes (typing, dragging) into one step
  undoTimer = setTimeout(function () {
    undoTimer = null;
    pushSnapshot();
    markDirty();
  }, 300);
}

// a freshly loaded project starts a new history (baseline = the loaded state)
function resetUndoHistory() {
  if (undoTimer) { clearTimeout(undoTimer); undoTimer = null; }
  workSteps = [JSON.stringify(Project)];
  currentIndex = 0;
  updateUndoButtons();
}

function removeWorkSteps() {
  if (undoTimer) { clearTimeout(undoTimer); undoTimer = null; }
  workSteps = [];
  currentIndex = -1;
  updateUndoButtons();
}

function applySnapshot(json) {
  restoring = true;
  try {
    var keepLayout = Project.layoutState;
    Project = normalizeProject(JSON.parse(json));
    // the window arrangement is not an undoable edit -> keep the current one
    if (keepLayout) Project.layoutState = keepLayout;
    // store the normalised form so the next comparison is exact
    workSteps[currentIndex] = JSON.stringify(Project);
  } catch (e) { }
  selectedKeys = selectedKeys.filter(function (k) { return elementByKey(k); });
  var ids = {};
  ((Project.process && Project.process.nodes) || []).forEach(function (n) { ids[String(n.id)] = true; });
  processSelection = processSelection.filter(function (id) { return ids[String(id)]; });
  broadcast('projectChanged');
  broadcast('selectionChanged');
  restoring = false;
}

function undo() {
  flushWorkSteps();
  if (currentIndex > 0) {
    currentIndex--;
    applySnapshot(workSteps[currentIndex]);
    markDirty();
  }
  updateUndoButtons();
}

function redo() {
  flushWorkSteps();
  if (currentIndex < workSteps.length - 1) {
    currentIndex++;
    applySnapshot(workSteps[currentIndex]);
    markDirty();
  }
  updateUndoButtons();
}

function updateUndoButtons() {
  var u = document.getElementById('undoBtn');
  var r = document.getElementById('redoBtn');
  if (u) u.style.opacity = currentIndex > 0 ? '1' : '.35';
  if (r) r.style.opacity = currentIndex < workSteps.length - 1 ? '1' : '.35';
}

// header buttons
document.getElementById('undoBtn').addEventListener('click', undo);
document.getElementById('redoBtn').addEventListener('click', redo);

// baseline = the project that exists when the app starts
resetUndoHistory();

// Ctrl+Z / Ctrl+Y (Ctrl+Shift+Z) – only while this window has focus. The shell
// document gets the keys when no pane iframe is focused; the panes forward
// their keys through FrameBridge.js (CodeMirror and text inputs keep their own undo).
document.addEventListener('keydown', function (ev) {
  if (!ev.ctrlKey || ev.altKey || ev.metaKey) return;
  var k = (ev.key || '').toLowerCase();
  if (k !== 'z' && k !== 'y') return;
  var t = ev.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  ev.preventDefault();
  if (k === 'y' || ev.shiftKey) redo(); else undo();
});
