// createProcessEditor.js – Process Editor: embeddable Q-SYS components (GetComponents)
// and their audio wiring (GetWiring), edited as a litegraph node graph.
// The graph is stored in project.process = { nodes:[], links:[] }; the store derives
// project.components + project.wiringText from it (FileManagement.setProcess).
//
// Always present (auto-created, locked – cannot be deleted):
//   - one node per pin from GetPins (project.pins): Plugin In / Plugin Out (audio + serial)
//   - Controls-IN / Controls-OUT: the controls of the Graphic Editor (project.controls)
var graph = null;
var canvas = null;
var canvasEl = null;
var loading = false;
var reconciling = false;
var selfEditUntil = 0;
var syncTimer = null;
var lastSynced = '';

function P() { return TOP.Project; }
function selfEdit() { selfEditUntil = Date.now() + 600; }

// ---------- pin colors (socket + wire) ----------
var PIN_COLORS = {
  audio: '#6fbf73',
  value: '#4aa3df',
  integer: '#3fb8af',
  bool: '#e0a030',
  string: '#b07fd8',
  trigger: '#e06060',
  serial: '#d0c060',
  control: '#9aa0a6'
};
var PIN_COLORS_OFF = {
  audio: '#3d6b40',
  value: '#2c5f85',
  integer: '#2a6b66',
  bool: '#7a5a1c',
  string: '#63477a',
  trigger: '#7a3a3a',
  serial: '#6f6636',
  control: '#5a5f63'
};

// ---------- catalog helpers ----------
var COMP_BY_TYPE = {};
QSYS_PROCESS_COMPONENTS.forEach(function (c) { COMP_BY_TYPE[c.t] = c; });

function compEntry(type) {
  return COMP_BY_TYPE[type] || { n: type, t: type, c: 'audio', p: [], pi: 'none', po: 'none' };
}

function compDefaultProps(entry) {
  var props = {};
  (entry.p || []).forEach(function (p) {
    var v = p.d;
    if (p.ty === 'boolean') v = String(v).toLowerCase() === 'true';
    else if (p.ty === 'integer') { v = parseInt(v, 10); if (isNaN(v)) v = 0; }
    else if (p.ty === 'float') { v = parseFloat(v); if (isNaN(v)) v = 0; }
    props[p.k] = v;
  });
  return props;
}

// Q-SYS audio pin names of an embedded component
function pinNames(rule, props, side) {
  var base = side === 'in' ? 'Input' : 'Output';
  function num(k, d) { var v = parseInt(props[k], 10); return isNaN(v) ? d : v; }
  function seq(n) { var a = []; n = Math.max(1, n); for (var i = 1; i <= n; i++) a.push(base + ' ' + i); return a; }
  // Matrix Mixer: stereo channels are ONE pin each and always follow all mono channels
  // (Q-SYS help: "The stereo input pairs will always appear after all the mono input channels")
  function total(monoKey, monoDef, stereoKey) { return Math.max(1, num(monoKey, monoDef)) + Math.max(0, num(stereoKey, 0)); }
  function mcCount() {
    var t = num('multi_channel_type', 1);
    if (t === 1) return 1;
    if (t === 2) return 2;
    return num('multi_channel_count', 8);
  }
  switch (rule) {
    case 'none': return [];
    case 'one': return [base];
    case 'mc': {
      var n = mcCount();
      if (n === 1) return [base];
      // Q-SYS names the audio pins of a Multi-channel component "Input Channel 1" / "Output Channel 1"
      // (seen in real GetWiring exports, e.g. "internal_gain Input Channel 1", "Passthrough Output Channel 2")
      if (num('multi_channel_type', 1) === 3) {
        var list = [];
        for (var mi = 1; mi <= n; mi++) list.push(base + ' Channel ' + mi);
        return list;
      }
      return seq(n);
    }
    case 'n_inputs': return seq(total('n_inputs', 8, 'n_stereo_inputs'));
    case 'n_outputs':
      // output count 0 is allowed (Bin Loop: 0 to 128) -> no pins at all
      if (num('n_outputs', 8) < 1) return [];
      return seq(total('n_outputs', 8, 'n_stereo_outputs'));
    case 'n_channels': return seq(num('n_channels', 2));
    case 'n_rooms':
      // Room Combiner: Type = Stereo gives left + right channel pins per room
      return seq(num('n_rooms', 2) * (num('multi_channel_type', 1) === 2 ? 2 : 1));
    case 'crossfade':
      if (side === 'in') return ['Input A', 'Input B'];
      return mcCount() === 1 ? ['Output'] : seq(mcCount());
    case 'bands': {
      var n = num('n_bands', 3);
      var names = {
        2: ['High', 'Low'],
        3: ['High', 'Mid', 'Low'],
        4: ['High', 'Mid-High', 'Mid', 'Low'],
        5: ['High', 'Mid-High', 'Mid', 'Low', 'Sub'],
        6: ['High', 'Mid-High', 'Mid', 'Low-Mid', 'Low', 'Sub']
      };
      return names[n] || names[3];
    }
    case 'taps': {
      var taps = Math.max(1, num('n_taps', 1));
      var ch = mcCount();
      var out = [];
      for (var t = 1; t <= taps; t++) for (var c = 1; c <= ch; c++) out.push('Tap ' + t + ' Channel ' + c);
      return out;
    }
  }
  return [];
}

var PIN_PROPS = ['n_inputs', 'n_outputs', 'n_stereo_inputs', 'n_stereo_outputs', 'n_channels', 'n_rooms', 'multi_channel_type', 'multi_channel_count', 'n_taps', 'n_bands'];

// Q-SYS Matrix Mixer: a stereo channel is ONE pin that looks like a mono pin (Q-SYS only
// shows "mono/stereo" in the hover tooltip), and stereo pins always come after the mono
// pins. The "(Mono)/(Stereo)" suffix is a preview-only socket LABEL — `name` stays the real
// Q-SYS pin name ("Input 9") so GetWiring keeps exporting valid pin references.
function audioSockets(entry, props, side) {
  var names;
  if (entry.t === 'meter2' && side === 'in') {
    // Q-SYS True Peak / RMS Meter: plain input pin names (mono "Input", multi-channel "Input 1", "Input 2", ...)
    // (real GetWiring: component named "Peak" pin "Input 1" shows up as "Peak Input 1")
    var mc = parseInt(props.multi_channel_type, 10) || 1;
    var cnt = mc === 1 ? 1 : (mc === 2 ? 2 : (parseInt(props.multi_channel_count, 10) || 8));
    names = [];
    if (cnt === 1) names.push('Input');
    else for (var mi = 1; mi <= cnt; mi++) names.push('Input ' + mi);
  } else {
    names = pinNames(side === 'in' ? entry.pi : entry.po, props, side);
  }
  var key = side === 'in' ? 'n_stereo_inputs' : 'n_stereo_outputs';
  var hasStereo = (entry.p || []).some(function (p) { return p.k === key; });
  if (!hasStereo) return names.map(function (n) { return { name: n, type: 'audio' }; });
  var stereo = Math.max(0, parseInt(props[key], 10) || 0);
  var mono = Math.max(0, names.length - stereo);
  return names.map(function (n, i) {
    return { name: n, type: 'audio', label: n + (i >= mono ? ' (Stereo)' : ' (Mono)') };
  });
}

// ---------- sync to the project store ----------
var syncSilent = false;

function syncToStore(silent) {
  if (loading || reconciling) return;
  if (silent) syncSilent = true;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(function () { syncTimer = null; doSync(); }, 250);
}

function doSync() {
  if (loading || reconciling) return;
  var silent = syncSilent;
  syncSilent = false;
  if (!silent) selfEdit();
  var data = serializeGraph();
  lastSynced = JSON.stringify(data);
  TOP.setProcess(data, silent);
}

function serializeGraph() {
  var nodes = [];
  (graph._nodes || []).forEach(function (n) {
    if (n.kind === 'comp') {
      var props = {};
      // internal keys (__pins = enabled control pins) are not Q-SYS component properties
      Object.keys(n.properties).forEach(function (k) {
        if (k === 'name' || k.indexOf('__') === 0) return;
        props[k] = n.properties[k];
      });
      nodes.push({
        id: n.id, kind: 'comp', name: n.properties.name, type: n.compType, props: props,
        pins: Object.keys(n.properties.__pins || {}),   // enabled control pins (exported as runtime Lua)
        x: Math.round(n.pos[0]), y: Math.round(n.pos[1])
      });
    } else if (n.kind === 'pin') {
      nodes.push({
        id: n.id, kind: 'pin', dir: n.properties.dir, name: n.properties.pin,
        domain: n.properties.domain || '',
        x: Math.round(n.pos[0]), y: Math.round(n.pos[1])
      });
    } else if (n.kind === 'controls') {
      nodes.push({
        id: n.id, kind: 'controls', dir: n.properties.dir,
        x: Math.round(n.pos[0]), y: Math.round(n.pos[1])
      });
    }
  });
  var links = [];
  (graph._nodes || []).forEach(function (n) {
    (n.outputs || []).forEach(function (out) {
      (out.links || []).forEach(function (li) {
        var l = graph.links[li];
        if (!l) return;
        var t = graph.getNodeById(l.target_id);
        if (!t || !t.inputs || !t.inputs[l.target_slot]) return;
        links.push({ from: n.id, fromPin: out.name, to: t.id, toPin: t.inputs[l.target_slot].name });
      });
    });
  });
  return { nodes: nodes, links: links };
}

// ---------- socket helper (keeps existing links by pin name) ----------
// ins / outs: arrays of { name, type }
function applySockets(node, ins, outs) {
  var saved = [];
  if (graph) {
    (node.inputs || []).forEach(function (inp) {
      if (inp.link == null) return;
      var link = graph.links[inp.link];
      if (!link) return;
      var src = graph.getNodeById(link.origin_id);
      if (src && src.outputs && src.outputs[link.origin_slot]) {
        saved.push({ dir: 'in', pin: inp.name, other: src, otherPin: src.outputs[link.origin_slot].name });
      }
    });
    (node.outputs || []).forEach(function (out) {
      (out.links || []).slice().forEach(function (li) {
        var link = graph.links[li];
        if (!link) return;
        var dst = graph.getNodeById(link.target_id);
        if (dst && dst.inputs && dst.inputs[link.target_slot]) {
          saved.push({ dir: 'out', pin: out.name, other: dst, otherPin: dst.inputs[link.target_slot].name });
        }
      });
    });
  }
  while ((node.inputs || []).length) node.removeInput(node.inputs.length - 1);
  while ((node.outputs || []).length) node.removeOutput(node.outputs.length - 1);
  ins.forEach(function (s) {
    var inp = node.addInput(s.name, s.type);
    if (inp && s.label != null) inp.label = s.label;
  });
  outs.forEach(function (s) {
    var outp = node.addOutput(s.name, s.type);
    if (outp && s.label != null) outp.label = s.label;
  });
  saved.forEach(function (s) {
    if (s.dir === 'in') {
      var i = node.findInputSlot(s.pin);
      var o = s.other.findOutputSlot(s.otherPin);
      if (i >= 0 && o >= 0) s.other.connect(o, node, i);
    } else {
      var o2 = node.findOutputSlot(s.pin);
      var i2 = s.other.findInputSlot(s.otherPin);
      if (o2 >= 0 && i2 >= 0) node.connect(o2, s.other, i2);
    }
  });
}

// ---------- Q-SYS component node ----------
function QCompNode() { }

QCompNode.prototype.rebuildPins = function () {
  var entry = compEntry(this.compType);
  var ins = audioSockets(entry, this.properties, 'in');
  var outs = audioSockets(entry, this.properties, 'out');
  // control pins: ONLY the exportable control pins enabled in the Properties pane
  // (concrete Q-SYS controls of the component, wired as runtime Lua on export).
  // Components without exportable control pins (or none enabled) show no control pins.
  var enabled = this.properties.__pins || {};
  controlWiringPins(this.compType, this.properties).forEach(function (p) {
    if (!enabled[p.pin]) return;
    ins.push({ name: p.pin, type: p.kind });
    outs.push({ name: p.pin, type: p.kind });
  });
  applySockets(this, ins, outs);
  var rows = Math.max(ins.length, outs.length);
  this.size[1] = Math.max(46, 26 + rows * 20 + 14);
  // width: input labels are drawn left, output labels right – reserve room for both
  var longestIn = 0, longestOut = 0;
  ins.forEach(function (s) { longestIn = Math.max(longestIn, String(s.label || s.name).length); });
  outs.forEach(function (s) { longestOut = Math.max(longestOut, String(s.label || s.name).length); });
  this.size[0] = Math.min(460, Math.max(170, Math.round((longestIn + longestOut) * 6.6) + 34));
};

QCompNode.prototype.onAdded = function () {
  // nodes created from the litegraph context menu have no name yet
  if (!this.properties.name) {
    this.properties.name = uniqueCompName(compEntry(this.compType).n);
    this.title = this.properties.name;
  }
};

QCompNode.prototype.onPropertyChanged = function (name, value) {
  if (name === 'name') {
    var v = String(value || '').replace(/\s+/g, '_').replace(/[^A-Za-z0-9_]/g, '');
    if (!v) v = 'Comp';
    this.properties.name = v;
    this.title = v;
  } else if (PIN_PROPS.indexOf(name) >= 0) {
    this.rebuildPins();
  }
  this.setDirtyCanvas(true, true);
  syncToStore();
};

QCompNode.prototype.onDrawForeground = function (ctx) {
  if (this.flags.collapsed) return;
  ctx.save();
  ctx.font = '10px Consolas, monospace';
  ctx.fillStyle = '#6f7f90';
  ctx.fillText(this.compType || '', 8, this.size[1] - 5);
  ctx.restore();
};

function makeCompClass(entry) {
  function Node(title) {
    LGraphNode.call(this, title || entry.n);
    this.kind = 'comp';
    this.compType = entry.t;
    this.properties = { name: '' };
    var defs = compDefaultProps(entry);
    Object.keys(defs).forEach(function (k) { this.properties[k] = defs[k]; }, this);
    this.properties_info = [];
    (entry.p || []).forEach(function (p) {
      this.properties_info.push({
        name: p.k,
        type: (p.ty === 'integer' || p.ty === 'float') ? 'number' : (p.ty === 'boolean' ? 'boolean' : 'text'),
        tip: p.q + (p.r ? ' (' + p.r + ')' : '')
      });
    }, this);
    this.size = [190, 50];
    this.color = '#2a3440';
    this.bgcolor = '#1e242b';
    this.boxcolor = '#3d5a78';
    this.rebuildPins();
  }
  Node.title = entry.n;
  Node.desc = entry.t;
  Node.prototype = Object.create(QCompNode.prototype);
  Node.prototype.constructor = Node;
  return Node;
}

// ---------- plugin pin node (GetPins) – locked ----------
function QPinNode(title) {
  LGraphNode.call(this, title || 'Plugin Pin');
  this.kind = 'pin';
  this.locked = true;
  this.block_delete = true;
  this.removable = false;
  this.properties = { dir: 'in', pin: '', domain: '' };
  this.size = [150, 40];
  this.color = '#2d4a2d';
  this.bgcolor = '#1b2a1b';
  this.boxcolor = '#3d6b3d';
  this.applyPin();
}
QPinNode.title = 'Plugin Pin';
QPinNode.desc = 'plugin pin';
QPinNode.prototype.applyPin = function () {
  var name = this.properties.pin || '(pin)';
  var type = this.properties.domain === 'serial' ? 'serial' : 'audio';
  this.pinKey = this.properties.dir + '|' + this.properties.pin;
  if (this.properties.dir === 'in') {
    // plugin input pin = signal source -> output socket
    applySockets(this, [], [{ name: name, type: type }]);
    this.title = 'Plugin In: ' + name;
    this.color = type === 'serial' ? '#4a442d' : '#2d4a2d';
    this.bgcolor = type === 'serial' ? '#2a261b' : '#1b2a1b';
    this.boxcolor = type === 'serial' ? '#6b633d' : '#3d6b3d';
  } else {
    applySockets(this, [{ name: name, type: type }], []);
    this.title = 'Plugin Out: ' + name;
    this.color = type === 'serial' ? '#4a3f2d' : '#4a2d2d';
    this.bgcolor = type === 'serial' ? '#2a241b' : '#2a1b1b';
    this.boxcolor = type === 'serial' ? '#6b5f3d' : '#6b3d3d';
  }
  this.size[1] = 40;
};
QPinNode.prototype.onPropertyChanged = function () {
  this.applyPin();
  this.setDirtyCanvas(true, true);
  syncToStore();
};

// ---------- Controls-IN / Controls-OUT (controls of the Graphic Editor) – locked ----------
function QControlsNode(title) {
  LGraphNode.call(this, title || 'Controls');
  this.kind = 'controls';
  this.locked = true;
  this.block_delete = true;
  this.removable = false;
  this.properties = { dir: 'in' };
  this.size = [170, 60];
  this.applyControls();
}
QControlsNode.title = 'Controls';
QControlsNode.desc = 'plugin controls (GetControls)';
// Q-SYS control pins: one pin per control; an array control (Count > 1 or property driven)
// gets one pin PER ELEMENT, named "Name 1" … "Name N" (Q-SYS numbers the array elements,
// same names as the layout entries)
function controlSocketNames() {
  return controlSocketList(P().controls, P().properties).map(function (x) { return x.pin; });
}
QControlsNode.prototype.applyControls = function () {
  var ctrls = controlSocketNames();
  var sig = this.properties.dir + '|' + ctrls.join('|');
  if (this._ctrlSig === sig) { this.setDirtyCanvas(true, true); return; }
  this._ctrlSig = sig;
  var socks = ctrls.map(function (n) { return { name: n, type: 'control' }; });
  if (this.properties.dir === 'in') {
    applySockets(this, [], socks);
    this.title = 'Controls-IN';
    this.color = '#4a3f2d';
    this.bgcolor = '#2a241b';
    this.boxcolor = '#7a6a4d';
  } else {
    applySockets(this, socks, []);
    this.title = 'Controls-OUT';
    this.color = '#2d3f4a';
    this.bgcolor = '#1b242a';
    this.boxcolor = '#4d6a7a';
  }
  var longest = 0;
  ctrls.forEach(function (n) { longest = Math.max(longest, String(n).length); });
  this.size[0] = Math.min(360, Math.max(170, Math.round(longest * 6.6) + 34));
  this.size[1] = Math.max(46, 26 + Math.max(1, ctrls.length) * 20 + 14);
};
QControlsNode.prototype.onPropertyChanged = function () {
  this.applyControls();
  this.setDirtyCanvas(true, true);
};

// ---------- graph ----------
function registerNodeTypes() {
  QSYS_PROCESS_COMPONENTS.forEach(function (entry) {
    LiteGraph.registerNodeType('qsys/' + entry.t, makeCompClass(entry));
  });
  LiteGraph.registerNodeType('qsys/plugin_pin', QPinNode);
  LiteGraph.registerNodeType('qsys/controls_in', QControlsNode);
  LiteGraph.registerNodeType('qsys/controls_out', QControlsNode);
}

function uniqueCompName(base) {
  var used = {};
  (graph._nodes || []).forEach(function (n) { if (n.kind === 'comp') used[n.properties.name] = true; });
  base = String(base || 'Comp').replace(/[^A-Za-z0-9]/g, '') || 'Comp';
  var i = 1, name;
  do { name = base + i++; } while (used[name]);
  return name;
}

function viewCenter() {
  var rect = canvasEl.getBoundingClientRect();
  if (rect.width < 5 || rect.height < 5) return null; // hidden tab -> cascade instead
  var scale = canvas.ds.scale || 1;
  return [
    Math.round(-canvas.ds.offset[0] + rect.width / 2 / scale - 90),
    Math.round(-canvas.ds.offset[1] + rect.height / 2 / scale - 30)
  ];
}

function cascadePos() {
  var n = (graph._nodes || []).length;
  return [60 + (n % 4) * 220, 60 + Math.floor(n / 4) * 120];
}

// avoid stacking new nodes exactly on top of each other
function freePos(pos) {
  var p = [pos[0], pos[1]];
  var tries = 0;
  while (tries < 40) {
    var clash = (graph._nodes || []).some(function (n) {
      return Math.abs(n.pos[0] - p[0]) < 24 && Math.abs(n.pos[1] - p[1]) < 20;
    });
    if (!clash) break;
    p[0] += 210;
    p[1] += 30;
    tries++;
  }
  return p;
}

function addCompNode(compType, x, y) {
  var entry = compEntry(compType);
  var node = LiteGraph.createNode('qsys/' + entry.t);
  if (!node) return null;
  node.properties.name = uniqueCompName(entry.n);
  node.title = node.properties.name;
  var pos = (x == null) ? freePos(viewCenter() || cascadePos()) : [x, y];
  node.pos = pos;
  graph.add(node);
  canvas.selectNode(node, true);
  syncToStore();
  return node;
}

// ---------- derived nodes: plugin pins + Controls-IN/OUT ----------
function makePinNode(dir, pinName, domain) {
  var node = LiteGraph.createNode('qsys/plugin_pin');
  if (!node) return null;
  node.properties.dir = dir;
  node.properties.pin = pinName || '';
  node.properties.domain = domain || '';
  node.applyPin();
  return node;
}

function overlaps(a, b) {
  if (a === b) return false;
  var aw = a.size ? a.size[0] : 150, ah = a.size ? a.size[1] : 50;
  var bw = b.size ? b.size[0] : 150, bh = b.size ? b.size[1] : 50;
  return a.pos[0] < b.pos[0] + bw && b.pos[0] < a.pos[0] + aw &&
         a.pos[1] < b.pos[1] + bh && b.pos[1] < a.pos[1] + ah;
}

// move a locked node down until it does not cover another locked node
function nudgeIfOverlapping(node) {
  var tries = 0;
  while (tries < 30 && (graph._nodes || []).some(function (o) { return o.locked && overlaps(node, o); })) {
    node.pos[1] += 60;
    tries++;
  }
}

function syncDerivedNodes() {
  if (!graph) return;
  reconciling = true;
  var changed = false;
  try {
    var pins = (P().pins || []);
    var wantIn = [], wantOut = [];
    pins.forEach(function (p) {
      var item = { name: p.Name, domain: p.Domain || '' };
      if (p.Direction === 'output') wantOut.push(item); else wantIn.push(item);
    });
    // one node per pin, matched by direction + index (rename keeps the link)
    ['in', 'out'].forEach(function (dir) {
      var want = dir === 'in' ? wantIn : wantOut;
      var nodes = (graph._nodes || []).filter(function (n) { return n.kind === 'pin' && n.properties.dir === dir; });
      while (nodes.length > want.length) {
        var extra = nodes.pop();
        graph.remove(extra);
        changed = true;
      }
      while (nodes.length < want.length) {
        var node = makePinNode(dir, want[nodes.length].name, want[nodes.length].domain);
        node.pos = dir === 'in' ? [40, 80 + nodes.length * 70] : [860, 80 + nodes.length * 70];
        graph.add(node);
        nodes.push(node);
        changed = true;
      }
      nodes.forEach(function (n, i) {
        var w = want[i];
        if (n.properties.pin !== w.name || (n.properties.domain || '') !== w.domain) {
          n.properties.pin = w.name;
          n.properties.domain = w.domain;
          n.applyPin();
          changed = true;
        }
      });
    });
    // Controls-IN / Controls-OUT always present
    ['in', 'out'].forEach(function (dir) {
      var n = (graph._nodes || []).find(function (x) { return x.kind === 'controls' && x.properties.dir === dir; });
      if (!n) {
        n = LiteGraph.createNode('qsys/controls_' + dir);
        if (!n) return;
        n.properties.dir = dir;
        n.pos = dir === 'in' ? [40, 80 + wantIn.length * 70 + 30] : [860, 80 + wantOut.length * 70 + 30];
        graph.add(n);
        changed = true;
      }
      n.applyControls();
      nudgeIfOverlapping(n);
    });
  } finally {
    reconciling = false;
  }
  if (changed) syncToStore(true);   // derived nodes are not a user edit -> no undo step
}

function loadFromProject() {
  loading = true;
  try {
    graph.clear();
    var proc = P().process || { nodes: [], links: [] };
    var map = {};
    (proc.nodes || []).forEach(function (n) {
      var node = null;
      if (n.kind === 'comp') {
        var entry = compEntry(n.type);
        node = LiteGraph.createNode('qsys/' + entry.t);
        if (!node) return;
        node.properties.name = n.name || entry.t;
        node.title = node.properties.name;
        Object.keys(n.props || {}).forEach(function (k) {
          if (Object.prototype.hasOwnProperty.call(node.properties, k)) node.properties[k] = n.props[k];
        });
        if (Array.isArray(n.pins) && n.pins.length) {
          node.properties.__pins = {};
          n.pins.forEach(function (p) { node.properties.__pins[p] = true; });
        }
        node.rebuildPins();
      } else if (n.kind === 'pin') {
        node = makePinNode(n.dir || 'in', n.name || '', n.domain || '');
      } else if (n.kind === 'controls') {
        node = LiteGraph.createNode('qsys/controls_' + (n.dir === 'out' ? 'out' : 'in'));
        if (!node) return;
        node.properties.dir = n.dir === 'out' ? 'out' : 'in';
        node.applyControls();
      }
      if (!node) return;
      node.pos = [n.x || 0, n.y || 0];
      graph.add(node);
      map[n.id] = node;
    });
    var deadLinks = 0;
    (proc.links || []).forEach(function (l) {
      var a = map[l.from], b = map[l.to];
      if (!a || !b) { deadLinks++; return; }
      var o = a.findOutputSlot(l.fromPin);
      var i = b.findInputSlot(l.toPin);
      if (o >= 0 && i >= 0) a.connect(o, b, i); else deadLinks++;
    });
    lastSynced = JSON.stringify(proc);
    // links whose pins no longer exist (e.g. old placeholder control pins) are dropped:
    // the graph is the truth, only what exists on the nodes can be exported
    if (deadLinks > 0) setTimeout(function () { syncToStore(true); }, 0);
  } finally {
    loading = false;
  }
  syncDerivedNodes();
  needsFit = true;
  refreshEditor();
}

// ---------- selection -> store (Control Properties shows the node) ----------
function pushSelection() {
  var sel = canvas.selected_nodes || {};
  var ids = Object.keys(sel).map(function (k) { return sel[k].id; });
  TOP.setProcessSelection(ids);
}

function deleteSelected() {
  var sel = canvas.selected_nodes || {};
  var any = false;
  Object.keys(sel).forEach(function (id) {
    var n = sel[id];
    if (n && !n.locked) { graph.remove(n); any = true; }
  });
  if (any) syncToStore();
}

// ---------- API for the Control Properties pane ----------
// "1 - 512*" / "1 to 128" / "-100 - 20"  ->  { kind:'range', min, max }
// "0 - Not Banked 1 - Automatic 2 - ..." ->  { kind:'enum', options:[{value,label}] }
function parsePropRange(p) {
  var r = String(p.r || '').trim();
  var res = { kind: null, min: null, max: null, step: null, options: null };
  if (!r) return res;
  var re = /(^|\s)(-?(?:\d+(?:\.\d+)?|\.\d+))\s+-\s+/g;
  var marks = [], m;
  while ((m = re.exec(r))) {
    marks.push({ value: parseFloat(m[2]), start: m.index + m[1].length, labelStart: re.lastIndex });
  }
  if (marks.length >= 2) {
    var opts = [];
    for (var i = 0; i < marks.length; i++) {
      var end = (i + 1 < marks.length) ? marks[i + 1].start : r.length;
      var label = r.slice(marks[i].labelStart, end).trim();
      opts.push({ value: marks[i].value, label: label || String(marks[i].value) });
    }
    res.kind = 'enum';
    res.options = opts;
    return res;
  }
  var mm = r.match(/^(-?(?:\d+(?:\.\d+)?|\.\d+))\s*(?:-|to|\.\.)\s*(-?(?:\d+(?:\.\d+)?|\.\d+))/i);
  if (mm) {
    res.kind = 'range';
    res.min = parseFloat(mm[1]);
    res.max = parseFloat(mm[2]);
    res.step = (p.ty === 'integer') ? 1 : 'any';
    return res;
  }
  return res;
}

function prettyKey(k) {
  return String(k || '').replace(/[_\-.]+/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
}

function propDefault(p) {
  var d = p.d;
  if (p.ty === 'boolean') return String(d).toLowerCase() === 'true';
  if (p.ty === 'integer') { var i = parseInt(d, 10); return isNaN(i) ? null : i; }
  if (p.ty === 'float') { var f = parseFloat(d); return isNaN(f) ? null : f; }
  return (d == null) ? '' : String(d);
}

// Range of a catalog property; the documented default is ALWAYS allowed.
// (e.g. Matrix Mixer "Stereo" is documented "1 - 256*" but defaults to 0, so 0 must stay reachable)
function propBounds(p) {
  var rng = parsePropRange(p);
  if (rng.kind === 'range') {
    var d = propDefault(p);
    if (typeof d === 'number' && !isNaN(d)) {
      if (rng.min != null && d < rng.min) rng.min = d;
      if (rng.max != null && d > rng.max) rng.max = d;
    }
  }
  return rng;
}

function getNodeInfo(id) {
  var n = (graph._nodes || []).find(function (x) { return x.id === id; });
  if (!n) return null;
  if (n.kind === 'comp') {
    var entry = compEntry(n.compType);
    var props = [{
      key: 'name', label: 'Component name', luaKey: 'name', type: 'text', value: n.properties.name,
      tip: 'Name used in GetComponents / GetWiring (no spaces)'
    }];
    (entry.p || []).forEach(function (p) {
      var rng = propBounds(p);
      var isNum = (p.ty === 'integer' || p.ty === 'float');
      var type = (p.ty === 'boolean') ? 'boolean' : (p.ty === 'string' ? 'text' : (rng.kind === 'enum' ? 'enum' : 'number'));
      var tip = p.k;
      if (p.r) tip += '  ·  ' + p.r;
      if (p.no) tip += '  ·  ' + p.no;
      props.push({
        key: p.k,
        label: p.q || prettyKey(p.k),
        luaKey: p.k,
        type: type,
        value: n.properties[p.k],
        default: propDefault(p),
        range: p.r || '',
        notes: p.no || '',
        min: rng.min,
        max: rng.max,
        step: rng.step,
        options: rng.options,
        integer: p.ty === 'integer',
        pin: PIN_PROPS.indexOf(p.k) >= 0,
        tip: tip
      });
    });
    var wiringPins = controlWiringPins(entry.t, n.properties);
    var enabledPins = n.properties.__pins || {};
    return {
      id: n.id, kind: 'comp',
      title: 'Process Component: ' + n.properties.name,
      info: entry.n + '  ·  type "' + entry.t + '"  ·  ' + (n.inputs || []).length + ' in / ' + (n.outputs || []).length + ' out',
      props: props,
      noProps: !(entry.p && entry.p.length),
      // exportable control pins (checkboxes in the Properties pane; enabled pins are
      // shown on the node and wired as runtime Lua on export)
      controlPins: wiringPins.map(function (p) { return { pin: p.pin, lua: p.lua, kind: p.kind, enabled: !!enabledPins[p.pin] }; }),
      controls: wiringPins.map(function (p) { return { name: p.pin, type: p.kind, dir: 'both' }; })
    };
  }
  if (n.kind === 'pin') {
    var dom = n.properties.domain === 'serial' ? 'serial' : 'audio';
    return {
      id: n.id, kind: 'pin',
      title: (n.properties.dir === 'in' ? 'Plugin Input Pin: ' : 'Plugin Output Pin: ') + n.properties.pin,
      info: (dom === 'serial' ? 'Serial pin' : 'Audio pin') + ' from GetPins (Plugin Properties) · locked',
      props: [
        { key: 'pin', label: 'Pin name', type: 'text', value: n.properties.pin, readonly: true },
        { key: 'domain', label: 'Domain', type: 'text', value: dom, readonly: true }
      ]
    };
  }
  if (n.kind === 'controls') {
    var ctrls = controlSocketNames();
    return {
      id: n.id, kind: 'controls',
      title: n.title,
      info: 'Controls of the Graphic Editor (GetControls) – locked · ' + ctrls.length + ' pin' + (ctrls.length === 1 ? '' : 's'),
      props: [{ key: 'controls', label: 'Pins', type: 'text', value: ctrls.join(', ') || '(no controls yet)', readonly: true }]
    };
  }
  return null;
}

function setNodeProperty(id, key, value) {
  var n = (graph._nodes || []).find(function (x) { return x.id === id; });
  if (!n || n.kind !== 'comp') return;
  if (key.indexOf('__pin:') === 0) {
    // enable / disable an exportable control pin on the node
    var pin = key.slice(6);
    n.properties.__pins = n.properties.__pins || {};
    if (value) n.properties.__pins[pin] = true;
    else delete n.properties.__pins[pin];
    if (!Object.keys(n.properties.__pins).length) delete n.properties.__pins;
    n.rebuildPins();
  } else if (key === 'name') {
    var v = String(value || '').replace(/\s+/g, '_').replace(/[^A-Za-z0-9_]/g, '') || 'Comp';
    n.properties.name = v;
    n.title = v;
  } else {
    var entry = compEntry(n.compType);
    var def = (entry.p || []).find(function (p) { return p.k === key; });
    if (def) {
      var rng = propBounds(def);
      if (def.ty === 'boolean') {
        value = !!value;
      } else if (def.ty === 'integer' || def.ty === 'float') {
        var num = (def.ty === 'integer') ? parseInt(value, 10) : parseFloat(value);
        if (isNaN(num)) num = 0;
        if (rng.kind === 'range') {
          if (rng.min != null && num < rng.min) num = rng.min;
          if (rng.max != null && num > rng.max) num = rng.max;
        }
        if (def.ty === 'integer') num = Math.round(num);
        value = num;
      } else {
        value = String(value == null ? '' : value);
      }
    }
    n.properties[key] = value;
    if (PIN_PROPS.indexOf(key) >= 0) n.rebuildPins();
  }
  n.setDirtyCanvas(true, true);
  syncToStore();
}

// ---------- sidebar ----------
function renderCompList(filter) {
  var host = document.getElementById('compList');
  if (!host) return;
  host.innerHTML = '';
  var f = String(filter || '').trim().toLowerCase();
  var cats = [['audio', 'Audio'], ['control', 'Control'], ['monitor', 'Monitor'], ['storage', 'Storage']];
  var total = 0;
  cats.forEach(function (cat) {
    var items = QSYS_PROCESS_COMPONENTS.filter(function (x) {
      if (x.c !== cat[0]) return false;
      if (!f) return true;
      return x.n.toLowerCase().indexOf(f) >= 0 || x.t.indexOf(f) >= 0;
    });
    if (!items.length) return;
    var h = document.createElement('div');
    h.className = 'comp-cat';
    h.textContent = cat[1];
    host.appendChild(h);
    items.forEach(function (x) {
      var it = document.createElement('div');
      it.className = 'comp-item';
      it.textContent = x.n;
      it.title = x.t + '  —  click to add, or drag onto the canvas';
      it.draggable = true;
      it.addEventListener('click', function () { addCompNode(x.t); });
      it.addEventListener('dragstart', function (e) {
        e.dataTransfer.setData('application/x-qplug-comp', x.t);
        e.dataTransfer.setData('text/plain', x.t);
        e.dataTransfer.effectAllowed = 'copy';
      });
      host.appendChild(it);
      total++;
    });
  });
  if (!total) {
    var e = document.createElement('div');
    e.className = 'comp-empty';
    e.textContent = 'No component matches.';
    host.appendChild(e);
  }
}

// ---------- zoom controls (same behavior as the Graphic Editor) ----------
function setZoom(s) {
  if (!canvas) return;
  s = Math.max(0.2, Math.min(3, s));
  var rect = canvasEl.getBoundingClientRect();
  var cx = rect.width / 2, cy = rect.height / 2;
  var old = canvas.ds.scale || 1;
  var gx = cx / old - canvas.ds.offset[0];
  var gy = cy / old - canvas.ds.offset[1];
  canvas.ds.scale = s;
  canvas.ds.offset[0] = cx / s - gx;
  canvas.ds.offset[1] = cy / s - gy;
  canvas.setDirty(true, true);
}

function focusSearch() { var s = document.getElementById('compSearch'); if (s) { s.focus(); s.select(); } }

function zoomIn() { setZoom((canvas.ds.scale || 1) * 1.25); }
function zoomOut() { setZoom((canvas.ds.scale || 1) / 1.25); }
function startView() { fitGraph(); }

// ---------- fit / refresh ----------
var needsFit = true;

function fitGraph() {
  if (!canvas || !graph) return;
  var rect = canvasEl.getBoundingClientRect();
  if (rect.width < 5 || rect.height < 5) { needsFit = true; return; }
  var nodes = graph._nodes || [];
  if (!nodes.length) {
    canvas.ds.scale = 1;
    canvas.ds.offset[0] = 0;
    canvas.ds.offset[1] = 0;
    canvas.setDirty(true, true);
    return;
  }
  var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  nodes.forEach(function (n) {
    minX = Math.min(minX, n.pos[0]);
    minY = Math.min(minY, n.pos[1]);
    maxX = Math.max(maxX, n.pos[0] + (n.size ? n.size[0] : 150));
    maxY = Math.max(maxY, n.pos[1] + (n.size ? n.size[1] : 50));
  });
  var pad = 40;
  var w = Math.max(1, maxX - minX + pad * 2);
  var h = Math.max(1, maxY - minY + pad * 2);
  var scale = Math.min(1.2, Math.max(0.2, Math.min(rect.width / w, rect.height / h)));
  canvas.ds.scale = scale;
  canvas.ds.offset[0] = pad / scale - minX;
  canvas.ds.offset[1] = pad / scale - minY;
  canvas.setDirty(true, true);
}

// called by MainWindow when the tab becomes visible + polled (hidden tab = 0px canvas)
function refreshEditor() {
  if (!canvas || !canvasEl) return;
  var rect = canvasEl.getBoundingClientRect();
  if (rect.width < 5 || rect.height < 5) return;
  var dpr = window.devicePixelRatio || 1;
  if (canvasEl.width !== Math.floor(rect.width * dpr) || canvasEl.height !== Math.floor(rect.height * dpr)) {
    canvas.resize();
  }
  if (needsFit) { needsFit = false; fitGraph(); }
}
setInterval(refreshEditor, 400);

// ---------- events from the store ----------
function projectChanged() {
  syncDerivedNodes();     // always keep pin / controls nodes in sync with the project
  if (Date.now() < selfEditUntil) return;
  var s = JSON.stringify(P().process || { nodes: [], links: [] });
  if (s !== lastSynced) loadFromProject();
}

function selectionChanged() { /* this pane owns the process selection */ }

// ---------- init ----------
var GRID_IMG = "data:image/svg+xml;utf8," + encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24'><path d='M24 0H0V24' fill='none' stroke='#2a2a2a' stroke-width='1'/></svg>"
);

function initGraph() {
  graph = new LGraph();
  canvasEl = document.getElementById('graphcanvas');
  canvas = new LGraphCanvas(canvasEl, graph);

  // drag & drop from the component sidebar onto the canvas
  canvasEl.addEventListener('dragover', function (e) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  });
  canvasEl.addEventListener('drop', function (e) {
    e.preventDefault();
    var type = '';
    try {
      type = e.dataTransfer.getData('application/x-qplug-comp') || e.dataTransfer.getData('text/plain');
    } catch (err) { }
    if (!type || !COMP_BY_TYPE[type]) return;
    var p = canvas.convertEventToCanvasOffset(e);
    var node = addCompNode(type, p[0], p[1]);
    if (node) {
      // center the node under the cursor
      node.pos[0] = p[0] - node.size[0] / 2;
      node.pos[1] = p[1] - 14;
      node.setDirtyCanvas(true, true);
      canvas.setDirty(true, true);
      syncToStore();
    }
  });

  LiteGraph.WIDGET_BGCOLOR = '#242424';
  LiteGraph.WIDGET_TEXT_COLOR = '#c9c9c9';
  LiteGraph.WIDGET_OUTLINE_COLOR = '#383838';
  LiteGraph.NODE_BOX_OUTLINE_COLOR = '#ffffff55';
  LiteGraph.NODE_DEFAULT_COLOR = '#2a3440';
  LiteGraph.NODE_DEFAULT_BGCOLOR = '#1e242b';
  LiteGraph.NODE_DEFAULT_BOXCOLOR = '#3d5a78';
  LiteGraph.NODE_DEFAULT_SHAPE = 'round';
  LiteGraph.NODE_TITLE_COLOR = '#c9c9c9';
  LiteGraph.NODE_SELECTED_TITLE_COLOR = '#ffffff';
  LiteGraph.NODE_TEXT_COLOR = '#b5b5b5';
  LiteGraph.NODE_TITLE_HEIGHT = 24;
  LiteGraph.DEFAULT_SHADOW_COLOR = 'rgba(0,0,0,0.35)';
  LiteGraph.LINK_COLOR = PIN_COLORS.audio;
  LiteGraph.CONNECTING_LINK_COLOR = '#7aa7ff';
  LiteGraph.NODE_TEXT_SIZE = 12;
  LiteGraph.alt_drag_do_clone_nodes = true;

  // wire colors per pin type
  LGraphCanvas.link_type_colors = {
    audio: PIN_COLORS.audio, value: PIN_COLORS.value, integer: PIN_COLORS.integer,
    bool: PIN_COLORS.bool, string: PIN_COLORS.string, trigger: PIN_COLORS.trigger,
    serial: PIN_COLORS.serial, control: PIN_COLORS.control
  };

  // connection rules: same type, or a control socket (Controls-IN/OUT) to any control pin type
  var CTRL_TYPES = ['value', 'integer', 'bool', 'string', 'trigger'];
  LiteGraph.isValidConnection = function (a, b) {
    if (!a || !b || a === '*' || b === '*') return true;
    var sa = String(a).toLowerCase(), sb = String(b).toLowerCase();
    if (sa === sb) return true;
    if (sa === 'control' && CTRL_TYPES.indexOf(sb) >= 0) return true;
    if (sb === 'control' && CTRL_TYPES.indexOf(sa) >= 0) return true;
    return false;
  };

  canvas.show_info = false;
  canvas.clear_background_color = '#1f1f1f';
  canvas.background_image = null;   // flat background – no grid pattern
  canvas.default_connection_color = {
    input_off: '#5f5f6dff', input_on: '#77cdffff',
    output_off: '#5f5f6dff', output_on: '#77cdffff'
  };
  canvas.default_connection_color_byType = PIN_COLORS;
  canvas.default_connection_color_byTypeOff = PIN_COLORS_OFF;
  canvas.render_canvas_border = false;
  canvas.align_to_grid = true;
  canvas.render_connections_border = false;
  canvas.render_connection_arrows = false;
  canvas.connections_width = 2;
  canvas.round_radius = 5;
  canvas.showSearchBox = false;

  // no native litegraph context menu
  canvas.processContextMenu = function () { return; };
  // no link-center context menu (the dot in the middle of a link is gone)
  canvas.showLinkMenu = function () { return; };

  window.addEventListener('resize', function () { canvas.resize(); });
  canvas.resize();

  graph.onNodeAdded = function () { syncToStore(); };
  graph.onNodeRemoved = function () { syncToStore(); };
  graph.onConnectionChange = function () { syncToStore(); };
  canvas.onNodeMoved = function () { syncToStore(); };
  canvas.onNodeSelected = function () { pushSelection(); };
  canvas.onNodeDeselected = function () { pushSelection(); };
}

function bindToolbar() {
  var search = document.getElementById('compSearch');
  if (search) {
    search.addEventListener('input', function () { renderCompList(search.value); });
  }
  // Delete / Backspace deletes the selected (unlocked) nodes, wherever the focus is
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Delete' && e.key !== 'Backspace') return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    deleteSelected();
    e.preventDefault();
  });
}

window.addEventListener('DOMContentLoaded', function () {
  registerNodeTypes();
  initGraph();
  renderCompList('');
  bindToolbar();
  loadFromProject();
});

// ribbon: switch to this pane's tab while working here
document.addEventListener('mousedown', function () {
  if (TOP && TOP.menuPaneFocus) TOP.menuPaneFocus('schematic');
}, true);
