// createScriptEditor.js – Lua script tabs (rename via double-click, reorder via drag)
// + pinned "RectifyProperties" tab (cannot be closed) + CodeMirror with Q-SYS/Lua completion
var cm = null;
var activeScript = 0;
var activeRectify = false;   // true = the pinned RectifyProperties tab is shown
var activePrelude = false;   // true = the pinned "Design-Time" tab is shown (top-level helper code)
var activePropCtrl = false;   // true = the pinned "Property Ctrl" tab is shown (SnapshotSelect(props))
var activeOrder = false;     // true = the pinned "Script Order" tab is shown
var loadingEditor = false;   // true while setValue() fills the editor (ignore the change event)
var tabsSortable = null;
var orderSortable = null;
var selfEditUntil = 0;

// shown while Project.rectifyCode is still empty
var RECTIFY_EXAMPLE = [
  '-- RectifyProperties(props) is called by Q-SYS Designer whenever a plugin property changes.',
  '-- e.g.:',
  '--',
  '--   if props["Enable"].Value == false then',
  '--     props["Gain"].IsHidden = true',
  '--   else',
  '--     props["Gain"].IsHidden = false',
  '--   end'
].join('\n');

function rectifyText() {
  const code = P().rectifyCode;
  return (code && String(code).trim()) ? code : RECTIFY_EXAMPLE;
}

// shown while Project.preludeCode is still empty
var PRELUDE_EXAMPLE = [
  '-- Preload: constants, helper functions and tables that the reserved',
  '-- functions (GetControls, GetControlLayout, RectifyProperties, ...) use.',
  '-- Written to the top of the exported plugin, right after PluginInfo.',
  '-- Runs when Q-SYS loads the plugin – plain statements, no function wrapper.',
  '--',
  '-- e.g.:',
  '--',
  '--   Color = { Orange = { 242, 89, 0 }, White = { 255, 255, 255 } }',
  '--   function Helper(props) return props["Mode"].Value end'
].join('\n');

function preludeText() {
  const code = P().preludeCode;
  return (code && String(code).trim()) ? code : PRELUDE_EXAMPLE;
}

// ---------- Property Ctrl: the recognised functions (fixed names) ----------
// Q-SYS calls these design-time functions with the current properties; every global
// function defined in the Property Ctrl tab replaces the generated one. The Script
// Editor menu inserts the stubs below; the same stubs form the comment-only skeleton
// that is shown while Project.propertyCtrlCode is still empty (never active code —
// an untouched stub would override the generated function).
var PROPCTRL_FN_STUBS = {
  'SnapshotSelect': [
    'function SnapshotSelect(props)',
    '  -- return the snapshot name for the current properties, or "Default"',
    '  if props["Property"].Value == "Value" then',
    '    return "Snapshot"',
    '  end',
    '  return "Default"',
    'end'
  ].join('\n'),
  'GetControls': [
    'function GetControls(props)',
    '  local ctrls = {}',
    '  -- table.insert(ctrls, { Name = "ControlName", ControlType = "Text", Count = 1 })',
    '  return ctrls',
    'end'
  ].join('\n'),
  'GetPages': [
    'function GetPages(props)',
    '  local pages = {}',
    '  -- table.insert(pages, { name = "Page 1" })',
    '  return pages',
    'end'
  ].join('\n'),
  'GetControlLayout': [
    'function GetControlLayout(props)',
    '  local layout = {}',
    '  local graphics = {}',
    '  -- layout["ControlName"] = { PrettyName = "ControlName", Position = { 0, 0 }, Size = { 100, 24 }, Style = "Text" }',
    '  return layout, graphics',
    'end'
  ].join('\n'),
  'GetPins': [
    'function GetPins(props)',
    '  local pins = {}',
    '  -- table.insert(pins, { Name = "Audio In", Direction = "input", Domain = "audio" })',
    '  return pins',
    'end'
  ].join('\n'),
  'GetComponents': [
    'function GetComponents(props)',
    '  local components = {}',
    '  -- table.insert(components, { Name = "ComponentName", Type = "gain" })',
    '  return components',
    'end'
  ].join('\n'),
  'GetWiring': [
    'function GetWiring(props)',
    '  local wiring = {}',
    '  -- table.insert(wiring, { "Pin", "ComponentName Input" })',
    '  return wiring',
    'end'
  ].join('\n'),
  'GetPrettyName': [
    'function GetPrettyName(props)',
    '  return PluginInfo.Name',
    'end'
  ].join('\n'),
  'GetColor': [
    'function GetColor(props)',
    '  return { 0, 153, 255 }',
    'end'
  ].join('\n')
};

// shown while Project.propertyCtrlCode is still empty: every recognised function
// as a commented stub (uncomment one, or insert it from the Script Editor menu)
var PROPCTRL_EXAMPLE = (function () {
  var head = [
    '-- Property Ctrl — design-time Lua for the current properties (props).',
    '-- A global function defined here replaces the generated one. Insert one from',
    '-- the Script Editor menu (Property Ctrl) or uncomment its stub:'
  ];
  var blocks = Object.keys(PROPCTRL_FN_STUBS).map(function (name) {
    return PROPCTRL_FN_STUBS[name].split('\n').map(function (l) { return '-- ' + l; }).join('\n');
  });
  return head.concat(['--'], blocks).join('\n');
})();

function propCtrlText() {
  const code = P().propertyCtrlCode;
  return (code && String(code).trim()) ? code : PROPCTRL_EXAMPLE;
}

function P() { return TOP.Project; }

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>').replace(/"/g, '"');
}

// ---------- real-time Lua syntax check (CodeMirror lint addon + luaparse) ----------
// Runs ~300 ms after the last edit. On a syntax error the line gets a red background,
// a red gutter marker and a squiggly underline on the offending span (hover = message).
function clearLintLines(editor) {
  if (!editor || !editor._luaLintLines) return;
  editor._luaLintLines.forEach(function (ln) {
    try { editor.removeLineClass(ln, 'background', 'cm-lua-error-line'); } catch (e) { }
  });
  editor._luaLintLines = [];
}

function luaLint(text, options, editor) {
  clearLintLines(editor);
  if (typeof luaparse === 'undefined') return [];
  try {
    luaparse.parse(text, { locations: true, luaVersion: '5.3' });
    return [];
  } catch (e) {
    var msg = String((e && e.message) || e);
    var mm = /^\[(\d+):(\d+)\]\s*([\s\S]*)$/.exec(msg);
    var lines = text.split('\n');
    var line = Math.max(0, (mm ? parseInt(mm[1], 10) : (e && e.line) || 1) - 1);
    var col = Math.max(0, (mm ? parseInt(mm[2], 10) : (((e && e.column) || 1) - 1)));
    // errors "near <eof>" point behind the last line -> mark the last non-empty line instead
    if (line >= lines.length || !(lines[line] || '').trim()) {
      var k = Math.min(line, lines.length - 1);
      while (k > 0 && !(lines[k] || '').trim()) k--;
      if (k !== line) { line = k; col = 0; }
    }
    var lineLen = (lines[line] || '').length;
    if (col > lineLen) col = lineLen;
    if (editor) {
      editor.addLineClass(line, 'background', 'cm-lua-error-line');
      (editor._luaLintLines = editor._luaLintLines || []).push(line);
    }
    return [{
      from: CodeMirror.Pos(line, col),
      to: CodeMirror.Pos(line, Math.max(col + 1, lineLen)),
      message: 'Lua syntax error: ' + (mm ? mm[3] : msg),
      severity: 'error'
    }];
  }
}

// ---------- CodeMirror ----------
function initCodeMirror() {
  cm = CodeMirror(document.getElementById('cmHost'), {
    mode: 'lua',
    theme: 'material-darker',
    lineNumbers: true,
    indentUnit: 2,
    tabSize: 2,
    lineWrapping: false,
    gutters: ['CodeMirror-lint-markers'],
    value: '',
    lint: { getAnnotations: luaLint, delay: 300, lintOnChange: true }
  });
  cm.on('change', () => {
    if (loadingEditor) return;
    if (activeRectify) {
      selfEdit();
      TOP.setPluginField('rectifyCode', cm.getValue());
      return;
    }
    if (activePrelude) {
      selfEdit();
      TOP.setPluginField('preludeCode', cm.getValue());
      return;
    }
    if (activePropCtrl) {
      selfEdit();
      TOP.setPluginField('propertyCtrlCode', cm.getValue());
      return;
    }
    if (P().scripts[activeScript]) {
      TOP.setScriptCode(activeScript, cm.getValue());
    }
  });
  // VS-Code-style completion while typing + Ctrl+Space
  cm.on('inputRead', (ed, change) => {
    if (!change.text.some(t => /[\w.]/.test(t))) return;
    ed.showHint({ hint: qsysHint, completeSingle: false });
  });
  cm.setOption('extraKeys', {
    'Ctrl-Space': ed => ed.showHint({ hint: qsysHint, completeSingle: false }),
    // VS Code-style find / replace widget (see initFindWidget below)
    'Ctrl-F': () => fwOpen(false),
    'Cmd-F': () => fwOpen(false),
    'Ctrl-H': () => fwOpen(true),
    'Shift-Ctrl-F': () => fwOpen(true),
    'F3': () => { if (!fw.open) fwOpen(false); else fwStep(1); },
    'Shift-F3': () => { if (!fw.open) fwOpen(false); else fwStep(-1); },
    'Esc': () => { if (fw.open) fwClose(); }
  });
}


// ---------- VS Code-style find / replace widget (Ctrl+F, Ctrl+H) ----------
// Floating panel at the top-right of the code pane: find field with the options
// Aa / ab / .*, match counter, previous / next, an expandable replace row and a
// close button. All matches in the document are highlighted, the current one
// separately. The widget stays open until the X button (or Esc) is used.
var fw = {
  el: null, findInput: null, replInput: null, countEl: null, replRow: null, toggleBtn: null,
  caseBtn: null, wordBtn: null, regexBtn: null,
  optCase: false, optWord: false, optRegex: false,
  matches: [], marks: [], curMark: null, cur: -1,
  timer: null, open: false, replOpen: false
};

function fwEscRe(t) { return String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function fwPattern() {
  var q = fw.findInput.value;
  if (!q) return null;
  var src = fw.optRegex ? q : fwEscRe(q);
  if (fw.optWord) src = '\\b(?:' + src + ')\\b';
  return src;
}

function fwRegex() {
  var src = fwPattern();
  if (src === null) return null;
  try { return new RegExp(src, 'g' + (fw.optCase ? '' : 'i') + 'm'); }
  catch (e) { return 'bad'; }
}

function fwInit() {
  var host = document.getElementById('cmHost');
  var w = document.createElement('div');
  w.id = 'findWidget';
  w.hidden = true;
  w.innerHTML =
    '<div class="fw-row">' +
      '<button class="fw-icon fw-toggle" id="fwToggle" title="Toggle Replace (Ctrl+H)">&#x25B8;</button>' +
      '<div class="fw-field">' +
        '<input id="fwFind" type="text" placeholder="Find" spellcheck="false" autocomplete="off">' +
        '<button class="fw-opt" id="fwCase" title="Match Case (Alt+C)">Aa</button>' +
        '<button class="fw-opt" id="fwWord" title="Match Whole Word (Alt+W)">ab</button>' +
        '<button class="fw-opt" id="fwRegex" title="Use Regular Expression (Alt+R)">.*</button>' +
      '</div>' +
      '<span class="fw-count" id="fwCount"></span>' +
      '<button class="fw-icon" id="fwPrev" title="Previous Match (Shift+Enter)">&#x2191;</button>' +
      '<button class="fw-icon" id="fwNext" title="Next Match (Enter)">&#x2193;</button>' +
      '<button class="fw-icon" id="fwClose" title="Close (Esc)">&#x2715;</button>' +
    '</div>' +
    '<div class="fw-row" id="fwReplRow" hidden>' +
      '<button class="fw-icon" tabindex="-1" style="visibility:hidden">&#x25B8;</button>' +
      '<div class="fw-field">' +
        '<input id="fwReplace" type="text" placeholder="Replace" spellcheck="false" autocomplete="off">' +
      '</div>' +
      '<button class="fw-btn" id="fwReplaceOne" title="Replace (Enter)">Replace</button>' +
      '<button class="fw-btn" id="fwReplaceAll" title="Replace All (Ctrl+Alt+Enter)">All</button>' +
    '</div>';
  host.appendChild(w);

  fw.el = w;
  fw.findInput = w.querySelector('#fwFind');
  fw.replInput = w.querySelector('#fwReplace');
  fw.countEl = w.querySelector('#fwCount');
  fw.replRow = w.querySelector('#fwReplRow');
  fw.toggleBtn = w.querySelector('#fwToggle');
  fw.caseBtn = w.querySelector('#fwCase');
  fw.wordBtn = w.querySelector('#fwWord');
  fw.regexBtn = w.querySelector('#fwRegex');

  fw.findInput.addEventListener('input', function () { fwRefresh(true); });
  fw.replInput.addEventListener('input', function () { /* nothing to recompute */ });
  fw.caseBtn.addEventListener('click', function () { fwToggleOpt('case'); });
  fw.wordBtn.addEventListener('click', function () { fwToggleOpt('word'); });
  fw.regexBtn.addEventListener('click', function () { fwToggleOpt('regex'); });
  fw.toggleBtn.addEventListener('click', function () { fwSetReplaceOpen(!fw.replOpen); });
  w.querySelector('#fwPrev').addEventListener('click', function () { fwStep(-1); });
  w.querySelector('#fwNext').addEventListener('click', function () { fwStep(1); });
  w.querySelector('#fwClose').addEventListener('click', function () { fwClose(); });
  w.querySelector('#fwReplaceOne').addEventListener('click', function () { fwReplaceOne(); });
  w.querySelector('#fwReplaceAll').addEventListener('click', function () { fwReplaceAll(); });

  fw.findInput.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') { ev.preventDefault(); fwStep(ev.shiftKey ? -1 : 1); }
    else if (ev.key === 'Escape') { ev.preventDefault(); fwClose(); }
    else if (ev.altKey && ev.code === 'KeyC') { ev.preventDefault(); fwToggleOpt('case'); }
    else if (ev.altKey && ev.code === 'KeyW') { ev.preventDefault(); fwToggleOpt('word'); }
    else if (ev.altKey && ev.code === 'KeyR') { ev.preventDefault(); fwToggleOpt('regex'); }
    else if (ev.ctrlKey && (ev.code === 'KeyF' || ev.code === 'KeyH')) {
      ev.preventDefault();
      if (ev.code === 'KeyH') fwSetReplaceOpen(true);
      fw.findInput.select();
    }
  });
  fw.replInput.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      if (ev.ctrlKey && ev.altKey) fwReplaceAll(); else fwReplaceOne();
    } else if (ev.key === 'Escape') { ev.preventDefault(); fwClose(); }
    else if (ev.ctrlKey && ev.code === 'KeyH') { ev.preventDefault(); fw.findInput.focus(); fw.findInput.select(); }
  });

  // keep the highlights in sync while the script is edited (also on tab switches)
  cm.on('change', function () {
    if (!fw.open) return;
    clearTimeout(fw.timer);
    fw.timer = setTimeout(function () { fwRefresh(false); }, 180);
  });
}

function fwClearMarks() {
  for (var i = 0; i < fw.marks.length; i++) { try { fw.marks[i].clear(); } catch (e) { } }
  fw.marks = [];
  if (fw.curMark) { try { fw.curMark.clear(); } catch (e) { } fw.curMark = null; }
  fw.matches = [];
  fw.cur = -1;
}

function fwRenderCount(bad) {
  var q = fw.findInput.value;
  if (!q) { fw.countEl.textContent = ''; fw.countEl.classList.remove('none'); return; }
  if (bad) { fw.countEl.textContent = 'Invalid expression'; fw.countEl.classList.add('none'); return; }
  var n = fw.matches.length;
  if (!n) { fw.countEl.textContent = 'No results'; fw.countEl.classList.add('none'); return; }
  fw.countEl.classList.remove('none');
  fw.countEl.textContent = (fw.cur + 1) + ' of ' + n;
}

// recompute matches + highlight marks; pick=true moves to the match at the cursor
function fwRefresh(pick) {
  if (!fw.el) return;
  fwClearMarks();
  if (!fw.open) return;
  var re = fwRegex();
  if (re === null) { fwRenderCount(false); return; }
  if (re === 'bad') { fwRenderCount(true); return; }

  var text = cm.getValue();
  var m;
  re.lastIndex = 0;
  while ((m = re.exec(text)) !== null) {
    if (m[0].length === 0) { re.lastIndex++; if (re.lastIndex > text.length) break; continue; }
    fw.matches.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
    if (fw.matches.length >= 5000) break;
  }

  cm.operation(function () {
    var LIMIT = 2000;
    for (var i = 0; i < fw.matches.length && i < LIMIT; i++) {
      var mm = fw.matches[i];
      try {
        var mk = cm.markText(cm.posFromIndex(mm.start), cm.posFromIndex(mm.end), { className: 'cm-find-match' });
        mm.mark = mk; fw.marks.push(mk);
      } catch (e) { }
    }
  });

  if (!fw.matches.length) { fwRenderCount(false); return; }

  if (pick) {
    // first match at or after the cursor; wrap around to the first one
    var pos = cm.indexFromPos(cm.getCursor('from'));
    var idx = 0;
    for (var k = 0; k < fw.matches.length; k++) { if (fw.matches[k].start >= pos) { idx = k; break; } }
    fwSetCurrent(idx, true);
  } else {
    // doc changed under the panel: keep the current match index (clamped)
    if (fw.cur >= fw.matches.length) fw.cur = fw.matches.length - 1;
    if (fw.cur < 0) fw.cur = 0;
    fwSetCurrent(fw.cur, false);
  }
}

function fwSetCurrent(i, scroll) {
  if (fw.curMark) { try { fw.curMark.clear(); } catch (e) { } fw.curMark = null; }
  var mm = fw.matches[i];
  if (!mm) { fw.cur = -1; fwRenderCount(false); return; }
  fw.cur = i;
  var from = cm.posFromIndex(mm.start), to = cm.posFromIndex(mm.end);
  fw.curMark = cm.markText(from, to, { className: 'cm-find-current' });
  if (scroll !== false) {
    cm.setSelection(from, to);
    cm.scrollIntoView({ from: from, to: to }, 80);
  }
  fwRenderCount(false);
}

function fwStep(dir) {
  if (!fw.matches.length) { fwRefresh(true); if (!fw.matches.length) return; }
  var n = fw.matches.length;
  var i;
  if (fw.cur < 0) i = dir > 0 ? 0 : n - 1;
  else i = (fw.cur + dir + n) % n;
  fwSetCurrent(i, true);
}

function fwToggleOpt(name) {
  if (name === 'case') fw.optCase = !fw.optCase;
  else if (name === 'word') fw.optWord = !fw.optWord;
  else fw.optRegex = !fw.optRegex;
  fw.caseBtn.classList.toggle('on', fw.optCase);
  fw.wordBtn.classList.toggle('on', fw.optWord);
  fw.regexBtn.classList.toggle('on', fw.optRegex);
  fwRefresh(true);
}

function fwSetReplaceOpen(v) {
  fw.replOpen = v;
  fw.replRow.hidden = !v;
  fw.toggleBtn.classList.toggle('open', v);
}

function fwOpen(replace) {
  if (!fw.el) return;
  var wasOpen = fw.open;
  // focus is inside the widget -> Ctrl+F only selects the field text (do not touch the query)
  var inWidget = !!(document.activeElement && fw.el.contains(document.activeElement));
  fw.open = true;
  fw.el.hidden = false;
  if (!wasOpen) {
    // Ctrl+F -> find row only, Ctrl+H -> replace row expanded
    fwSetReplaceOpen(!!replace);
  }
  // take the current single-line selection as the search text (also when the widget is
  // already open – e.g. select a word in the editor and press Ctrl+F again)
  var sel = cm.getSelection();
  var useSel = !inWidget && !!sel && sel.indexOf('\n') < 0;
  if (useSel) fw.findInput.value = sel;
  fw.findInput.focus();
  fw.findInput.select();
  if (useSel || !wasOpen) fwRefresh(true);
}

function fwClose() {
  if (!fw.el) return;
  fw.open = false;
  fw.el.hidden = true;
  fwClearMarks();
  fw.countEl.textContent = '';
  cm.focus();
}

function fwReplacement(mm) {
  var src = fw.replInput.value;
  if (!fw.optRegex) return src;
  try {
    var single = new RegExp(fwPattern(), 'm' + (fw.optCase ? '' : 'i'));
    return mm.text.replace(single, src);
  } catch (e) { return src; }
}

function fwReplaceOne() {
  if (!fw.matches.length || fw.cur < 0) return;
  var mm = fw.matches[fw.cur];
  var repl = fwReplacement(mm);
  var from = cm.posFromIndex(mm.start), to = cm.posFromIndex(mm.end);
  var after = mm.start + repl.length;
  cm.replaceRange(repl, from, to, '+find');
  fwRefresh(false);
  if (fw.matches.length) {
    var idx = 0;
    for (var k = 0; k < fw.matches.length; k++) { if (fw.matches[k].start >= after) { idx = k; break; } }
    fwSetCurrent(idx, true);
  }
}

function fwReplaceAll() {
  if (!fw.matches.length) return;
  var reps = [];
  for (var i = 0; i < fw.matches.length; i++) reps.push(fwReplacement(fw.matches[i]));
  cm.operation(function () {
    for (var k = fw.matches.length - 1; k >= 0; k--) {
      var mm = fw.matches[k];
      cm.replaceRange(reps[k], cm.posFromIndex(mm.start), cm.posFromIndex(mm.end), '+find');
    }
  });
  fwRefresh(false);
}

// small "?" on pinned tabs: opens the documentation at the matching section
function addTabHelp(tabEl, docId) {
  const h = document.createElement('button');
  h.className = 'tab-help';
  h.textContent = '?';
  h.title = 'Open documentation';
  h.addEventListener('click', ev => {
    ev.stopPropagation();
    if (TOP && typeof TOP.openDocsAt === 'function') TOP.openDocsAt(docId);
  });
  tabEl.appendChild(h);
}

// ---------- tabs ----------
function renderTabs() {
  const bar = document.getElementById('tabbar');
  bar.innerHTML = '';

  // pinned "Script Order" tab – always the first tab, cannot be closed or dragged
  const ot = document.createElement('div');
  ot.className = 'tab tab-order' + (activeOrder ? ' active' : '');
  ot.dataset.script = '__order__';
  const ol = document.createElement('span');
  ol.className = 'tab-label';
  ol.textContent = 'Script Order';
  ol.title = 'Export order of the scripts — drag the list to reorder. Cannot be closed.';
  ol.addEventListener('click', () => {
    if (!activeOrder || activeRectify || activePrelude || activePropCtrl) {
      activeOrder = true;
      activeRectify = false;
      activePrelude = false;
      activePropCtrl = false;
      renderTabs();
      loadScript();
    }
  });
  ot.appendChild(ol);
  bar.appendChild(ot);

  // pinned "Design-Time" tab: top-level helper code (constants, functions, tables)
  const pt = document.createElement('div');
  pt.className = 'tab tab-prelude' + (activePrelude ? ' active' : '');
  pt.dataset.script = '__prelude__';
  const pl = document.createElement('span');
  pl.className = 'tab-label';
  pl.textContent = 'Preload Code';
  pl.title = 'Lua code (constants, helper functions) — exported at the top of the plugin, before the reserved functions. Cannot be closed.';
  pl.addEventListener('click', () => {
    if (!activePrelude || activeRectify || activeOrder || activePropCtrl) {
      activePrelude = true;
      activeRectify = false;
      activeOrder = false;
      activePropCtrl = false;
      renderTabs();
      loadScript();
    }
  });
  pt.appendChild(pl);
  addTabHelp(pt, 'preload');
  bar.appendChild(pt);

  // pinned "Property Ctrl" tab: design-time Lua for the current properties
  // (SnapshotSelect + optional control/page/layout generator overrides)
  const st = document.createElement('div');
  st.className = 'tab tab-propctrl' + (activePropCtrl ? ' active' : '');
  st.dataset.script = '__propctrl__';
  const sl = document.createElement('span');
  sl.className = 'tab-label';
  sl.textContent = 'Property Ctrl';
  sl.title = 'Design-time Lua for the current properties — SnapshotSelect(props) and optional GetControls/GetPages/GetControlLayout overrides. Cannot be closed.';
  sl.addEventListener('click', () => {
    if (!activePropCtrl || activeRectify || activeOrder || activePrelude) {
      activePropCtrl = true;
      activeRectify = false;
      activePrelude = false;
      activeOrder = false;
      renderTabs();
      loadScript();
    }
  });
  st.appendChild(sl);
  addTabHelp(st, 'property-ctrl');
  bar.appendChild(st);

  P().scripts.forEach((s, i) => {
    const t = document.createElement('div');
    t.className = 'tab' + (i === activeScript && !activeOrder && !activeRectify && !activePrelude && !activePropCtrl ? ' active' : '');
    t.dataset.script = s.name;

    const label = document.createElement('span');
    label.className = 'tab-label';
    label.textContent = s.name;
    label.title = 'Double-click: rename, drag: reorder';
    label.addEventListener('click', () => {
      if (activeScript !== i || activeRectify || activeOrder || activePrelude || activePropCtrl) {
        activeScript = i;
        activeRectify = false;
        activePrelude = false;
        activeOrder = false;
        activePropCtrl = false;
        renderTabs();
        loadScript();
      }
    });
    t.appendChild(label);

    const x = document.createElement('button');
    x.className = 'close';
    x.textContent = '\u2715';
    x.title = 'Close script';
    x.addEventListener('click', ev => {
      ev.stopPropagation();
      closeScript(i);
    });
    t.appendChild(x);

    t.addEventListener('dblclick', ev => {
      if (ev.target.closest('.close')) return;
      ev.stopPropagation();
      TOP.promptDialog('Rename script "' + s.name + '"', s.name).then(v => {
        if (v && v.trim() && v.trim() !== s.name) {
          selfEdit();
          TOP.renameScript(i, v.trim());
          renderTabs();
          loadScript();
        }
      });
    });

    bar.appendChild(t);
  });

  const plus = document.createElement('button');
  plus.className = 'tab tab-add';
  plus.title = 'New script';
  plus.textContent = '+';
  plus.addEventListener('click', () => {
    selfEdit();
    activeRectify = false;
    activePrelude = false;
    activePropCtrl = false;
    activeOrder = false;
    activeScript = TOP.addScript();
    renderTabs();
    loadScript();
  });
  bar.appendChild(plus);



  // pinned RectifyProperties tab (cannot be closed or reordered)
  const rt = document.createElement('div');
  rt.className = 'tab tab-rectify' + (activeRectify ? ' active' : '');
  rt.dataset.script = '__rectify__';
  const rl = document.createElement('span');
  rl.className = 'tab-label';
  rl.textContent = 'RectifyProperties( )';
  rl.title = 'RectifyProperties(props) — runs in Q-SYS Designer whenever a property changes. Cannot be closed.';
  rl.addEventListener('click', () => {
    if (!activeRectify || activeOrder || activePrelude || activePropCtrl) {
      activeRectify = true;
      activePrelude = false;
      activeOrder = false;
      activePropCtrl = false;
      renderTabs();
      loadScript();
    }
  });
  rt.appendChild(rl);
  addTabHelp(rt, 'rectify-tab');
  bar.appendChild(rt);

  bindSortable(bar);
}

// open the pinned Property Ctrl tab (from the Plugin Setup pane)
function showPropertyCtrlTab() {
  activePropCtrl = true;
  activeRectify = false;
  activePrelude = false;
  activeOrder = false;
  renderTabs();
  loadScript();
  if (cm) cm.focus();
}

// tabs reorder via drag (changes the TAB order only – export order is set in the Script Order tab)
function bindSortable(bar) {
  if (tabsSortable) tabsSortable.destroy();
  tabsSortable = Sortable.create(bar, {
    animation: 120,
    handle: '.tab',
    draggable: '.tab:not(.tab-add):not(.tab-rectify):not(.tab-prelude):not(.tab-propctrl):not(.tab-order)',
    onEnd: () => {
      const tabs = Array.from(bar.querySelectorAll('.tab:not(.tab-add):not(.tab-rectify):not(.tab-prelude):not(.tab-propctrl):not(.tab-order)'));
      const names = tabs.map(t => t.dataset.script);
      const list = names.map(n => P().scripts.find(s => s.name === n)).filter(Boolean);
      const activeName = P().scripts[activeScript] && P().scripts[activeScript].name;
      selfEdit();
      TOP.setScriptTabOrder(list);
      activeScript = Math.max(0, list.findIndex(s => s.name === activeName));
      renderTabs();
    }
  });
}

function closeScript(i) {
  if (!TOP.removeScript(i)) {
    TOP.showAlert('info', 'The last script tab cannot be closed.');
    return;
  }
  if (activeScript >= P().scripts.length) activeScript = P().scripts.length - 1;
  renderTabs();
  loadScript();
}

function loadScript() {
  const cmHost = document.getElementById('cmHost');
  const orderHost = document.getElementById('orderHost');
  if (activeOrder) {
    cmHost.style.display = 'none';
    orderHost.style.display = 'flex';
    renderOrderList();
    return;
  }
  cmHost.style.display = '';
  orderHost.style.display = 'none';
  loadingEditor = true;
  try {
    if (activePropCtrl) {
      cm.setValue(propCtrlText());
    } else if (activeRectify) {
      cm.setValue(rectifyText());
    } else if (activePrelude) {
      cm.setValue(preludeText());
    } else if (activePropCtrl) {
      cm.setValue(propCtrlText());
    } else {
      const s = P().scripts[activeScript];
      cm.setValue(s ? s.code : '');
    }
    cm.clearHistory();
  } finally {
    loadingEditor = false;
  }
}

// ---------- Script Order tab: sortable list = export order (independent of the tab order) ----------
function renderOrderList() {
  const host = document.getElementById('orderHost');
  if (!host) return;
  host.innerHTML = '';

  const list = document.createElement('div');
  list.id = 'orderList';
  const ordered = TOP.getScriptOrder ? TOP.getScriptOrder() : P().scripts;
  ordered.forEach((s, i) => {
    const item = document.createElement('div');
    item.className = 'order-item';
    item.dataset.script = s.name;

    const num = document.createElement('span');
    num.className = 'order-num';
    num.textContent = (i + 1) + '.';

    const name = document.createElement('span');
    name.className = 'order-name';
    name.textContent = s.name;

    const info = document.createElement('span');
    info.className = 'order-info';
    info.textContent = (s.code ? s.code.split('\n').length : 0) + ' lines';

    item.appendChild(num);
    item.appendChild(name);
    item.appendChild(info);
    list.appendChild(item);
  });
  host.appendChild(list);

  if (orderSortable) orderSortable.destroy();
  orderSortable = Sortable.create(list, {
    animation: 120,
    handle: '.order-item',
    draggable: '.order-item',
    onEnd: () => {
      const names = Array.from(list.querySelectorAll('.order-item')).map(x => x.dataset.script);
      selfEdit();
      TOP.setScriptExportOrder(names);
      renderTabs();
      renderOrderList();
    }
  });
}

// CodeMirror must re-measure when the pane was a hidden tab (GoldenLayout stack)
function refreshEditor() {
  if (cm) { try { cm.refresh(); } catch (e) { } }
}
window.addEventListener('resize', refreshEditor);

function selfEdit() {
  selfEditUntil = Date.now() + 300;
  TOP.markDirty();
}

// tab strip scrolls with the mouse wheel (no visible scrollbar)
function initTabWheel() {
  const bar = document.getElementById('tabbar');
  bar.addEventListener('wheel', ev => {
    ev.preventDefault();
    const d = Math.abs(ev.deltaY) > Math.abs(ev.deltaX) ? ev.deltaY : ev.deltaX;
    bar.scrollLeft += d;
  }, { passive: false });
}

// ---------- snippets (ribbon: Script Editor tab) ----------
// Inserted at the caret of the active script tab. "ControlName" / "Property" are
// replaced with the first control / property name of the project.
// Sources: Q-SYS Help "Q-SYS Extensions to Lua" (Timer, Controls IO, Component,
// TcpSocket, UDPSocket, WebSocket, HttpClient, Ssh, Ping, SerialPorts, Crypto,
// JSON, Log, System, Design, Snapshot, Notifications, NamedControl, dir, Email,
// QRCode, Mixer, ChannelGroup, SNMPTrap, Dante API, Uci, LuaXML, bitstring …).
var SNIPPETS = {
  // ---- Lua ----
  'if': 'if condition then\n  \nend',
  'ifelse': 'if condition then\n  \nelse\n  \nend',
  'elseif': 'elseif condition then\n  ',
  'for': 'for i = 1, 10 do\n  \nend',
  'forin': 'for k, v in pairs(t) do\n  \nend',
  'while': 'while condition do\n  \nend',
  'repeat': 'repeat\n  \nuntil condition',
  'function': 'function name()\n  \nend',
  'localfunction': 'local function name()\n  \nend',
  'table': 'local t = {\n  \n}',
  'tableinsert': 'table.insert(t, value)',
  'tableconcat': 'table.concat(t, ", ")',
  'stringformat': 'string.format("%s", value)',
  'pcall': 'local ok, err = pcall(function()\n  \nend)',
  'return': 'return ',
  'print': 'print("")',
  'reqjson': 'local json = require("json")',
  'reqrapid': 'local rapidjson = require("rapidjson")',

  // ---- Controls / properties / components ----
  'eventhandler': 'Controls.ControlName.EventHandler = function(ctl)\n  \nend',
  'value': 'Controls.ControlName.Value',
  'string': 'Controls.ControlName.String',
  'boolean': 'Controls.ControlName.Boolean',
  'position': 'Controls.ControlName.Position',
  'legend': 'Controls.ControlName.Legend',
  'color': 'Controls.ControlName.Color',
  'isinvisible': 'Controls.ControlName.IsInvisible = true',
  'isdisabled': 'Controls.ControlName.IsDisabled = true',
  'ramptime': 'Controls.ControlName.RampTime = 1',
  'trigger': 'Controls.ControlName:Trigger()',
  'array': 'Controls["ControlName"][1].Value',
  'propsvalue': 'props["Property"].Value',
  'propshidden': 'props["Property"].IsHidden = true',
  'componentnew': 'local comp = Component.New("ComponentName")',
  'componentcontrols': 'Component.GetControls(comp)',
  'componentlist': 'Component.GetComponents()',
  'namedcontrol': 'NamedControl.SetValue("ControlName", 1)',

  // ---- Timer & network ----
  'timernew': 't = Timer.New()',
  'timerevent': 't.EventHandler = function(timer)\n  \nend',
  'timerstart': 't:Start(1)',
  'timerstop': 't:Stop()',
  'timerisrunning': 'print(t:IsRunning())',
  'callafter': 'Timer.CallAfter(function()\n  \nend, 1)',
  'timernow': 'Timer.Now()',
  'tcpnew': 'local tcp = TcpSocket.New()',
  'tcpconnect': 'tcp:Connect("192.168.0.10", 23)',
  'tcpwrite': 'tcp:Write("data")',
  'tcpreadline': 'tcp:ReadLine(TcpSocket.EOL.CrLf)',
  'tcpevent': 'tcp.EventHandler = function(socket, event, err)\n  \nend',
  'udpnew': 'local udp = UdpSocket.New()',
  'udpopen': 'udp:Open(5000)',
  'udpsend': 'udp:Send("192.168.0.10", 5000, "data")',
  'udpevent': 'udp.EventHandler = function(socket, data)\n  \nend',
  'wsnew': 'local ws = WebSocket.New()',
  'wsconnect': 'ws:Connect("wss", "192.168.0.10", "/path", 443)',

  // ---- HTTP, data & system ----
  'httpdownload': 'HttpClient.Download{ Url = "http://192.168.0.10/api", Timeout = 10, EventHandler = function(tbl, code, data, err, headers)\n  \nend }',
  'sshnew': 'local ssh = Ssh.New()',
  'pingnew': 'local ping = Ping.New("192.168.0.10")',
  'tcpserver': 'local server = TcpSocketServer.New()',
  'serialopen': 'SerialPorts[1]:Open(9600)',
  'serialevent': 'SerialPorts[1].EventHandler = function(port, event)\n  \nend',
  'jsonencode': 'json.encode(t)',
  'jsondecode': 'json.decode(str)',
  'b64encode': 'Crypto.Base64Encode("text")',
  'b64decode': 'Crypto.Base64Decode("dGV4dA==")',
  'digest': 'Crypto.Digest("sha256", "data")',
  'hmac': 'Crypto.HMAC("sha256", "key", "data")',
  'md5': 'Crypto.MD5Compute("data")',
  'encrypt': 'Crypto.Encrypt(Crypto.Cipher.AES_128_CBC, key, iv, "data")',
  'logmessage': 'Log.Message("")',
  'logerror': 'Log.Error("")',
  'systemversion': 'print(System.Version)',
  'designstatus': 'local status = Design.GetStatus()',

  // ---- More Q-SYS libraries ----
  'isemulating': 'if System.IsEmulating then\n  \nend',
  'snapshotload': 'Snapshot.Load("Bank", 1)',
  'snapshotsave': 'Snapshot.Save("Bank", 1)',
  'snapshotnames': 'Snapshot.GetNames()',
  'notifysub': 'local id = Notifications.Subscribe("name", function(name, data)\n  \nend)',
  'notifypub': 'Notifications.Publish("name", data)',
  'notifyunsub': 'Notifications.Unsubscribe(id)',
  'dirget': 'dir.get("media/")',
  'emailsend': 'Email.Send{ To = {"user@example.com"}, From = "qsys@example.com", Subject = "Subject", Body = "Body", Server = "mail.example.com" }',
  'qrcode': 'QRCode.GenerateSVG("https://example.com")',
  'mixernew': 'local mixer = Mixer.New("MixerName")',
  'channelgroup': 'ChannelGroup.Index',
  'snmptrap': 'local trap = SNMPTrap.New("trap")',
  'dante': 'local browser = DanteBrowser.New()',
  'uci': 'Uci.SetLayerVisibility("Page 1", "Layer 1", false, "fade")',
  'luaxml': 'local xml = require("LuaXML")',
  'bitstring': 'require("bitstring")',
  'wswrite': 'ws:Write("message")'
};

function insertSnippet(key) {
  if (!cm) return;
  var text = SNIPPETS[key];
  if (text == null) return;
  var ctrl = (P().controls && P().controls[0]) ? P().controls[0].Name : 'ControlName';
  var prop = (P().properties && P().properties[0]) ? P().properties[0].Name : 'Property';
  text = text.split('ControlName').join(ctrl).split('Property').join(prop);

  var doc = cm.getDoc();
  var cur = doc.getCursor();
  var line = doc.getLine(cur.line) || '';
  var before = line.slice(0, cur.ch);
  var rest = line.slice(cur.ch);
  var indent = (line.match(/^\s*/) || [''])[0];
  var lines = text.split('\n');
  for (var i = 1; i < lines.length; i++) if (lines[i].trim()) lines[i] = indent + lines[i];
  var out = lines.join('\n');
  var multi = out.indexOf('\n') >= 0;
  // "inline" = caret at the start of a line or right after an operator / space
  var inline = !before.trim() || /[\s(=,{[]$/.test(before);
  if (multi) {
    if (rest.trim()) out = (cur.ch > 0 ? '\n' + indent : '') + out + '\n' + indent;
    else if (!inline) out = '\n' + indent + out;
  } else if (!rest.trim() && !inline) {
    out = '\n' + indent + out;
  }
  doc.replaceSelection(out, 'end');
  cm.focus();
}

// ---------- Property Ctrl: insert a recognised function from the Script Editor menu ----------
// Returns the char index of a global function definition in the tab code, or -1.
function findPropCtrlFunction(text, name) {
  var re = new RegExp('^[ \\t]*(?:function[ \\t]+' + name + '[ \\t]*\\(|' + name + '[ \\t]*=[ \\t]*function\\b)', 'm');
  var m = re.exec(text);
  return m ? m.index : -1;
}

function insertPropCtrlFunction(name) {
  if (!cm) return;
  var stub = PROPCTRL_FN_STUBS[name];
  if (!stub) return;
  if (!activePropCtrl) showPropertyCtrlTab();

  // same placeholder replacement as the snippet menu: first property / first control
  var ctrl = (P().controls && P().controls[0]) ? P().controls[0].Name : 'ControlName';
  var prop = (P().properties && P().properties[0]) ? P().properties[0].Name : 'Property';
  stub = stub.split('ControlName').join(ctrl).split('Property').join(prop);

  // already defined? jump to the definition instead of adding a duplicate (a second
  // definition would silently win or lose depending on order)
  var at = findPropCtrlFunction(cm.getValue(), name);
  if (at >= 0) {
    var from = cm.posFromIndex(at);
    var header = cm.getLine(from.line) || '';
    cm.setSelection({ line: from.line, ch: 0 }, { line: from.line, ch: header.length });
    cm.scrollIntoView({ line: from.line, ch: 0 }, 60);
    cm.focus();
    return;
  }

  // new global function -> always at the END of the tab code (inserting at the caret
  // could nest it inside another function, where Q-SYS / the exporter would not see it)
  var code = String(P().propertyCtrlCode || '');
  var out = code.trim() ? (code.replace(/\s+$/, '') + '\n\n' + stub + '\n') : (stub + '\n');
  cm.setValue(out);                 // change handler stores it in Project.propertyCtrlCode
  var idx = out.lastIndexOf('function ' + name);
  var pos = cm.posFromIndex(idx < 0 ? out.length : idx);
  cm.setCursor(pos);
  cm.scrollIntoView({ line: pos.line, ch: 0 }, 60);
  cm.focus();
}

// ---------- events ----------
function projectChanged() {
  if (Date.now() < selfEditUntil) return;
  if (activeScript >= P().scripts.length) activeScript = Math.max(0, P().scripts.length - 1);
  renderTabs();
  if (activeOrder) { renderOrderList(); return; }
  const after = activeRectify ? rectifyText()
    : (activePrelude ? preludeText()
      : (activePropCtrl ? propCtrlText() : (P().scripts[activeScript] ? P().scripts[activeScript].code : '')));
  if (cm.getValue() !== after) loadScript();
}

function selectionChanged() { /* this pane ignores the selection */ }

window.addEventListener('DOMContentLoaded', () => {
  initCodeMirror();
  fwInit();
  initTabWheel();
  renderTabs();
  loadScript();
});

// ribbon: switch to this pane's tab while working here
document.addEventListener('mousedown', function () {
  if (TOP && TOP.menuPaneFocus) TOP.menuPaneFocus('script');
}, true);
