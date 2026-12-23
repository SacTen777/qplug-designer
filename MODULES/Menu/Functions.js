// Functions.js – menu buttons delegate into the main process / module windows
function newLoad() { window.parent.newLoad(); }
function openFile() { window.parent.openFile(); }
function saveFile() { window.parent.saveFile(); }
function saveFileAs() { window.parent.saveFileAs(); }
function exportPlugin() { window.parent.exportPlug(); }
function exportPluginEncrypted() { window.parent.exportPlugEncrypted(); }
function menuAdd(kind, type) { window.parent.menuAdd(kind, type); }
function resetLayout() { window.parent.resetLayout(); }
function centerView() { window.parent.centerView(); }
function toggleWindow(componentName, title) {
  window.parent.toggleWindow(componentName, title);
}
function openLicenses() { window.parent.openLicenses(); }
function openDocs() { window.parent.openDocs(); }

// --- custom window workspaces (Start tab) ---
function refreshWorkspaces(list) {
  var host = document.getElementById('wsList');
  if (!host) return;
  var p = list ? Promise.resolve(list) : window.parent.getWorkspaces();
  p.then(function (items) {
    host.innerHTML = '';
    items = Array.isArray(items) ? items : [];
    if (!items.length) {
      var e = document.createElement('div');
      e.className = 'ws-empty';
      e.textContent = 'No saved workspaces';
      host.appendChild(e);
      return;
    }
    items.forEach(function (w) {
      var row = document.createElement('div');
      row.className = 'ws-row';
      var b = document.createElement('button');
      b.className = 'mbtn ws-name';
      b.title = 'Apply workspace "' + w.name + '"';
      b.textContent = w.name;
      b.addEventListener('click', function () { window.parent.applyWorkspace(w.name); });
      var d = document.createElement('button');
      d.className = 'ws-del';
      d.title = 'Delete workspace';
      d.textContent = '\u2715';
      d.addEventListener('click', function (ev) {
        ev.stopPropagation();
        window.parent.confirmDialog('Delete workspace "' + w.name + '"?', 'Delete').then(function (ok) {
          if (!ok) return;
          window.parent.deleteWorkspace(w.name).then(refreshWorkspaces);
        });
      });
      row.appendChild(b);
      row.appendChild(d);
      host.appendChild(row);
    });
  });
}

function saveWorkspaceDialog() {
  var count = document.querySelectorAll('#wsList .ws-row').length;
  window.parent.promptDialog('Save the current window layout as workspace:', 'Workspace ' + (count + 1), 'Save').then(function (name) {
    if (!name || !name.trim()) return;
    window.parent.saveWorkspace(name.trim()).then(refreshWorkspaces);
  });
}

function MW() {
  return window.parent.document.getElementById('MainWindow').contentDocument;
}
function GFXW() {
  return MW().getElementById('GraficEditor').contentWindow;
}
function PEW() {
  return MW().getElementById('ProcessEditor').contentWindow;
}

// --- alignment functions (executed in the UI Editor) ---
function alignLeft() { GFXW().alignLeft(); }
function alignRight() { GFXW().alignRight(); }
function alignTop() { GFXW().alignTop(); }
function alignBottom() { GFXW().alignBottom(); }
function distributeHorizontal() { GFXW().distributeHorizontal(); }
function distributeVertical() { GFXW().distributeVertical(); }
function matchWidth() { GFXW().matchWidth(); }
function matchHeight() { GFXW().matchHeight(); }
function centerHorizontal() { GFXW().centerHorizontal(); }
function centerVertical() { GFXW().centerVertical(); }

// --- Schematic functions ---
function schematicSearch() { PEW().focusSearch(); }
function schematicDelete() { PEW().deleteSelected(); }
function schematicZoomIn() { PEW().zoomIn(); }
function schematicZoomOut() { PEW().zoomOut(); }
function schematicCenter() { PEW().startView(); }

// --- UI Editor clipboard ---
function uiCopy() { window.parent.copySelection(); }
function uiCut() { window.parent.cutSelection(); }
function uiPaste() { window.parent.pasteClipboard(); }
function uiDuplicate() { window.parent.duplicateSelection(); }

// --- Script Editor snippets (inserted at the caret) ---
function scriptSnippet(key) {
  var se = MW().getElementById('ScriptEditor').contentWindow;
  if (se && se.insertSnippet) se.insertSnippet(key);
}

// --- Design Time functions (fixed names; inserted into the Design Time tab) ---
function designTimeFn(name) {
  var se = MW().getElementById('ScriptEditor').contentWindow;
  if (se && se.insertDesignTimeFunction) se.insertDesignTimeFunction(name);
}

// Delete removes the selected element(s)
document.addEventListener('keydown', function (event) {
  if (event.key === 'Delete') GFXW().deleteSelected();
});

// Ctrl+Z / Ctrl+Y -> project undo/redo (the shell owns the undo stack)
document.addEventListener('keydown', function (event) {
  if (!event.ctrlKey || event.altKey || event.metaKey) return;
  var k = (event.key || '').toLowerCase();
  if (k !== 'z' && k !== 'y') return;
  var t = event.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  event.preventDefault();
  if (k === 'y' || event.shiftKey) window.parent.redo(); else window.parent.undo();
});
