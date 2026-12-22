// IPC_Kommunikation.js – cross-iframe accessors + broadcast helpers (top window)
// Window chain: index.html (top) -> MainWindow (GoldenLayout host) -> window iframes
function MW() {
  return document.getElementById('MainWindow') ? document.getElementById('MainWindow').contentWindow : null;
}

function GFX() {
  const mw = MW();
  if (!mw) return null;
  const f = mw.document.getElementById('GraficEditor');
  return f && f.contentWindow || null;
}

function LYR() {
  const mw = MW();
  if (!mw) return null;
  const f = mw.document.getElementById('Layer');
  return f && f.contentWindow || null;
}

function PROPS() {
  const mw = MW();
  if (!mw) return null;
  const f = mw.document.getElementById('Properties');
  return f && f.contentWindow || null;
}

function CTRLP() {
  const mw = MW();
  if (!mw) return null;
  const f = mw.document.getElementById('ControlProperties');
  return f && f.contentWindow || null;
}

function SCRIPTS() {
  const mw = MW();
  if (!mw) return null;
  const f = mw.document.getElementById('ScriptEditor');
  return f && f.contentWindow || null;
}

function PAGES() {
  const mw = MW();
  if (!mw) return null;
  const f = mw.document.getElementById('Pages');
  return f && f.contentWindow || null;
}

function PROCESSEDITOR() {
  const mw = MW();
  if (!mw) return null;
  const f = mw.document.getElementById('ProcessEditor');
  return f && f.contentWindow || null;
}

// Call fn(name, args...) on every existing module window (best effort)
function broadcast(fnName, args) {
  if (window.__qplugQuiet) return;   // MCP bulk batch: one broadcast at the end
  [GFX(), LYR(), PROPS(), CTRLP(), SCRIPTS(), PAGES(), PROCESSEDITOR()].forEach(w => {
    if (w && typeof w[fnName] === 'function') {
      try { w[fnName].apply(w, args || []); } catch (e) { console.error(fnName + ':', e); }
    }
  });
}
