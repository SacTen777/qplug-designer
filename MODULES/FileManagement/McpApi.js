// McpApi.js – API surface for the local MCP bridge (MODULES/mcp/qplug-mcp.js)
// Every mutation goes through the store functions in FileManagement.js so undo
// snapshots, the dirty flag and the live UI stay in sync.
(function () {
  function findControl(name) {
    return Project.controls.find(c => c.Name === name) || null;
  }
  function propIndex(name) {
    return Project.properties.findIndex(p => p.Name === name);
  }
  function scriptIndex(name) {
    return Project.scripts.findIndex(s => s.name === name);
  }
  function snapByRef(ref) {
    if (ref == null) return null;
    const snaps = Project.snapshots || [];
    return snaps.find(s => s.id === ref || s.name === ref) || null;
  }

  // ---------- state ----------
  function getState() {
    const gfx = Project.graphics.map((g, i) => {
      const o = Object.assign({ index: i }, g);
      if (o.Base64) o.Base64 = '<base64 ' + String(o.Base64).length + ' chars>';
      return o;
    });
    const proc = Project.process || { nodes: [], links: [] };
    return {
      info: Project.info,
      prettyName: Project.prettyName || '',
      color: Project.color || '',
      pages: Project.pages.map(p => p.Name),
      activePage: Project.activePage,
      properties: Project.properties,
      controls: Project.controls.map(c => ({ name: c.Name, control: c, layout: Project.layout[c.Name] || null })),
      graphics: gfx,
      pins: Project.pins,
      components: Project.components,
      wiringText: Project.wiringText || '',
      process: {
        nodes: (proc.nodes || []).map(n => ({
          id: n.id, kind: n.kind, name: n.name, type: n.type,
          dir: n.dir, domain: n.domain, props: n.props, pins: n.pins, x: n.x, y: n.y
        })),
        links: proc.links || []
      },
      scripts: Project.scripts.map(s => ({ name: s.name, code: s.code })),
      scriptOrder: (Project.scriptOrder || []).slice(),
      rectifyCode: Project.rectifyCode || '',
      designTimeCode: Project.designTimeCode || '',
      designTimeFunctions: luaCheck(Project.designTimeCode || '').functions.map(f => f.name),
      activeSnapshot: Project.activeSnapshot || null,
      snapshots: (Project.snapshots || []).map(s => ({
        id: s.id, name: s.name, active: Project.activeSnapshot === s.id, saved: !!s.state,
        controls: s.state ? (s.state.controls || []).length : 0,
        pages: s.state ? (s.state.pages || []).length : 0
      })),
      layerOrder: Project.layerOrder
    };
  }

  // ---------- catalog (embedded Q-SYS components) ----------
  function catalog(opts) {
    opts = opts || {};
    const pe = (typeof PROCESSEDITOR === 'function') ? PROCESSEDITOR() : null;
    const comps = (pe && pe.QSYS_PROCESS_COMPONENTS) || [];
    // exportable control pins (Schematic + runtime Lua), expanded with the defaults
    const pinsOf = t => (typeof controlWiringPins === 'function' ? controlWiringPins(t, {}) : []);
    if (opts.type) {
      const c = comps.find(x => x.t === opts.type);
      if (!c) throw new Error('unknown component type: ' + opts.type);
      return {
        type: c.t, name: c.n, category: c.c,
        audioIn: c.pi, audioOut: c.po,
        properties: (c.p || []).map(p => ({ key: p.k, label: p.q, type: p.ty, default: p.d, range: p.r, notes: p.no || '' })),
        controlPins: pinsOf(c.t).map(p => ({ name: p.pin, lua: p.lua, kind: p.kind }))
      };
    }
    const search = String(opts.search || '').toLowerCase();
    const list = comps
      .filter(c => !search || c.n.toLowerCase().indexOf(search) >= 0 || c.t.indexOf(search) >= 0)
      .map(c => ({ type: c.t, name: c.n, category: c.c, properties: (c.p || []).length, controlPins: pinsOf(c.t).length }));
    return { count: list.length, components: list, hint: 'controlPins = exportable control pins (with default properties); enable pins per component in the Schematic Properties pane' };
  }

  // ---------- validation (structural) ----------
  // validates one design state (the live project fields or a stored snapshot)
  // opts.skipControls / skipGraphics / skipPins: those parts come from Design Time overrides
  // overrides, so the visual state is only a preview and its checks are skipped
  function validateState(st, label, add, opts) {
    opts = opts || {};
    const controls = st.controls || [];
    const layout = st.layout || {};
    const pageNames = (st.pages || []).map(p => p.Name);
    if (!opts.skipControls) {
      controls.forEach(c => {
        // controls without a layout entry are valid (hidden / runtime-only controls)
        if (!layout[c.Name]) add('warn', label + 'control "' + c.Name + '" has no layout entry');
        if (c.CountSource === 'property') {
          if (!c.CountProperty) add('error', label + 'control "' + c.Name + '" uses CountSource=property without CountProperty');
          else if (propIndex(c.CountProperty) < 0) add('error', label + 'control "' + c.Name + '" references missing property "' + c.CountProperty + '"');
        }
      });
      Object.keys(layout).forEach(k => {
        const l = layout[k];
        if (!controls.some(c => c.Name === k)) add('warn', label + 'layout entry "' + k + '" has no control');
        if (l.Page && pageNames.indexOf(l.Page) < 0) add('error', label + 'layout "' + k + '" is on unknown page "' + l.Page + '"');
        if (!Array.isArray(l.Position) || l.Position.length < 2) add('warn', label + 'layout "' + k + '" has no Position');
        if (!Array.isArray(l.Size) || l.Size.length < 2) add('warn', label + 'layout "' + k + '" has no Size');
      });
      const seen = {};
      controls.forEach(c => {
        if (seen['c:' + c.Name]) add('error', label + 'duplicate control name "' + c.Name + '"');
        seen['c:' + c.Name] = 1;
      });
    }
    if (!opts.skipGraphics) {
      (st.graphics || []).forEach((g, i) => {
        if (g.Page && pageNames.indexOf(g.Page) < 0) add('error', label + 'graphic #' + i + ' is on unknown page "' + g.Page + '"');
      });
    }
    if (!opts.skipPins) (st.pins || []).forEach((p, i) => { if (!p.Name) add('error', label + 'pin #' + i + ' has no name'); });
    // schematic control links: only links between plugin controls and exportable
    // component control pins (or between two exportable component control pins) are
    // exported as runtime Lua — everything else is a warning, not exported
    if (!opts.skipProcess && st.process) {
      const proc = st.process;
      const byId = {};
      (proc.nodes || []).forEach(n => { if (n && n.id != null) byId[n.id] = n; });
      const sockMap = (typeof controlPinIndex === 'function') ? controlPinIndex(controls, st.properties || []) : {};
      const compPin = (n, pin) => (n && n.kind === 'comp' && typeof controlWiringFind === 'function')
        ? controlWiringFind(n.type, n.props || {}, pin) : null;
      const nodeName = n => n.kind === 'controls' ? (n.dir === 'in' ? 'Controls-IN' : 'Controls-OUT') : n.name;
      (proc.links || []).forEach(l => {
        const a = byId[l.from], b = byId[l.to];
        if (!a || !b) return;
        if (a.kind === 'pin' || b.kind === 'pin') return;      // audio / serial wiring
        const aPin = compPin(a, l.fromPin), bPin = compPin(b, l.toPin);
        const touchesControls = a.kind === 'controls' || b.kind === 'controls';
        if (!touchesControls && !aPin && !bPin) return;        // plain audio component link
        const aOk = a.kind === 'controls' ? !!sockMap[l.fromPin] : !!aPin;
        const bOk = b.kind === 'controls' ? !!sockMap[l.toPin] : !!bPin;
        if (!aOk || !bOk) {
          add('warn', label + 'control link "' + nodeName(a) + ' ' + l.fromPin + ' -> ' + nodeName(b) + ' ' + l.toPin +
            '" is not exported — only concrete control pins of supported components can be wired (enable the control pin in the component Properties)');
        }
      });
    }
  }

  // string literals of `return "…"` / `return '…'` statements (selector check)
  function returnLiterals(code) {
    const out = [];
    const res = [/\breturn\s+"((?:[^"\\]|\\.)*)"/g, /\breturn\s+'((?:[^'\\]|\\.)*)'/g];
    res.forEach(re => {
      let m;
      while ((m = re.exec(code))) out.push(m[1].replace(/\\(["'])/g, '$1'));
    });
    return out;
  }

  function validate() {
    const issues = [];
    const add = (level, message) => issues.push({ level: level, message: message });

    // Design Time (design-time Lua: helpers, SnapshotSelect + generator overrides)
    const pcCode = String(Project.designTimeCode || '');
    const pcCheck = luaCheck(pcCode);
    const pcFns = pcCheck.functions.map(f => f.name);
    if (pcCode.trim()) {
      if (!pcCheck.ok) add('error', 'Design Time: Lua syntax error — ' + pcCheck.error);
      else {
        if (pcFns.indexOf('GetProperties') >= 0) add('warn', 'GetProperties is defined in the Design Time code — the properties come from Plugin Setup (the generated GetProperties wins)');
        if (pcFns.indexOf('RectifyProperties') >= 0) add('warn', 'RectifyProperties is defined in the Design Time code — use the RectifyProperties tab instead');
        const hasLayout = pcFns.indexOf('GetControlLayout') >= 0;
        if (!hasLayout && pcFns.indexOf('GetControls') >= 0) add('warn', 'GetControls is defined in Design Time without GetControlLayout — the generated layout still references the visual control names');
        if (!hasLayout && pcFns.indexOf('GetPages') >= 0) add('warn', 'GetPages is defined in Design Time without GetControlLayout — the generated layout still uses the visual pages');
      }
    }
    // overridden functions replace the generated blocks — the visual state is then
    // only a preview, so its control/layout/graphics/pin checks are skipped
    const visOpts = {
      skipControls: pcFns.indexOf('GetControls') >= 0 || pcFns.indexOf('GetControlLayout') >= 0,
      skipGraphics: pcFns.indexOf('GetControlLayout') >= 0,
      skipPins: pcFns.indexOf('GetPins') >= 0
    };
    validateState(Project, '', add, visOpts);

    const seen = {};
    Project.properties.forEach(p => {
      if (seen['p:' + p.Name]) add('error', 'duplicate property name "' + p.Name + '"');
      seen['p:' + p.Name] = 1;
      if (['string', 'integer', 'double', 'boolean', 'enum'].indexOf(p.Type) < 0) add('error', 'property "' + p.Name + '" has invalid type "' + p.Type + '"');
      if (p.Type === 'enum' && (!Array.isArray(p.Choices) || !p.Choices.length)) add('error', 'enum property "' + p.Name + '" has no Choices');
      if (p.Type === 'integer' || p.Type === 'double') {
        if (p.Min == null || p.Max == null) add('warn', 'property "' + p.Name + '" has no Min/Max');
        else if (Number(p.Min) > Number(p.Max)) add('error', 'property "' + p.Name + '" has Min > Max');
      }
    });
    if (!Project.scripts.length) add('warn', 'no scripts');
    if (!Project.info.Name) add('error', 'plugin Name is empty');
    if (!Project.info.Id) add('error', 'plugin Id (GUID) is empty');

    // snapshots: the default state (when a snapshot is active) and every stored snapshot
    const snaps = Project.snapshots || [];
    if (Project.activeSnapshot && Project.defaultState) validateState(Project.defaultState, 'default state: ', add, visOpts);
    const names = {};
    snaps.forEach(s => {
      const nm = String(s.name || '').trim();
      if (!nm) add('error', 'snapshot has an empty name');
      if (/^default$/i.test(nm)) add('error', 'snapshot name "Default" is reserved');
      const key = nm.toLowerCase();
      if (names[key]) add('error', 'duplicate snapshot name "' + nm + '"');
      names[key] = 1;
      if (!s.state) add('warn', 'snapshot "' + nm + '" is empty — SnapshotSelect falls back to "Default" for it');
      else validateState(s.state, 'snapshot "' + nm + '": ', add, visOpts);
    });
    if (snaps.length) {
      const selFn = pcCheck.functions.find(f => f.name === 'SnapshotSelect');
      if (!selFn) {
        if (snaps.some(s => s.state)) add('warn', 'snapshots exist but SnapshotSelect is not defined in Design Time — only the Default state is exported');
      } else {
        const selSrc = pcCode.slice(selFn.start, selFn.end);
        const lits = returnLiterals(selSrc);
        lits.forEach(l => {
          if (l === 'Default') return;
          if (!snaps.some(s => s.name === l)) add('warn', 'SnapshotSelect returns "' + l + '" which is not a snapshot name');
        });
        const dynamic = /\.\./.test(selSrc);
        if (lits.length && !dynamic) {
          snaps.forEach(s => {
            if (s.state && lits.indexOf(s.name) < 0) add('info', 'snapshot "' + s.name + '" is never returned by SnapshotSelect (unless returned dynamically)');
          });
        }
      }
    }
    return issues;
  }

  // ---------- apply (batch of operations) ----------
  function apply(ops) {
    const results = [];
    const list = Array.isArray(ops) ? ops : [];
    // big batches run quiet: no per-op undo snapshot / broadcast (O(n²) UI re-renders),
    // one snapshot + one broadcast at the end
    const quiet = list.length > 20;
    if (quiet) window.__qplugQuiet = true;
    try {
      list.forEach((op, i) => {
        try {
          const result = applyOne(op || {});
          results.push({ index: i, op: op && op.op, ok: true, result: result === undefined ? null : result });
        } catch (e) {
          results.push({ index: i, op: op && op.op, ok: false, error: String((e && e.message) || e) });
        }
      });
    } finally {
      if (quiet) {
        window.__qplugQuiet = false;
        saveWorkSteps();
        broadcast('projectChanged');
        broadcast('selectionChanged');
      }
    }
    return { ok: results.every(r => r.ok), results: results };
  }

  function applyLayoutFields(name, fields) {
    Object.keys(fields || {}).forEach(k => setLayoutField(name, k, fields[k]));
  }
  function applyControlFields(name, fields) {
    Object.keys(fields || {}).forEach(k => setControlField(name, k, fields[k]));
  }
  function applyGraphicFields(index, fields) {
    Object.keys(fields || {}).forEach(k => setGraphicField(index, k, fields[k]));
  }

  function addPropertyOp(op) {
    if (op.name && propIndex(op.name) >= 0) throw new Error('property name already exists: ' + op.name);
    const idx = addProperty(op.type || 'string');
    if (op.name) setPropertyField(idx, 'Name', op.name);
    if (op.value !== undefined) setPropertyField(idx, 'Value', op.value);
    if (op.min !== undefined) setPropertyField(idx, 'Min', op.min);
    if (op.max !== undefined) setPropertyField(idx, 'Max', op.max);
    if (op.choices !== undefined) setPropertyField(idx, 'Choices', op.choices);
    if (op.header !== undefined) setPropertyField(idx, 'Header', op.header);
    if (op.comment !== undefined) setPropertyField(idx, 'Comment', op.comment);
    if (op.description !== undefined) setPropertyField(idx, 'Description', op.description);
    return Project.properties[idx];
  }

  function updatePropertyOp(op) {
    const i = propIndex(op.name);
    if (i < 0) throw new Error('property not found: ' + op.name);
    const f = op.fields || {};
    if (f.name !== undefined && f.name !== op.name) {
      if (propIndex(f.name) >= 0) throw new Error('property name already exists: ' + f.name);
      setPropertyField(i, 'Name', f.name);
    }
    if (f.type !== undefined) setPropertyField(i, 'Type', f.type);
    ['value', 'min', 'max', 'choices', 'header', 'comment', 'description'].forEach(k => {
      if (f[k] !== undefined) setPropertyField(i, k.charAt(0).toUpperCase() + k.slice(1), f[k]);
    });
    return Project.properties[i];
  }

  function addControlOp(op) {
    const type = op.type || 'Button';
    if (!CONTROL_STYLES[type]) throw new Error('unknown control type: ' + type + ' (use Button, Text, Indicator, Knob, Fader, Label)');
    if (op.name && findControl(op.name)) throw new Error('control name already exists: ' + op.name);
    const auto = addControl(type, op.count || 1);
    let name = auto;
    if (op.name && op.name !== auto) name = renameControl(auto, op.name);
    if (op.page) setLayoutField(name, 'Page', op.page);
    applyLayoutFields(name, op.layout || {});
    applyControlFields(name, op.control || {});
    return { name: name, control: findControl(name), layout: Project.layout[name] };
  }

  function updateControlOp(op) {
    let name = op.name;
    if (!findControl(name)) throw new Error('control not found: ' + name);
    if (op.newName && op.newName !== name) {
      if (findControl(op.newName)) throw new Error('control name already exists: ' + op.newName);
      name = renameControl(name, op.newName);
    }
    applyLayoutFields(name, op.layout || {});
    applyControlFields(name, op.control || {});
    return { name: name, control: findControl(name), layout: Project.layout[name] };
  }

  function addGraphicOp(op) {
    const type = op.type || 'Label';
    let idx;
    if (type === 'Image' || type === 'Svg') {
      if (!op.base64) throw new Error('base64 image data required for Image/Svg graphics');
      idx = addImageGraphic(op.base64, op.imageType || (type === 'Svg' ? 'svg' : 'png'), op.position || null, op.size || null);
    } else {
      idx = addGraphic(type, { Position: op.position || null });
    }
    if (op.text !== undefined) setGraphicField(idx, 'Text', op.text);
    if (op.size) setGraphicField(idx, 'Size', op.size);
    applyGraphicFields(idx, op.fields || {});
    return { index: idx, graphic: Project.graphics[idx] };
  }

  function updateGraphicOp(op) {
    if (!Project.graphics[op.index]) throw new Error('graphic index out of range: ' + op.index);
    applyGraphicFields(op.index, op.fields || {});
    return { index: op.index, graphic: Project.graphics[op.index] };
  }

  function addPinOp(op) {
    addPin();
    const i = Project.pins.length - 1;
    if (op.name) setPinField(i, 'Name', op.name);
    if (op.direction) setPinField(i, 'Direction', op.direction);
    if (op.domain !== undefined) setPinField(i, 'Domain', op.domain);
    return { index: i, pin: Project.pins[i] };
  }

  function updatePinOp(op) {
    if (!Project.pins[op.index]) throw new Error('pin index out of range: ' + op.index);
    Object.keys(op.fields || {}).forEach(k => setPinField(op.index, k, op.fields[k]));
    return { index: op.index, pin: Project.pins[op.index] };
  }

  function addScriptOp(op) {
    const idx = addScript();
    if (op.name) renameScript(idx, op.name);
    if (op.code !== undefined) { setScriptCode(idx, op.code); broadcast('projectChanged'); }
    return { index: idx, name: Project.scripts[idx].name };
  }

  function setScriptOp(op) {
    let i = scriptIndex(op.name);
    if (i < 0) {
      i = addScript();
      renameScript(i, op.name);
    }
    setScriptCode(i, op.code == null ? '' : op.code);
    broadcast('projectChanged');
    return { index: i, name: Project.scripts[i].name };
  }

  // ---------- process graph ----------
  function procCopy() {
    const p = Project.process || { nodes: [], links: [] };
    return { nodes: (p.nodes || []).slice(), links: (p.links || []).slice() };
  }

  function addComponentOp(op) {
    if (!op.type) throw new Error('component type required (see qplug_catalog)');
    const proc = procCopy();
    let name = op.name;
    if (name) {
      if (proc.nodes.some(n => n.kind === 'comp' && n.name === name)) throw new Error('component name already exists: ' + name);
    } else {
      const pe = (typeof PROCESSEDITOR === 'function') ? PROCESSEDITOR() : null;
      const cat = (pe && pe.QSYS_PROCESS_COMPONENTS) || [];
      const entry = cat.find(c => c.t === op.type);
      const base = String((entry && entry.n) || op.type).replace(/[^A-Za-z0-9]/g, '') || 'Comp';
      let i = 1;
      do { name = base + i++; } while (proc.nodes.some(n => n.kind === 'comp' && n.name === name));
    }
    const id = 'mcp' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);
    const node = {
      id: id, kind: 'comp', name: name, type: op.type, props: op.props || {},
      x: op.x != null ? op.x : 60, y: op.y != null ? op.y : 60
    };
    // enabled control pins (exportable control pins of qsysControlWiring.js)
    if (Array.isArray(op.pins)) {
      const valid = (typeof controlWiringPins === 'function' ? controlWiringPins(op.type, node.props) : []);
      const pins = op.pins.filter(p => valid.some(v => v.pin === p));
      if (pins.length) node.pins = pins;
    }
    proc.nodes.push(node);
    setProcess(proc);
    return { id: id, name: name, type: op.type, props: node.props, pins: node.pins || [] };
  }

  function removeComponentOp(op) {
    const proc = procCopy();
    const node = proc.nodes.find(n => n.id === op.name || (n.kind === 'comp' && n.name === op.name));
    if (!node) throw new Error('component not found: ' + op.name);
    proc.nodes = proc.nodes.filter(n => n.id !== node.id);
    proc.links = proc.links.filter(l => l.from !== node.id && l.to !== node.id);
    setProcess(proc);
    return { removed: node.name || node.id };
  }

  // make sure every project pin has a pin node in the process graph (in pin order)
  // so that links can reference them by name right away
  function ensurePinNodes(proc) {
    ['in', 'out'].forEach(function (dir) {
      const want = Project.pins.filter(p => ((p.Direction === 'output') ? 'out' : 'in') === dir);
      const have = proc.nodes.filter(n => n.kind === 'pin' && ((n.dir || 'in') === dir));
      for (let i = have.length; i < want.length; i++) {
        proc.nodes.push({
          id: 'mcp-pin-' + dir + '-' + i + '-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
          kind: 'pin', dir: dir, name: want[i].Name, domain: want[i].Domain || '',
          x: dir === 'in' ? 40 : 860, y: 80 + i * 70
        });
      }
    });
  }

  function connectOp(op) {
    const proc = procCopy();
    ensurePinNodes(proc);
    // Controls-IN / Controls-OUT nodes (plugin controls) exist in every process graph
    ['in', 'out'].forEach(function (dir) {
      if (!proc.nodes.some(n => n.kind === 'controls' && n.dir === dir)) {
        proc.nodes.push({ id: 'mcp-controls-' + dir, kind: 'controls', dir: dir, x: dir === 'in' ? 40 : 860, y: 380 });
      }
    });
    const find = (ref) => {
      if (ref === 'Controls-IN' || ref === 'Controls') return proc.nodes.find(n => n.kind === 'controls' && n.dir === 'in');
      if (ref === 'Controls-OUT') return proc.nodes.find(n => n.kind === 'controls' && n.dir === 'out');
      return proc.nodes.find(n => n.id === ref || (n.name && n.name === ref));
    };
    const a = find(op.from), b = find(op.to);
    if (!a) throw new Error('from node not found: ' + op.from);
    if (!b) throw new Error('to node not found: ' + op.to);
    if (!op.fromPin) throw new Error('fromPin required');
    if (!op.toPin) throw new Error('toPin required');
    if (proc.links.some(l => l.from === a.id && l.fromPin === op.fromPin && l.to === b.id && l.toPin === op.toPin)) {
      return { alreadyConnected: true, wiring: Project.wiringText };
    }
    proc.links.push({ from: a.id, fromPin: op.fromPin, to: b.id, toPin: op.toPin });
    setProcess(proc);
    return { from: a.name || a.id, fromPin: op.fromPin, to: b.name || b.id, toPin: op.toPin, wiring: Project.wiringText };
  }

  function applyOne(op) {
    switch (op.op) {
      case 'set_info': {
        const info = op.info || {};
        Object.keys(info).forEach(k => setInfo(k, info[k]));
        return Project.info;
      }
      case 'set_plugin': {
        const f = op.fields || {};
        Object.keys(f).forEach(k => setPluginField(k, f[k]));
        return { prettyName: Project.prettyName, color: Project.color, rectifyCode: Project.rectifyCode, designTimeCode: Project.designTimeCode };
      }
      case 'add_snapshot': {
        const id = addSnapshot(op.name);
        const s = (Project.snapshots || []).find(x => x.id === id);
        return { id: id, name: s ? s.name : '' };
      }
      case 'rename_snapshot': {
        const s = snapByRef(op.snapshot);
        if (!s) throw new Error('snapshot not found: ' + op.snapshot);
        renameSnapshot(s.id, op.name);
        const after = (Project.snapshots || []).find(x => x.id === s.id);
        return { id: s.id, name: after ? after.name : s.name };
      }
      case 'save_snapshot': {
        const s = snapByRef(op.snapshot);
        if (!s) throw new Error('snapshot not found: ' + op.snapshot);
        saveSnapshot(s.id);
        return { id: s.id, name: s.name, saved: true };
      }
      case 'clear_snapshot': {
        const s = snapByRef(op.snapshot);
        if (!s) throw new Error('snapshot not found: ' + op.snapshot);
        clearSnapshot(s.id);
        return { id: s.id, name: s.name, saved: false };
      }
      case 'remove_snapshot': {
        const s = snapByRef(op.snapshot);
        if (!s) throw new Error('snapshot not found: ' + op.snapshot);
        removeSnapshot(s.id);
        return { removed: s.name };
      }
      case 'activate_snapshot': {
        const ref = op.snapshot;
        const s = (ref == null || ref === 'Default' || ref === 'default') ? null : snapByRef(ref);
        if (ref != null && ref !== 'Default' && ref !== 'default' && !s) throw new Error('snapshot not found: ' + ref);
        activateSnapshot(s ? s.id : null);
        return { activeSnapshot: Project.activeSnapshot || null };
      }
      case 'set_design_time':
      case 'set_property_ctrl':
      case 'set_preload':
      case 'set_snapshot_select': {
        setPluginField('designTimeCode', op.code == null ? '' : op.code);
        return { designTimeCode: Project.designTimeCode, functions: luaCheck(Project.designTimeCode || '').functions.map(f => f.name) };
      }
      case 'add_property': return addPropertyOp(op);
      case 'update_property': return updatePropertyOp(op);
      case 'remove_property': {
        const i = propIndex(op.name);
        if (i < 0) throw new Error('property not found: ' + op.name);
        removeProperty(i);
        return { removed: op.name };
      }
      case 'add_control': return addControlOp(op);
      case 'update_control': return updateControlOp(op);
      case 'remove_control': {
        if (!findControl(op.name)) throw new Error('control not found: ' + op.name);
        removeControl(op.name);
        return { removed: op.name };
      }
      case 'add_graphic': return addGraphicOp(op);
      case 'update_graphic': return updateGraphicOp(op);
      case 'remove_graphic': {
        if (!Project.graphics[op.index]) throw new Error('graphic index out of range: ' + op.index);
        removeGraphic(op.index);
        return { removed: op.index };
      }
      case 'add_pin': return addPinOp(op);
      case 'update_pin': return updatePinOp(op);
      case 'remove_pin': {
        if (!Project.pins[op.index]) throw new Error('pin index out of range: ' + op.index);
        removePin(op.index);
        return { removed: op.index };
      }
      case 'add_page': {
        const n = addPage();
        if (op.name) return { name: renamePage(n, op.name) };
        return { name: n };
      }
      case 'rename_page': {
        const r = renamePage(op.name, op.newName);
        if (r === op.name) throw new Error('page rename failed (name exists or invalid)');
        return { name: r };
      }
      case 'remove_page': {
        if (!removePage(op.name)) throw new Error('page not found or last page');
        return { removed: op.name };
      }
      case 'set_active_page': {
        setActivePage(op.name);
        if (Project.activePage !== op.name) throw new Error('page not found: ' + op.name);
        return { activePage: Project.activePage };
      }
      case 'add_script': return addScriptOp(op);
      case 'set_script': return setScriptOp(op);
      case 'remove_script': {
        const i = scriptIndex(op.name);
        if (i < 0) throw new Error('script not found: ' + op.name);
        if (!removeScript(i)) throw new Error('the last script cannot be removed');
        return { removed: op.name };
      }
      case 'set_process': {
        setProcess({ nodes: op.nodes || [], links: op.links || [] });
        return { nodes: Project.process.nodes.length, links: Project.process.links.length };
      }
      case 'add_component': return addComponentOp(op);
      case 'remove_component': return removeComponentOp(op);
      case 'connect': return connectOp(op);
      default:
        throw new Error('unknown op: ' + op.op);
    }
  }

  window.McpApi = {
    getState: getState,
    apply: apply,
    catalog: catalog,
    validate: validate
  };
})();
