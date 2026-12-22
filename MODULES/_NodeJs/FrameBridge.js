// FrameBridge.js – inside module iframes (loaded by every module HTML):
//   window.parent          = MainWindow  (GoldenLayout host)
//   window.parent.parent   = index.html  (shell: project store + helpers + ipcRenderer)
var TOP = window.parent.parent;

// Ctrl+Z / Ctrl+Y (Ctrl+Shift+Z) inside a pane -> project undo/redo.
// CodeMirror (Script Editor) and text inputs keep their own native undo.
document.addEventListener('keydown', function (ev) {
  if (!ev.ctrlKey || ev.altKey || ev.metaKey) return;
  var k = (ev.key || '').toLowerCase();
  if (k !== 'z' && k !== 'y') return;
  var t = ev.target;
  if (t && t.closest && t.closest('.CodeMirror')) return;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  ev.preventDefault();
  if (k === 'y' || ev.shiftKey) TOP.redo(); else TOP.undo();
});
