// MainWindow.js – GoldenLayout host: every window is an iframe module
// Ported from the reference app, INCLUDING the pointer-events toggling below:
// while a mouse button is held (tab drag / splitter drag / tab click) all
// content iframes get pointer-events:none so the layout manager receives EVERY
// mouse event. Without this, iframes swallow moves/ups mid-drag and the drag
// breaks (empty holes, disappearing panes).

document.addEventListener('mousedown', function (event) {
  document.querySelectorAll('.content').forEach(element => {
    element.style.pointerEvents = 'none';
  });
});
document.addEventListener('mouseup', function (event) {
  document.querySelectorAll('.content').forEach(element => {
    element.style.pointerEvents = 'all';
  });
});

// Safety net for a lost mouseup (drag finished outside the window / focus
// changed): without it the pane would stay inside the drag proxy (invisible),
// its old stack would stay empty and every module iframe would keep
// pointer-events:none. Finish the drag as soon as this frame loses focus.
window.addEventListener('blur', function () {
  if (!document.body.classList.contains('lm_dragging')) return;
  var evt = document.createEvent('MouseEvents');
  evt.initEvent('mouseup', true, true);
  document.dispatchEvent(evt);
  document.body.classList.remove('lm_dragging');
  document.querySelectorAll('.content').forEach(function (el) { el.style.pointerEvents = ''; });
});

var GraficEditor, Layer, Properties, ControlProperties, ScriptEditor;

var LAYOUT_KEY = 'savedState_QPlugDesigner2';
var savedState = null;
try { savedState = localStorage.getItem(LAYOUT_KEY); } catch (e) { }

// ---------- layout-state hygiene (also heals layouts saved by older builds) ----------
// 1) Stacks / rows / columns MUST be isClosable:true. Only components keep
//    isClosable:false (that only hides the tab close button; close buttons stay
//    invisible anyway via settings.showCloseIcon:false). GoldenLayout removes an
//    emptied stack from the tree ONLY when its config.isClosable is true – with
//    isClosable:false the stack stays behind as an empty pane ("hole") after its
//    last tab was dragged out (the reference app stores isClosable:true as well).
// 2) Old saved states (localStorage / .qproj layoutState) can still contain such
//    empty stacks -> drop them while loading so the remaining panes fill the area.
function layoutHasContent(item) {
  if (!item || typeof item !== 'object') return false;
  if (item.type === 'component') return true;
  if (!Array.isArray(item.content)) return false;
  return item.content.some(layoutHasContent);
}

// panes that were renamed – old titles in saved layouts (.qproj / localStorage) are migrated
var LAYOUT_TITLES = {
  'Graphic Editor': 'UI Editor',
  'Plugin Properties': 'Plugin Setup',
  'Control Properties': 'Properties',
  'Process Editor': 'Schematic'
};

function normalizeLayoutConfig(cfg) {
  if (!cfg || typeof cfg !== 'object') return cfg;
  (function walk(item) {
    if (!item || typeof item !== 'object') return;
    if (item.type && item.type !== 'component') item.isClosable = true;
    if (item.type === 'component' && item.title && LAYOUT_TITLES[item.title]) item.title = LAYOUT_TITLES[item.title];
    if (Array.isArray(item.content)) {
      item.content.forEach(walk);
      item.content = item.content.filter(layoutHasContent);
    }
  })(cfg);
  return cfg;
}

var startConfig = normalizeLayoutConfig(JSON.parse(JSON.stringify(config2)));
if (savedState) {
  try {
    var cfg = normalizeLayoutConfig(JSON.parse(savedState));
    // a stored state without usable content would render an empty window -> fall back
    if (cfg && layoutHasContent(cfg)) startConfig = cfg;
  } catch (e) { }
}
var myLayout = new GoldenLayout(startConfig);

// persist layout + notify the project store (reference pattern)
myLayout.on('stateChanged', function () {
  addTabEventlistener();
  // while a pane is being dragged the layout is in a transient state (the dragged
  // pane has already left its stack) -> never store that intermediate state,
  // otherwise a missing pane would end up in localStorage / the project file
  if (document.body.classList.contains('lm_dragging')) return;
  var state = JSON.stringify(myLayout.toConfig());
  savedState = state;
  try { localStorage.setItem(LAYOUT_KEY, state); } catch (e) { }
  window.parent.postMessage({ id: 'layout', data: state }, window.location.href);
});

// project carries its own layout -> store it and reload this frame
window.addEventListener('message', function (event) {
  if (event.origin !== window.location.origin) return;
  if (event.data.message === 'resetLayout') resetLayout();
});

function openLayout(layout) {
  if (layout) {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(normalizeLayoutConfig(JSON.parse(layout))));
    } catch (e) {
      localStorage.removeItem(LAYOUT_KEY);
    }
  } else {
    localStorage.removeItem(LAYOUT_KEY);
  }
  location.reload();
}

function resetLayout() {
  openLayout(JSON.stringify(config2));
}

// current arrangement as JSON (used to store custom workspaces)
function getLayoutState() {
  return JSON.stringify(myLayout.toConfig());
}

// restore the layout saved inside a project file (from FileManagement.setProject)
// returns true when a reload was triggered (the caller must not broadcast)
function applyProjectLayout() {
  var ls = window.parent.Project && window.parent.Project.layoutState;
  if (ls && typeof ls === 'string' && ls !== savedState) {
    openLayout(ls);
    return true;
  }
  return false;
}

// ---------- window contents (iframe modules) ----------
myLayout.registerComponent('Window1', function (container) {
  container.getElement().append(
    $('<iframe id="GraficEditor" class="content" src="../GraficEditor/GraficEditor.html"></iframe>')[0]
  );
});
myLayout.registerComponent('Window2', function (container) {
  container.getElement().append(
    $('<iframe id="Layer" class="content" src="../Layer/Layer.html"></iframe>')[0]
  );
});
myLayout.registerComponent('Window3', function (container) {
  container.getElement().append(
    $('<iframe id="Properties" class="content" src="../Properties/Properties.html"></iframe>')[0]
  );
});
myLayout.registerComponent('Window4', function (container) {
  container.getElement().append(
    $('<iframe id="ControlProperties" class="content" src="../ControlProperties/ControlProperties.html"></iframe>')[0]
  );
});
myLayout.registerComponent('Window5', function (container) {
  container.getElement().append(
    $('<iframe id="ScriptEditor" class="content" src="../ScriptEditor/ScriptEditor.html"></iframe>')[0]
  );
});
myLayout.registerComponent('Window6', function (container) {
  container.getElement().append(
    $('<iframe id="Pages" class="content" src="../Pages/Pages.html"></iframe>')[0]
  );
});
myLayout.registerComponent('Window7', function (container) {
  container.getElement().append(
    $('<iframe id="ProcessEditor" class="content" src="../ProcessEditor/ProcessEditor.html"></iframe>')[0]
  );
});

// when the arrangement changed, refresh references (reference pattern: debounced)
let stateChangedTimeout;
myLayout.on('stateChanged', function () {
  if (stateChangedTimeout) clearTimeout(stateChangedTimeout);
  stateChangedTimeout = setTimeout(function () {
    GraficEditor = document.getElementById('GraficEditor');
    Properties = document.getElementById('Properties');
    ControlProperties = document.getElementById('ControlProperties');
    ScriptEditor = document.getElementById('ScriptEditor');
    window.parent.ipcRenderer.send('saveWindowSize');
  }, 10);
});

myLayout.init();

// tab clicks switch the ribbon to the pane's tab
document.addEventListener('mousedown', function (e) {
  var tab = e.target && e.target.closest ? e.target.closest('.lm_tab') : null;
  if (!tab) return;
  var map = { 'Pages': 'pages', 'UI Editor': 'ui', 'Script Editor': 'script', 'Schematic': 'schematic' };
  var key = map[(tab.textContent || '').trim()];
  if (key && window.parent.menuPaneFocus) window.parent.menuPaneFocus(key);
}, true);

window.addEventListener('resize', function () {
  myLayout.updateSize();
});

// refresh the hidden-tab CodeMirror instances when a tab becomes visible again
function addTabEventlistener() {
  if (document.getElementById('GraficEditor')) {
    GraficEditor = document.getElementById('GraficEditor');
    var gfx = GraficEditor.contentWindow;
    if (gfx && typeof gfx.startView === 'function') gfx.startView();
  }
  ['ScriptEditor', 'ProcessEditor'].forEach(function (id) {
    var f = document.getElementById(id);
    if (f && f.contentWindow && typeof f.contentWindow.refreshEditor === 'function') {
      try { f.contentWindow.refreshEditor(); } catch (e) { }
    }
  });
}
