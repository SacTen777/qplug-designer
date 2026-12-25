// FileManagement.js – project store (top window). Everything else reads/writes through here.
var Project = null;
var selectedKeys = [];          // ['gfx:<idx>' | 'ctrl:<name>']
var suppressSnapshot = false;   // set while undo/redo restores a snapshot

// ---------- default project ----------
function defaultProject() {
  return {
    info: {
      Name: 'My Plugin', Version: '1.0', BuildVersion: '1.0.0.0', Id: '',
      Description: '', ShowDebug: false, Author: '', Manufacturer: '', Model: '',
      IsManaged: false, Type: '', ExcludeLicense: false, Width: 300, Height: 200
    },
    prettyName: '',            // GetPrettyName(props) – empty = PluginInfo.Name
    color: '#666666',          // GetColor(props) – plugin block color in the schematic
    pages: [{ Name: 'Page 1' }],
    activePage: 'Page 1',
    controls: [],
    properties: [],
    layout: {},
    graphics: [],
    layerOrder: [],
    pins: [],                  // GetPins: [{ Name, Direction:'input'|'output', Domain:''|'serial' }]
    components: [],            // GetComponents: [{ Name, Type, Props:'key=value' lines }]
    wiringText: '',            // GetWiring: one wire per line "source -> dest1, dest2"
    rectifyCode: '',           // RectifyProperties body (Lua)
    preludeCode: '',           // legacy (merged into designTimeCode on load)
    propertyCtrlCode: '',      // legacy (merged into designTimeCode on load)
    designTimeCode: '',        // design-time Lua from the Script Editor tab "Design Time" (helpers, SnapshotSelect, UI generator overrides)
    snapshots: [],             // named plugin states: [{ id, name, state }]  (state = design state or null)
    activeSnapshot: null,      // id of the snapshot being edited (null = the default state is being edited)
    defaultState: null,        // stored default state while a snapshot is active
    layoutState: null,
    scripts: [{ name: 'main.lua', code: '' }],
    scriptOrder: ['main.lua'],   // export order of the scripts (names)
    process: { nodes: [], links: [] }   // Process Editor graph (embedded components + wiring)
  };
}

// ---------- load / save ----------
// old designer values -> Q-SYS vocabulary (keeps old projects exportable)
function migrateAlign(v) {
  if (!v) return v;
  const s = String(v).toLowerCase();
  if (s === 'left') return 'Left';
  if (s === 'right') return 'Right';
  if (s === 'center') return 'Center';
  if (s === 'top') return 'Top';
  if (s === 'bottom') return 'Bottom';
  return v;
}
function migrateButtonStyle(v) {
  if (v === 'State') return 'Toggle';
  if (v === 'Pulse') return 'Trigger';
  return v;
}
function migrateTextBoxStyle(v) {
  if (v === 'Boxed' || v === 'Underline') return 'Normal';
  return v;
}
function migrateIndicatorType(v) {
  if (v === 'Button') return 'Led';
  if (v === 'Custom') return 'Status';
  return v;
}

// RFC 4122 style GUID – Q-SYS Designer keys plugins by PluginInfo.Id: two plugins
// with the same (e.g. empty) Id collide and only one of them is listed.
function newGuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

// ---------- design state (everything Q-SYS rebuilds from the properties) ----------
// A snapshot stores exactly these fields — they feed the props-driven reserved
// functions GetControls / GetControlLayout / GetPages / GetPins / GetComponents /
// GetWiring / GetPrettyName / GetColor.
var STATE_FIELDS = ['prettyName', 'color', 'pages', 'activePage', 'controls', 'layout',
  'graphics', 'layerOrder', 'pins', 'components', 'wiringText', 'process'];

function cloneJson(o) { return JSON.parse(JSON.stringify(o === undefined ? null : o)); }

// normalise the design-state fields of p (fills defaults) -> fresh state object
function normalizeStateFields(p) {
  p = p || {};
  const pages = Array.isArray(p.pages) && p.pages.length
    ? p.pages.map(x => ({ Name: String(x.Name || 'Page') }))
    : [{ Name: 'Page 1' }];
  const firstPage = pages[0].Name;
  const layout = {};
  Object.keys(p.layout || {}).forEach(name => {
    const l = Object.assign({}, p.layout[name]);
    if (!l.Page) l.Page = firstPage;
    if (l.ButtonStyle) l.ButtonStyle = migrateButtonStyle(l.ButtonStyle);
    if (l.TextBoxStyle) l.TextBoxStyle = migrateTextBoxStyle(l.TextBoxStyle);
    if (l.IndicatorType) l.IndicatorType = migrateIndicatorType(l.IndicatorType);
    if (l.HTextAlign) l.HTextAlign = migrateAlign(l.HTextAlign);
    if (l.VTextAlign) l.VTextAlign = migrateAlign(l.VTextAlign);
    layout[name] = l;
  });
  const graphics = (Array.isArray(p.graphics) ? p.graphics : []).map(g => {
    const g2 = Object.assign({}, g, (g.Alignment && !g.HTextAlign) ? { HTextAlign: g.Alignment } : {});
    if (!g2.Page) g2.Page = firstPage;
    if (g2.Type === 'Label' && g2.TextColor && !g2.Color) { g2.Color = g2.TextColor; delete g2.TextColor; }
    if (g2.HTextAlign) g2.HTextAlign = migrateAlign(g2.HTextAlign);
    if (g2.VTextAlign) g2.VTextAlign = migrateAlign(g2.VTextAlign);
    return g2;
  });
  const controls = (Array.isArray(p.controls) ? p.controls : []).map(c => {
    const c2 = Object.assign({}, c);
    if (c2.ButtonType) c2.ButtonType = migrateButtonStyle(c2.ButtonType);
    if (c2.IndicatorType) c2.IndicatorType = migrateIndicatorType(c2.IndicatorType);
    return c2;
  });
  return {
    prettyName: p.prettyName || '',
    color: p.color || '#666666',
    pages: pages,
    activePage: pages.some(x => x.Name === p.activePage) ? p.activePage : firstPage,
    controls: controls,
    layout: layout,
    graphics: graphics,
    layerOrder: Array.isArray(p.layerOrder) ? p.layerOrder.slice() : [],
    pins: cloneJson(Array.isArray(p.pins) ? p.pins : []),
    components: cloneJson(Array.isArray(p.components) ? p.components : []),
    wiringText: p.wiringText || '',
    process: {
      nodes: cloneJson(Array.isArray(p.process && p.process.nodes) ? p.process.nodes : []),
      links: cloneJson(Array.isArray(p.process && p.process.links) ? p.process.links : [])
    }
  };
}

function normalizeProject(p) {
  p = p || {};
  const info = Object.assign({
    Name: 'My Plugin', Version: '1.0', BuildVersion: '1.0.0.0', Id: '',
    Description: '', ShowDebug: false, Author: '', Manufacturer: '', Model: '',
    IsManaged: false, Type: '', ExcludeLicense: false, Width: 300, Height: 200
  }, p.info || {});
  if (!info.Id || !String(info.Id).trim()) info.Id = newGuid();
  const properties = (Array.isArray(p.properties) ? p.properties : []).map(pr => {
    const pr2 = Object.assign({}, pr);
    if (pr2.Type === 'text') pr2.Type = 'string';
    if (pr2.Type === 'number') pr2.Type = 'double';
    return pr2;
  });
  const scripts = (Array.isArray(p.scripts) && p.scripts.length)
    ? p.scripts.map(s => ({ name: s.name || 'script.lua', code: s.code || '' }))
    : (p.runtime ? [{ name: 'main.lua', code: p.runtime }] : [{ name: 'main.lua', code: '' }]);
  const st = normalizeStateFields(p);
  // named snapshots (the default state lives in the live fields / defaultState)
  const snaps = [];
  (Array.isArray(p.snapshots) ? p.snapshots : []).forEach((s, i) => {
    if (!s || typeof s !== 'object') return;
    const name = uniqueSnapshotName(s.name || ('Snapshot ' + (i + 1)), snaps, null);
    if (!name) return;
    const id = s.id ? String(s.id) : ('s_' + i + '_' + Date.now().toString(36));
    if (snaps.some(x => x.id === id)) return;
    const state = (s.state && typeof s.state === 'object') ? normalizeStateFields(s.state) : null;
    snaps.push({ id: id, name: name, state: state });
  });
  // invariant: activeSnapshot is only valid when defaultState exists (else the
  // live fields are the default state and the marker is dropped)
  const active = (typeof p.activeSnapshot === 'string' && p.activeSnapshot && p.defaultState &&
                  snaps.some(s => s.id === p.activeSnapshot)) ? p.activeSnapshot : null;
  const defaultState = active ? normalizeStateFields(p.defaultState) : null;
  // Design Time: the Script Editor's single design-time code block. Old projects kept
  // two separate fields — "Preload Code" (preludeCode, top-level helpers) and
  // "Property Ctrl" (propertyCtrlCode, SnapshotSelect + generator overrides). Merge
  // them here: Preload first, then Property Ctrl. Even older projects stored just the
  // BODY of SnapshotSelect(props) in snapshotSelectCode — wrap it into a function.
  let designTimeCode;
  if (p.designTimeCode != null) {
    designTimeCode = String(p.designTimeCode);
  } else {
    const dtParts = [];
    if (p.preludeCode && String(p.preludeCode).trim()) dtParts.push(String(p.preludeCode).replace(/\s+$/, ''));
    let propCtrlCode = (p.propertyCtrlCode == null) ? '' : String(p.propertyCtrlCode);
    if (p.propertyCtrlCode == null && p.snapshotSelectCode && String(p.snapshotSelectCode).trim()) {
      const bodyLines = String(p.snapshotSelectCode).replace(/\s+$/, '').split(/\r?\n/);
      const lastCode = bodyLines.slice().reverse().find(l => l.trim() && !/^\s*--/.test(l)) || '';
      if (!/^\s*return\b/.test(lastCode)) bodyLines.push('  return "Default"');
      propCtrlCode = 'function SnapshotSelect(props)\n' + bodyLines.join('\n') + '\nend';
    }
    if (propCtrlCode.trim()) dtParts.push(propCtrlCode.replace(/\s+$/, ''));
    designTimeCode = dtParts.join('\n\n');
  }
  return {
    info: info,
    prettyName: st.prettyName,
    color: st.color,
    pages: st.pages,
    activePage: st.activePage,
    controls: st.controls,
    properties: properties,
    layout: st.layout,
    graphics: st.graphics,
    layerOrder: st.layerOrder,
    pins: st.pins,
    components: st.components,
    wiringText: st.wiringText,
    rectifyCode: p.rectifyCode || '',
    designTimeCode: designTimeCode,
    snapshots: snaps,
    activeSnapshot: active,
    defaultState: defaultState,
    layoutState: p.layoutState || null,
    runtime: p.runtime || '',
    scripts: scripts,
    scriptOrder: normalizeScriptOrder(scripts, p.scriptOrder),
    process: st.process
  };
}

// unique snapshot name: trims, refuses "Default", appends " 2", " 3" … on duplicates
function uniqueSnapshotName(base, list, skipId) {
  const taken = {};
  (list || []).forEach(s => {
    if (skipId && s.id === skipId) return;
    taken[String(s.name || '').trim().toLowerCase()] = 1;
  });
  let n = String(base == null ? '' : base).trim();
  if (!n || n.toLowerCase() === 'default') n = 'Snapshot';
  let out = n, i = 2;
  while (taken[out.toLowerCase()]) out = n + ' ' + (i++);
  return out;
}

// Project.scriptOrder = export order (array of script names). Missing / unknown
// names are dropped, new scripts are appended at the end.
function normalizeScriptOrder(scripts, order) {
  const names = (scripts || []).map(s => s.name);
  const out = [];
  (Array.isArray(order) ? order : []).forEach(n => { if (names.indexOf(n) >= 0 && out.indexOf(n) < 0) out.push(n); });
  names.forEach(n => { if (out.indexOf(n) < 0) out.push(n); });
  return out;
}

function getProject() {
  commitActiveSnapshot();   // the live fields are the working copy of the active state
  removeAsterisk();
  return Project;
}

function setProject(json) {
  try {
    Project = normalizeProject(typeof json === 'string' ? JSON.parse(json) : json);
  } catch (e) {
    console.error('setProject:', e);
    Project = normalizeProject(null);
  }
  // opening a project always shows its FIRST page — not the page that happened to be
  // active when it was saved
  if (Project.pages && Project.pages.length) Project.activePage = Project.pages[0].Name;
  selectedKeys = [];
  processSelection = [];
  projectTouched = false;
  // a loaded project starts a fresh undo history (baseline = the loaded state)
  resetUndoHistory();
  // a project may carry its own window arrangement -> let the host apply it
  // (if it differs, the host reloads and every window initialises itself)
  const mw = MW();
  if (mw && typeof mw.applyProjectLayout === 'function' && mw.applyProjectLayout()) return;
  window.__projectGen = (window.__projectGen || 0) + 1;   // viewers re-fit their view
  broadcast('projectChanged');
  broadcast('selectionChanged');
}

// the GoldenLayout host reports its arrangement -> keep it in the project
window.addEventListener('message', function (event) {
  if (event.origin !== window.location.origin) return;
  if (event.data.id === 'layout') {
    Project.layoutState = event.data.data;
    if (projectTouched) markDirty();
  }
});

function clearWorkspace() {
  setProject(normalizeProject(null));
}

// ---------- Snapshots (named plugin states) ----------
// The live fields (STATE_FIELDS) are the working copy of the state being edited:
// the default state (activeSnapshot = null) or the active snapshot. The default
// state is kept in defaultState while a snapshot is active, so switching never
// loses work. commitActiveSnapshot() writes the working copy into the active slot.
function stateFieldsFromProject(p) {
  const out = {};
  STATE_FIELDS.forEach(function (k) { out[k] = cloneJson(p[k] === undefined ? null : p[k]); });
  return out;
}

function applyStateFields(st) {
  STATE_FIELDS.forEach(function (k) { Project[k] = cloneJson(st[k]); });
}

function getSnapshot(id) {
  if (!id) return null;
  return (Project.snapshots || []).find(function (s) { return s.id === id; }) || null;
}

function commitActiveSnapshot() {
  if (!Project || !Project.activeSnapshot) return;
  const s = getSnapshot(Project.activeSnapshot);
  if (!s) { Project.activeSnapshot = null; Project.defaultState = null; return; }
  s.state = stateFieldsFromProject(Project);
}

function addSnapshot(name) {
  const snaps = Project.snapshots || (Project.snapshots = []);
  const id = 's_' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);
  const entry = { id: id, name: uniqueSnapshotName(name || ('Snapshot ' + (snaps.length + 1)), snaps, null), state: null };
  snaps.push(entry);
  saveWorkSteps();
  broadcast('projectChanged');
  return id;
}

function renameSnapshot(id, name) {
  const s = getSnapshot(id);
  if (!s) return;
  const n = uniqueSnapshotName(name, Project.snapshots, id);
  if (!n || n === s.name) return;
  s.name = n;
  saveWorkSteps();
  broadcast('projectChanged');
}

// Save: store the current working state into this snapshot slot
function saveSnapshot(id) {
  const s = getSnapshot(id);
  if (!s) return;
  s.state = stateFieldsFromProject(Project);
  saveWorkSteps();
  broadcast('projectChanged');
}

// Clear: empty the slot (the active snapshot falls back to the default state)
function clearSnapshot(id) {
  const s = getSnapshot(id);
  if (!s) return;
  if (Project.activeSnapshot === id) activateSnapshot(null);
  s.state = null;
  saveWorkSteps();
  broadcast('projectChanged');
}

function removeSnapshot(id) {
  const s = getSnapshot(id);
  if (!s) return;
  if (Project.activeSnapshot === id) activateSnapshot(null);
  Project.snapshots = (Project.snapshots || []).filter(function (x) { return x.id !== id; });
  saveWorkSteps();
  broadcast('projectChanged');
}

// Activate: switch the editor to a snapshot (null = default state). The state we
// leave is committed automatically, so nothing is lost. Undo covers the switch.
function activateSnapshot(id) {
  if (id === 'default') id = null;
  id = id || null;
  const cur = Project.activeSnapshot || null;
  if (cur === id) return;
  if (id && !getSnapshot(id)) return;
  commitActiveSnapshot();
  if (!id) {
    const def = Project.defaultState || stateFieldsFromProject(Project);
    applyStateFields(def);
    Project.defaultState = null;
    Project.activeSnapshot = null;
  } else {
    if (!cur) Project.defaultState = stateFieldsFromProject(Project);
    const s = getSnapshot(id);
    applyStateFields(s.state || Project.defaultState || stateFieldsFromProject(Project));
    Project.activeSnapshot = id;
  }
  // keep selection consistent with the new state
  selectedKeys = selectedKeys.filter(function (k) { return elementByKey(k); });
  var ids = {};
  ((Project.process && Project.process.nodes) || []).forEach(function (n) { ids[String(n.id)] = true; });
  processSelection = processSelection.filter(function (x) { return ids[String(x)]; });
  window.__projectGen = (window.__projectGen || 0) + 1;   // UI Editor re-fits the view
  saveWorkSteps();
  broadcast('projectChanged');
  broadcast('selectionChanged');
}

// opens the Script Editor tab with the design-time Lua (helpers, SnapshotSelect, generator overrides)
function openDesignTimeTab() {
  if (typeof menuPaneFocus === 'function') menuPaneFocus('script');
  const se = (typeof SCRIPTS === 'function') ? SCRIPTS() : null;
  if (se && typeof se.showDesignTimeTab === 'function') se.showDesignTimeTab();
}

// ---------- dirty flag ----------
var projectTouched = false;

function markDirty() {
  projectTouched = true;
  ipcRenderer.send('DOMChanges');
  addAsterisk();
}

// ---------- selection (shared between the panes) ----------
var processSelection = [];      // node ids selected in the Process Editor
var selectedIndex = null;       // array element (1-based) picked in the UI Editor, null = whole control

function setSelected(keys, index) {
  selectedKeys = Array.isArray(keys) ? keys.filter(Boolean) : [];
  selectedIndex = (index && +index > 0) ? +index : null;
  if (selectedKeys.length) processSelection = [];
  // pass the keys so module windows can apply them (the editor rebuilds its
  // "selected01" classes from this)
  broadcast('selectionChanged', [selectedKeys.slice()]);
}

function setProcessSelection(ids) {
  processSelection = Array.isArray(ids) ? ids.slice() : [];
  if (processSelection.length) selectedKeys = [];
  broadcast('selectionChanged');
}

function primaryKey() { return selectedKeys.length ? selectedKeys[selectedKeys.length - 1] : null; }

function elementByKey(key) {
  if (!key) return null;
  const idx = key.indexOf(':');
  if (idx < 0) return null;
  const kind = key.slice(0, idx), k = key.slice(idx + 1);
  if (kind === 'gfx') return Project.graphics[+k] ? { kind: 'gfx', item: Project.graphics[+k], index: +k } : null;
  const l = Project.layout[k];
  const c = Project.controls.find(x => x.Name === k);
  if (l || c) return { kind: 'ctrl', item: l || {}, ctrl: c, name: k };
  return null;
}

// ---------- cascade offset for new elements ----------
function cascadeOffset() {
  const n = Project.controls.length + Project.graphics.length;
  return (n % 10) * 12;
}

// ---------- names ----------
function uniqueName(base) {
  let n = base, i = 2;
  const names = () => new Set(Project.controls.map(c => c.Name).concat(Object.keys(Project.layout)));
  while (names().has(n)) n = base + '_' + (i++);
  return n;
}

function uniqueNameForRename(v, old) {
  if (!v) return old;
  const taken = Project.controls.filter(c => c.Name !== old).map(c => c.Name);
  if (!taken.includes(v)) return v;
  let i = 2, n = v;
  while (taken.includes(n)) n = v + '_' + (i++);
  return n;
}

// ---------- controls ----------
const CONTROL_STYLES = {
  Button: 'Button', Text: 'Text', Indicator: 'Indicator',
  Knob: 'Knob', Fader: 'Fader', Label: 'Label'
};

// Q-SYS style defaults for NEW elements: the Properties pane shows real values
// right away (instead of empty fields) and the exported layout matches the
// preview. Colours = the preview's default look, font = Q-SYS default Roboto 12.
// StrokeColor #696969 = Q-SYS's default outline colour, TextColor is left unset
// (Q-SYS picks white/black by contrast; a fixed white made button text vanish
// on the white "off" state).
const CONTROL_STYLE_BASE = {
  Font: 'Roboto', FontStyle: 'Regular', FontSize: 12,
  HTextAlign: 'Center', VTextAlign: 'Center',
  Margin: 0, Padding: 1,
  StrokeWidth: 1, StrokeColor: '#696969'
};

const CONTROL_STYLE_DEFAULTS = {
  Button:    { Color: '#ffffff', CornerRadius: 3, ButtonVisualStyle: 'Gloss' },
  Text:      { Color: '#b4b4b4', TextBoxStyle: 'Normal' },
  Knob:      { Color: '#b4b4b4' },
  Fader:     { Color: '#b4b4b4' },
  Indicator: { Color: '#ff2323' },   // Q-SYS default LED colour (measured in Q-SYS Designer)
  Label:     { Color: '#b4b4b4', IsReadOnly: true, TextBoxStyle: 'Normal' }
};

// default size of a newly added control (Knob = Q-SYS-like 36 × 36)
const CONTROL_DEFAULT_SIZES = { Button: [70, 24], Knob: [36, 36] };
function controlDefaultSize(type) {
  const s = CONTROL_DEFAULT_SIZES[type] || [100, 24];
  return [s[0], s[1]];
}

const GRAPHIC_STYLE_DEFAULTS = {
  Label: {
    Color: '#000000', Font: 'Roboto', FontSize: 12, FontStyle: 'Regular',
    HTextAlign: 'Center', VTextAlign: 'Center',
    StrokeWidth: 0, StrokeColor: '#696969', CornerRadius: 0, Margin: 0, Padding: 1
  },
  Text: {
    Color: '#000000', TextFontStyle: 'Roboto', TextSize: 12, FontStyle: 'Regular',
    HTextAlign: 'Left', VTextAlign: 'Center'
  },
  GroupBox: {
    Color: '#000000', Font: 'Roboto', FontSize: 12, FontStyle: 'Regular',
    HTextAlign: 'Left', VTextAlign: 'Top',
    StrokeWidth: 1, StrokeColor: '#696969', CornerRadius: 4, Margin: 0, Padding: 1
  },
  Header: {
    Color: '#000000', Font: 'Roboto', FontSize: 14, FontStyle: 'Bold',
    HTextAlign: 'Left', VTextAlign: 'Center'
  },
  Rectangle: { Color: '#b4b4b4', StrokeColor: '#696969', StrokeWidth: 1, CornerRadius: 0 }
};

function addControl(type, count, pos) {
  const c = { Name: uniqueName(type), ControlType: type, Count: Math.max(1, parseInt(count) || 1) };
  if (type === 'Button') c.ButtonType = 'Trigger';
  if (type === 'Knob' || type === 'Fader') { c.ControlUnit = 'Float'; c.Min = 0; c.Max = 100; }
  if (type === 'Indicator') c.IndicatorType = 'Led';
  Project.controls.push(c);
  const layout = Object.assign({
    PrettyName: 'General~' + c.Name,
    Style: CONTROL_STYLES[type] || 'Text',
    Page: Project.activePage,
    Position: pos || [10 + cascadeOffset(), 10 + cascadeOffset()],
    Size: controlDefaultSize(type)
  }, CONTROL_STYLE_BASE, CONTROL_STYLE_DEFAULTS[type] || {});
  if (type === 'Button') layout.ButtonStyle = c.ButtonType;
  Project.layout[c.Name] = layout;
  Project.layerOrder.push('ctrl:' + c.Name);
  setSelected(['ctrl:' + c.Name]);
  saveWorkSteps();
  broadcast('projectChanged');
  return c.Name;
}

function removeControl(name) {
  const i = Project.controls.findIndex(c => c.Name === name);
  if (i < 0) return;
  Project.controls.splice(i, 1);
  delete Project.layout[name];
  Project.layerOrder = Project.layerOrder.filter(k => k !== 'ctrl:' + name);
  selectedKeys = selectedKeys.filter(k => k !== 'ctrl:' + name);
  saveWorkSteps();
  broadcast('projectChanged');
  broadcast('selectionChanged');
}

function renameControl(oldName, newName) {
  const c = Project.controls.find(x => x.Name === oldName);
  const nn = uniqueNameForRename((newName || '').trim(), oldName);
  if (!c || nn === oldName) return oldName;
  c.Name = nn;
  Project.layout[nn] = Project.layout[oldName];
  delete Project.layout[oldName];
  Project.layerOrder = Project.layerOrder.map(k => k === 'ctrl:' + oldName ? 'ctrl:' + nn : k);
  selectedKeys = selectedKeys.map(k => k === 'ctrl:' + oldName ? 'ctrl:' + nn : k);
  saveWorkSteps();
  broadcast('projectChanged');
  broadcast('selectionChanged');
  return nn;
}

// generic layout field update (from Control Properties)
function setLayoutField(name, key, value) {
  const l = Project.layout[name];
  if (!l) return;
  if (value === null || value === undefined || value === '') delete l[key];
  else l[key] = value;
  saveWorkSteps();
  broadcast('projectChanged');
}

function setControlField(name, key, value) {
  const c = Project.controls.find(x => x.Name === name);
  if (!c) return;
  if (value === null || value === undefined || value === '') delete c[key];
  else c[key] = value;
  // No Stacking arrays: keep the per-element layouts in sync with a changed Count
  if (key === 'Count' && Project.layout[name] && Project.layout[name].Direction === 'none') syncNoStackingOverrides(name);
  saveWorkSteps();
  broadcast('projectChanged');
}

// ---------- array helpers ----------
function controlCount(name) {
  const c = Project.controls.find(x => x.Name === name);
  if (!c) return 1;
  if (c.CountSource === 'property') {
    const p = Project.properties.find(pp => pp.Name === c.CountProperty);
    return Math.max(1, Math.floor(p && p.Value || c.Count || 1));
  }
  return Math.max(1, Math.floor(c.Count) || 1);
}

function arrayRowH(l) {
  return (l.Size ? l.Size[1] : 24) + (l.Spacing != null ? l.Spacing : 3);
}
function arrayColW(l) {
  return (l.Size ? l.Size[0] : 100) + (l.Spacing != null ? l.Spacing : 3);
}

// ---------- array element layouts ("No Stacking" mode) ----------
// Direction: 'v' (default) | 'h' = Q-SYS stacks the array elements automatically;
// 'none' = No Stacking: every element gets its own layout override in
// layout.PageElements[page]["i"] (Q-SYS: layout["NAME i"]) that can be edited on its own.
function arrayElementOverride(name, idx, create) {
  const base = Project.layout[name];
  if (!base || !idx) return null;
  const page = Project.activePage;
  const pe = base.PageElements && base.PageElements[page];
  if (pe && pe[String(idx)]) return pe[String(idx)];
  if (!create) return null;
  const copy = Object.assign({}, base, { Page: page });
  ['PageElements', 'PageHidden', 'PageLayouts', 'ExtraPages', 'Direction', 'Spacing', 'Hidden', 'HideFrom'].forEach(k => delete copy[k]);
  base.PageElements = base.PageElements || {};
  base.PageElements[page] = base.PageElements[page] || {};
  base.PageElements[page][String(idx)] = copy;
  return copy;
}

// make sure every element of a No-Stacking array has its own override (new elements start
// below the last one so they are visible right away); removes overrides of dropped elements
function syncNoStackingOverrides(name) {
  const base = Project.layout[name];
  const c = Project.controls.find(x => x.Name === name);
  if (!base || !c || base.Direction !== 'none') return;
  const n = controlCount(name);
  const page = Project.activePage;
  const pe = (base.PageElements && base.PageElements[page]) || {};
  for (let i = 1; i <= n; i++) {
    if (pe[String(i)]) continue;
    const ov = arrayElementOverride(name, i, true);
    let prev = null;
    for (let k = i - 1; k >= 1; k--) { if (pe[String(k)]) { prev = pe[String(k)]; break; } }
    if (prev) {
      const pos = prev.Position || base.Position || [0, 0];
      const sz = (prev.Size || base.Size || [100, 24]);
      ov.Position = [pos[0], pos[1] + sz[1] + 3];
    }
  }
  if (base.PageElements && base.PageElements[page]) {
    Object.keys(base.PageElements[page]).forEach(k => {
      if ((+k) > n) delete base.PageElements[page][k];
    });
    if (!Object.keys(base.PageElements[page]).length) delete base.PageElements[page];
    if (!Object.keys(base.PageElements).length) delete base.PageElements;
  }
}

// switch an array control to "No Stacking": fixed count (property-driven counts need stacking),
// every element gets its own layout starting at the position it had in the stacked view
function toNoStacking(name) {
  const base = Project.layout[name];
  const c = Project.controls.find(x => x.Name === name);
  if (!base || !c) return;
  const prevDir = base.Direction === 'h' ? 'h' : 'v';
  if (c.CountSource === 'property' && c.CountProperty) c.Count = controlCount(name);
  c.CountSource = 'fixed';
  delete c.CountProperty;
  c.Count = Math.max(1, Math.floor(c.Count) || 1);
  const page = Project.activePage;
  base.PageElements = base.PageElements || {};
  const pe = base.PageElements[page] = base.PageElements[page] || {};
  const stepX = arrayColW(base), stepY = arrayRowH(base);
  for (let i = 1; i <= c.Count; i++) {
    if (pe[String(i)]) continue;
    const copy = Object.assign({}, base, { Page: page });
    ['PageElements', 'PageHidden', 'PageLayouts', 'ExtraPages', 'Direction', 'Spacing', 'Hidden', 'HideFrom'].forEach(k => delete copy[k]);
    copy.Position = [
      base.Position[0] + (prevDir === 'h' ? (i - 1) * stepX : 0),
      base.Position[1] + (prevDir === 'v' ? (i - 1) * stepY : 0)
    ];
    pe[String(i)] = copy;
  }
  base.Direction = 'none';
  delete base.Spacing;
}

// back to stacking ('v' | 'h'): per-element layouts are dropped; the stacked layout starts
// at the position/size of element 1 if it had its own layout
function toStacking(name, dir) {
  const base = Project.layout[name];
  if (!base) return;
  const pe = base.PageElements && base.PageElements[Project.activePage];
  if (pe && pe['1']) {
    if (pe['1'].Position) base.Position = pe['1'].Position.slice();
    if (pe['1'].Size) base.Size = pe['1'].Size.slice();
  }
  delete base.PageElements;
  base.Direction = dir === 'h' ? 'h' : 'v';
}

// ---------- graphics ----------
const GRAPHIC_DEFAULTS = {
  GroupBox: { Text: 'Group', Size: [260, 90] },
  Label: { Text: 'Label', Size: [120, 20] },
  Text: { Text: 'Text', Size: [160, 28] },
  Header: { Text: 'Header', Size: [200, 24] },
  Rectangle: { Size: [120, 60] }
};

function addGraphic(type, opts) {
  opts = opts || {};
  const d = GRAPHIC_DEFAULTS[type] || { Size: [120, 40] };
  const g = Object.assign({
    Type: type,
    Text: d.Text,
    Page: Project.activePage,
    Position: opts.Position || [10 + cascadeOffset(), 10 + cascadeOffset()],
    Size: (d.Size || [120, 40]).slice()
  }, GRAPHIC_STYLE_DEFAULTS[type] || {});
  Project.graphics.push(g);
  Project.layerOrder.push('gfx:' + (Project.graphics.length - 1));
  setSelected(['gfx:' + (Project.graphics.length - 1)]);
  saveWorkSteps();
  broadcast('projectChanged');
  return Project.graphics.length - 1;
}

function addImageGraphic(base64, ext, pos, size) {
  ext = (ext || 'png').toLowerCase();
  const mime = ext === 'svg' ? 'svg+xml' : (ext === 'jpg' ? 'jpeg' : ext);
  const g = {
    Type: ext === 'svg' ? 'Svg' : 'Image',
    ImageType: ext,
    Base64: base64,
    Page: Project.activePage,
    Position: pos || [10 + cascadeOffset(), 10 + cascadeOffset()],
    Size: size || [120, 80]
  };
  Project.graphics.push(g);
  const idx = Project.graphics.length - 1;
  Project.layerOrder.push('gfx:' + idx);
  setSelected(['gfx:' + idx]);
  // adopt the natural image size (capped) – unless the caller passed an explicit size
  if (!size) {
    const img = new Image();
    img.onload = () => {
      const max = 300;
      const s = Math.min(1, max / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      g.Size = [Math.max(10, Math.round((img.naturalWidth || 120) * s)), Math.max(10, Math.round((img.naturalHeight || 80) * s))];
      broadcast('projectChanged');
    };
    img.src = 'data:image/' + mime + ';base64,' + base64;
  }
  saveWorkSteps();
  broadcast('projectChanged');
  return idx;
}

function removeGraphic(index) {
  if (!Project.graphics[index]) return;
  Project.graphics.splice(index, 1);
  // remap gfx indices in layerOrder
  Project.layerOrder = Project.layerOrder
    .filter(k => k !== 'gfx:' + index)
    .map(k => k.startsWith('gfx:') ? 'gfx:' + (Math.max(0, parseInt(k.slice(4)) - (parseInt(k.slice(4)) > index ? 1 : 0))) : k);
  selectedKeys = selectedKeys.filter(k => k !== 'gfx:' + index)
    .map(k => k.startsWith('gfx:') && parseInt(k.slice(4)) > index ? 'gfx:' + (parseInt(k.slice(4)) - 1) : k);
  saveWorkSteps();
  broadcast('projectChanged');
  broadcast('selectionChanged');
}

function updateGraphicText(index, text) {
  const g = Project.graphics[index];
  if (!g) return;
  g.Text = text;
  saveWorkSteps();
  broadcast('projectChanged');
}

function setGraphicField(index, key, value) {
  const g = Project.graphics[index];
  if (!g) return;
  if (value === null || value === undefined || value === '') delete g[key];
  else g[key] = value;
  saveWorkSteps();
  broadcast('projectChanged');
}

// ---------- layer order (drag in the Layers pane) ----------
function setLayerOrder(list) {
  Project.layerOrder = Array.isArray(list) ? list : [];
  saveWorkSteps();
  broadcast('projectChanged');
}

// show / hide an element (Layers eye button). Hidden controls are exported with
// Style = "None" (Q-SYS keeps the control + pins but does not draw it), hidden
// graphics are left out of the export.
function setElementInvisible(key, invisible) {
  if (String(key).indexOf('gfx:') === 0) {
    const g = Project.graphics[parseInt(key.slice(4))];
    if (!g) return;
    if (invisible) g.Invisible = true; else delete g.Invisible;
  } else {
    const l = Project.layout[String(key).slice(5)];
    if (!l) return;
    if (invisible) l.Invisible = true; else delete l.Invisible;
  }
  saveWorkSteps();
  broadcast('projectChanged');
}

// ---------- UI Editor clipboard (copy / cut / paste / duplicate) ----------
var uiClipboard = [];      // [{ kind:'ctrl', ctrl:{…}, layout:{…} } | { kind:'gfx', gfx:{…} }]
var uiPasteCount = 0;      // each paste of the same clipboard shifts a bit further

function copySelection() {
  const keys = selectedKeys.slice();
  const items = [];
  keys.forEach(k => {
    if (k.startsWith('ctrl:')) {
      const name = k.slice(5);
      const c = Project.controls.find(x => x.Name === name);
      if (!c) return;
      items.push({ kind: 'ctrl', ctrl: cloneJson(c), layout: cloneJson(Project.layout[name] || {}) });
    } else if (k.startsWith('gfx:')) {
      const g = Project.graphics[+k.slice(4)];
      if (!g) return;
      items.push({ kind: 'gfx', gfx: cloneJson(g) });
    }
  });
  if (items.length) {
    uiClipboard = items;
    uiPasteCount = 0;
  }
  return items.length;
}

// removes the selected elements (graphics from high index to low – indices shift on splice)
function removeSelected() {
  const keys = selectedKeys.slice();
  if (!keys.length) return 0;
  const gfxIdx = keys.filter(k => k.startsWith('gfx:')).map(k => parseInt(k.slice(4))).sort((a, b) => b - a);
  gfxIdx.forEach(i => removeGraphic(i));
  keys.filter(k => k.startsWith('ctrl:')).forEach(k => removeControl(k.slice(5)));
  return keys.length;
}

function cutSelection() {
  const n = copySelection();
  if (n) removeSelected();
  return n;
}

function pasteClipboard() {
  if (!uiClipboard.length) return 0;
  uiPasteCount++;
  const off = 10 * uiPasteCount;
  const newKeys = [];
  uiClipboard.forEach(item => {
    if (item.kind === 'ctrl') {
      const c = cloneJson(item.ctrl);
      c.Name = uniqueName(c.Name);
      const l = cloneJson(item.layout || {});
      l.Page = Project.activePage;
      const pos = Array.isArray(l.Position) ? l.Position : [10, 10];
      l.Position = [pos[0] + off, pos[1] + off];
      if (!l.PrettyName) l.PrettyName = 'General~' + c.Name;
      Project.controls.push(c);
      Project.layout[c.Name] = l;
      Project.layerOrder.push('ctrl:' + c.Name);
      newKeys.push('ctrl:' + c.Name);
    } else if (item.kind === 'gfx') {
      const g = cloneJson(item.gfx);
      g.Page = Project.activePage;
      const pos = Array.isArray(g.Position) ? g.Position : [10, 10];
      g.Position = [pos[0] + off, pos[1] + off];
      Project.graphics.push(g);
      const idx = Project.graphics.length - 1;
      Project.layerOrder.push('gfx:' + idx);
      newKeys.push('gfx:' + idx);
    }
  });
  if (!newKeys.length) return 0;
  setSelected(newKeys);
  saveWorkSteps();
  broadcast('projectChanged');
  return newKeys.length;
}

function duplicateSelection() {
  if (!copySelection()) return 0;
  return pasteClipboard();
}

// ---------- plugin info ----------
function setInfo(field, value) {
  if (field === 'Width' || field === 'Height') value = Math.max(50, parseInt(value) || (field === 'Width' ? 400 : 300));
  else if (field === 'ShowDebug' || field === 'IsManaged' || field === 'ExcludeLicense') value = !!value;
  Project.info[field] = value;
  markDirty();
  saveWorkSteps();
  broadcast('projectChanged');
}

// ---------- plugin-level settings (design-time code, GetPrettyName / GetColor / RectifyProperties) ----------
function setPluginField(key, value) {
  // preludeCode / propertyCtrlCode = the old split tabs, they now write the merged code
  if (key === 'preludeCode' || key === 'propertyCtrlCode') key = 'designTimeCode';
  if (!['prettyName', 'color', 'rectifyCode', 'designTimeCode'].includes(key)) return;
  Project[key] = value == null ? '' : value;
  markDirty();
  saveWorkSteps();
  broadcast('projectChanged');
}

function addPin() {
  Project.pins.push({ Name: 'Pin ' + (Project.pins.length + 1), Direction: 'input', Domain: '' });
  saveWorkSteps();
  broadcast('projectChanged');
}

function setPinField(index, key, value) {
  const p = Project.pins[index];
  if (!p) return;
  if (value === null || value === undefined || value === '') delete p[key];
  else p[key] = value;
  saveWorkSteps();
  broadcast('projectChanged');
}

function removePin(index) {
  if (!Project.pins[index]) return;
  Project.pins.splice(index, 1);
  saveWorkSteps();
  broadcast('projectChanged');
}

// ---------- Process graph (embedded components + wiring) ----------
// project.process = { nodes: [...], links: [...] } – edited in the Process Editor
// (litegraph). components[] and wiringText are DERIVED from it for the export.
function processToComponents(process) {
  const out = [];
  ((process && process.nodes) || []).forEach(n => {
    if (n.kind !== 'comp') return;
    const props = Object.keys(n.props || {})
      .filter(k => n.props[k] !== '' && n.props[k] !== null && n.props[k] !== undefined)
      .map(k => k + '=' + n.props[k]).join('\n');
    out.push({ Name: n.name, Type: n.type, Props: props });
  });
  return out;
}

function processToWiring(process) {
  const byId = {};
  ((process && process.nodes) || []).forEach(n => { byId[n.id] = n; });
  const isAudio = n => n && (n.kind === 'comp' || (n.kind === 'pin' && n.domain !== 'serial'));
  // control pins of embedded components are wired as runtime Lua (see Export.js),
  // never as GetWiring audio wiring
  const isCtrlPin = (n, pin) => {
    if (!n || n.kind !== 'comp' || typeof controlWiringFind !== 'function') return false;
    return !!controlWiringFind(n.type, n.props || {}, pin);
  };
  const lines = [];
  ((process && process.links) || []).forEach(l => {
    const a = byId[l.from], b = byId[l.to];
    if (!a || !b) return;
    if (!isAudio(a) || !isAudio(b)) return;   // control / serial nodes are not part of GetWiring
    if (isCtrlPin(a, l.fromPin) || isCtrlPin(b, l.toPin)) return;   // control pins -> runtime Lua
    const src = a.kind === 'pin' ? a.name : (a.name + ' ' + l.fromPin);
    const dst = b.kind === 'pin' ? b.name : (b.name + ' ' + l.toPin);
    if (src && dst) lines.push(src + ' -> ' + dst);
  });
  return lines.join('\n');
}

function setProcess(process, silent) {
  Project.process = {
    nodes: Array.isArray(process && process.nodes) ? process.nodes : [],
    links: Array.isArray(process && process.links) ? process.links : []
  };
  Project.components = processToComponents(Project.process);
  Project.wiringText = processToWiring(Project.process);
  if (!silent) saveWorkSteps();   // silent = derived nodes only (no undo step, not dirty)
  broadcast('projectChanged');
}


// ---------- properties ----------
function addProperty(type) {
  let t = type || 'string';
  if (t === 'text') t = 'string'; // Q-SYS property types: string, integer, double, boolean, enum
  const p = { Name: uniqueName('Property'), Type: t, Value: '' };
  if (t === 'boolean') p.Value = false;
  if (t === 'integer' || t === 'double') { p.Value = 0; p.Min = 0; p.Max = 100; }
  if (t === 'enum') { p.Choices = ['Choice 1', 'Choice 2']; p.Value = 'Choice 1'; }
  Project.properties.push(p);
  saveWorkSteps();
  broadcast('projectChanged');
  return Project.properties.length - 1;
}

function setPropertyField(index, key, value) {
  const p = Project.properties[index];
  if (!p) return;
  const oldName = p.Name;
  if (key === 'Type') {
    p.Type = value;
    if (value === 'boolean') p.Value = false;
    else if (value === 'integer' || value === 'double') { p.Value = p.Min || 0; if (p.Min == null) { p.Min = 0; p.Max = 100; } }
    else if (value === 'enum') { if (!Array.isArray(p.Choices) || !p.Choices.length) p.Choices = ['Choice 1', 'Choice 2']; p.Value = p.Choices[0]; }
    else p.Value = '';
  } else if (key === 'Name') {
    p.Name = (value || '').trim() || 'Property';
    if (p.Name !== oldName) {
      // keep array-count references alive
      Project.controls.forEach(c => { if (c.CountProperty === oldName) c.CountProperty = p.Name; });
    }
  } else if (key === 'Value') {
    if (p.Type === 'boolean') p.Value = !!value;
    else if (p.Type === 'integer') p.Value = parseInt(value) || 0;
    else if (p.Type === 'double') p.Value = parseFloat(value) || 0;
    else p.Value = value;
  } else if (key === 'Min' || key === 'Max') {
    p[key] = (p.Type === 'double') ? (parseFloat(value) || 0) : (parseInt(value) || 0);
  } else if (key === 'Choices') {
    const arr = Array.isArray(value) ? value : String(value || '').split(',').map(s => s.trim()).filter(Boolean);
    p.Choices = arr.length ? arr : ['Choice 1'];
    if (p.Type === 'enum' && !p.Choices.includes(p.Value)) p.Value = p.Choices[0];
  } else {
    p[key] = value;
  }
  saveWorkSteps();
  broadcast('projectChanged');
}

function removeProperty(index) {
  if (!Project.properties[index]) return;
  const name = Project.properties[index].Name;
  Project.properties.splice(index, 1);
  Project.controls.forEach(c => { if (c.CountProperty === name) { delete c.CountProperty; c.CountSource = 'fixed'; } });
  saveWorkSteps();
  broadcast('projectChanged');
}

// ---------- scripts (Lua tabs) ----------
// Project.scripts order = tab order in the Script Editor.
// Project.scriptOrder (names) = export order, edited in the "Script Order" tab only.
function getScriptOrder() {
  const byName = {};
  Project.scripts.forEach(s => { byName[s.name] = s; });
  return normalizeScriptOrder(Project.scripts, Project.scriptOrder).map(n => byName[n]).filter(Boolean);
}

function addScript() {
  let name = 'script', i = 2;
  while (Project.scripts.some(s => s.name === name + '.lua')) name = 'script_' + (i++);
  Project.scripts.push({ name: name + '.lua', code: '' });
  Project.scriptOrder = normalizeScriptOrder(Project.scripts, Project.scriptOrder);   // new script = last in export order
  saveWorkSteps();
  broadcast('projectChanged');
  return Project.scripts.length - 1;
}

function renameScript(index, newName) {
  const s = Project.scripts[index];
  if (!s) return;
  let nn = (newName || '').trim();
  if (!nn) return;
  if (!nn.endsWith('.lua')) nn += '.lua';
  const base = nn.replace(/\.lua$/, '');
  let k = 2;
  while (Project.scripts.some((x, i2) => i2 !== index && x.name === nn)) nn = base + '_' + (k++) + '.lua';
  const old = s.name;
  s.name = nn;
  Project.scriptOrder = normalizeScriptOrder(Project.scripts, (Project.scriptOrder || []).map(n => n === old ? nn : n));
  saveWorkSteps();
  broadcast('projectChanged');
}

function removeScript(index) {
  if (Project.scripts.length <= 1) return false;
  Project.scripts.splice(index, 1);
  Project.scriptOrder = normalizeScriptOrder(Project.scripts, Project.scriptOrder);
  saveWorkSteps();
  broadcast('projectChanged');
  return true;
}

function setScriptCode(index, code) {
  const s = Project.scripts[index];
  if (!s || s.code === code) return;
  s.code = code;
  markDirty();
  saveWorkSteps();   // coalesced (300 ms) -> typing becomes one undo step
}

// tab strip drag: changes the tab order only (export order stays untouched)
function setScriptTabOrder(list) {
  Project.scripts = list;
  Project.scriptOrder = normalizeScriptOrder(Project.scripts, Project.scriptOrder);
  saveWorkSteps();
  broadcast('projectChanged');
}

// "Script Order" tab: sets the export order (names), tabs keep their order
function setScriptExportOrder(names) {
  Project.scriptOrder = normalizeScriptOrder(Project.scripts, names);
  saveWorkSteps();
  broadcast('projectChanged');
}

function setPageOrder(list) {
  Project.pages = Array.isArray(list) ? list : [];
  if (!Project.pages.some(p => p.Name === Project.activePage)) Project.activePage = Project.pages[0].Name;
  saveWorkSteps();
  broadcast('projectChanged');
}

// ---------- menu dispatch (native Electron menu + in-app Add tab) ----------
function menuAdd(kind, type) {
  const gfx = GFX();
  if (kind === 'control') addControl(type);
  else if (kind === 'graphic') {
    if (gfx && (type === 'Image' || type === 'Svg')) gfx.addImageDialog(type);
    else addGraphic(type);
  }
  else if (kind === 'property') addProperty(type);
  else if (kind === 'script') addScript();
  else if (kind === 'page') {
    if (type === 'new') addPage();
    else if (type === 'duplicate') duplicatePage(Project.activePage);
    else if (type === 'remove') removePage(Project.activePage);
  }
}

// ---------- pages ----------
function uniquePageName() {
  let i = 1, n;
  do { i++; n = 'Page ' + i; } while (Project.pages.some(p => p.Name === n));
  return n;
}

function addPage() {
  const n = uniquePageName();
  Project.pages.push({ Name: n });
  setActivePage(n);
  saveWorkSteps();
  broadcast('projectChanged');
  return n;
}

function duplicatePage(srcName) {
  const n = uniquePageName();
  Project.pages.push({ Name: n });
  // graphics can be duplicated 1:1; controls exist once per plugin and keep their page
  const copies = [];
  Project.graphics.forEach((g, i) => {
    if (g.Page === srcName) {
      copies.push(Object.assign({}, g, { Page: n }));
    }
  });
  Project.graphics = Project.graphics.concat(copies);
  copies.forEach((c, k) => Project.layerOrder.push('gfx:' + (Project.graphics.length - copies.length + k)));
  setActivePage(n);
  saveWorkSteps();
  broadcast('projectChanged');
  return n;
}

function removePage(name) {
  if (Project.pages.length <= 1) {
    showAlert('info', 'The last page cannot be removed.');
    return false;
  }
  const idx = Project.pages.findIndex(p => p.Name === name);
  if (idx < 0) return false;
  Project.pages.splice(idx, 1);
  const firstPage = Project.pages[0].Name;
  // graphics on that page are deleted (indices shift -> remap order/selection)
  const gfxIdx = Project.graphics.map((g, i) => g.Page === name ? i : -1).filter(i => i >= 0).sort((a, b) => b - a);
  gfxIdx.forEach(i => removeGraphicSilent(i));
  // layout entries (controls) are moved to the first remaining page
  Object.keys(Project.layout).forEach(k => { if (Project.layout[k].Page === name) Project.layout[k].Page = firstPage; });
  setActivePage(firstPage);
  saveWorkSteps();
  broadcast('projectChanged');
  broadcast('selectionChanged');
  return true;
}

// remove a graphic without broadcasting (used in a loop)
function removeGraphicSilent(index) {
  Project.graphics.splice(index, 1);
  Project.layerOrder = Project.layerOrder
    .filter(k => k !== 'gfx:' + index)
    .map(k => k.startsWith('gfx:') ? 'gfx:' + (Math.max(0, parseInt(k.slice(4)) - (parseInt(k.slice(4)) > index ? 1 : 0))) : k);
  selectedKeys = selectedKeys.filter(k => k !== 'gfx:' + index)
    .map(k => k.startsWith('gfx:') && parseInt(k.slice(4)) > index ? 'gfx:' + (parseInt(k.slice(4)) - 1) : k);
}

function renamePage(oldName, newName) {
  const nn = (newName || '').trim();
  if (!nn || nn === oldName) return oldName;
  if (Project.pages.some(p => p.Name === nn && p.Name !== oldName)) return oldName;
  Project.pages.forEach(p => { if (p.Name === oldName) p.Name = nn; });
  Object.keys(Project.layout).forEach(k => { if (Project.layout[k].Page === oldName) Project.layout[k].Page = nn; });
  Project.graphics.forEach(g => { if (g.Page === oldName) g.Page = nn; });
  if (Project.activePage === oldName) Project.activePage = nn;
  saveWorkSteps();
  broadcast('projectChanged');
  return nn;
}

function setActivePage(name) {
  if (!Project.pages.some(p => p.Name === name)) return;
  Project.activePage = name;
  selectedKeys = selectedKeys.filter(k => elementByKey(k) && elementVisibleOnPage(k));
  broadcast('projectChanged');
  broadcast('selectionChanged');
}

// a layout / graphic entry is on this page when Page matches or ExtraPages contains it
// (controls shared by several pages – e.g. a status bar – use ExtraPages)
function layoutOnPage(item, page) {
  if (!item) return false;
  if (item.Page === page) return true;
  if (Array.isArray(item.ExtraPages) && item.ExtraPages.indexOf(page) >= 0) return true;
  // per-page layout override / per-element overrides / hidden elements on that page
  return !!(item.PageLayouts && item.PageLayouts[page]) ||
         !!(item.PageElements && item.PageElements[page]) ||
         !!(item.PageHidden && item.PageHidden[page]);
}

// is the element stored under this key on the active page?
function elementVisibleOnPage(key) {
  const it = elementByKey(key);
  if (!it) return false;
  return layoutOnPage(it.item, Project.activePage);
}

// native window toggles (View menu)
function toggleWindow(componentName, title) {
  const mw = MW();
  if (mw && mw.addWindow) mw.addWindow(title, componentName);
}

function resetLayout() {
  const mw = MW();
  if (mw && mw.resetLayout) mw.resetLayout();
}

// ---------- custom window workspaces (stored in userData/workspaces.json) ----------
function getWorkspaces() {
  return ipcRenderer.invoke('getWorkspaces');
}
function saveWorkspace(name) {
  const mw = MW();
  if (!mw || typeof mw.getLayoutState !== 'function') return Promise.resolve([]);
  return ipcRenderer.invoke('saveWorkspace', name, mw.getLayoutState());
}
function deleteWorkspace(name) {
  return ipcRenderer.invoke('deleteWorkspace', name);
}
function applyWorkspace(name) {
  return getWorkspaces().then(list => {
    const w = (list || []).find(x => x && x.name === name);
    if (!w || !w.layout) return false;
    const mw = MW();
    if (mw && mw.openLayout) { mw.openLayout(w.layout); return true; }
    return false;
  });
}

function centerView() {
  const gfx = GFX();
  if (gfx && gfx.startView) gfx.startView();
}

// ---------- export ----------
function askBox(title, message, buttons, functions) {
  return ipcRenderer.invoke('showMessageBox', title, message, buttons || ['OK'], functions || ['']);
}

// IPC bridges for the in-app File menu (dialogs live in the main process)
function newLoad() { ipcRenderer.send('newLoad'); }
function openFile() { ipcRenderer.send('openFile'); }
function saveFile() { ipcRenderer.send('saveFile'); }
function saveFileAs() { ipcRenderer.send('saveFileAs'); }
function exportPlug() { ipcRenderer.send('exportPlug'); }
function exportPlugEncrypted() { ipcRenderer.send('exportPlugEncrypted'); }
function startScreen() { ipcRenderer.send('startScreen'); }
function openLicenses() { ipcRenderer.send('openLicenses'); }
function openDocs() { ipcRenderer.send('openDocs'); }
function openDocsAt(anchor) { ipcRenderer.send('openDocs', anchor || 'intro'); }

function getExportLua() {
  if (!Project) return '';
  commitActiveSnapshot();   // export the current working state, never a stale slot
  try {
    return buildLua(Project);
  } catch (e) {
    askBox('Export error!', 'The Lua code could not be generated.\n' + e);
    return '';
  }
}

// the renderer shell is up -> main process may attach the close guard
Project = normalizeProject(defaultProject());
ipcRenderer.send('app-ready');
