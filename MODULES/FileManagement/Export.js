// Export.js – builds the .qplug Lua code from the project object (top window)
function luaStr(s) {
  return '"' + String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r/g, '\\r').replace(/\n/g, '\\n') + '"';
}
function luaNum(n, dflt) {
  const v = parseFloat(n);
  return isNaN(v) ? (dflt !== undefined ? dflt : 0) : String(v);
}
function luaBool(b) { return b ? 'true' : 'false'; }
function luaTable(arr) {
  return '{ ' + arr.map(luaNum).join(', ') + ' }';
}
function key(k) { return '["' + String(k).replace(/"/g, '\\"') + '"]'; }
function numOrUndef(v) {
  if (v === undefined || v === null || v === '') return undefined;
  return luaNum(v);
}
// generic Lua literal for free-form values (component properties)
function luaVal(v) {
  const s = String(v == null ? '' : v).trim();
  if (/^-?\d+(\.\d+)?$/.test(s)) return s;
  if (/^(true|false)$/i.test(s)) return s.toLowerCase();
  return luaStr(s);
}

// '#RRGGBB' (designer) -> '{ r, g, b }' (Q-SYS layout tables)
function hexToRgbTable(hex) {
  const s = String(hex == null ? '' : hex);
  // Q-SYS also accepts hex strings with alpha ("#RRGGBBAA") – keep them as a string
  if (/^#[0-9a-fA-F]{8}$/.test(s)) return luaStr(s);
  const m = /^#?([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(s);
  if (!m) {
    // named colours used by some plugins (e.g. "Black") – pass through unchanged
    if (s && /^[A-Za-z][A-Za-z0-9 _-]*$/.test(s)) return luaStr(s);
    return null;
  }
  return '{ ' + parseInt(m[1], 16) + ', ' + parseInt(m[2], 16) + ', ' + parseInt(m[3], 16) + ' }';
}

// Q-SYS GetControls ControlType options: Button, Knob, Indicator, Text.
// "Fader" is a Knob displayed with Style="Fader"; "Label" is a read-only Text control.
function qsysControlType(c) {
  if (c.ControlType === 'Fader') return 'Knob';
  if (c.ControlType === 'Label') return 'Text';
  return c.ControlType || 'Text';
}
function qsysLayoutStyle(l) {
  if (l.Style === 'Label') return 'Text';
  return l.Style || '';   // '' -> no Style written (Q-SYS uses the control type default, e.g. LED)
}

// Q-SYS layout table properties (GetControlLayout layout[name])
function layoutStyleExtras(l, ctrl) {
  const parts = [];
  const add = (k, v) => { if (v !== undefined && v !== null && v !== '') parts.push(k + ' = ' + v); };
  add('Color', hexToRgbTable(l.Color));
  add('TextColor', hexToRgbTable(l.TextColor));
  add('FontSize', numOrUndef(l.FontSize));
  add('Font', l.Font ? luaStr(l.Font) : undefined);
  add('FontStyle', l.FontStyle ? luaStr(l.FontStyle) : undefined);
  add('IsBold', l.IsBold ? 'true' : undefined);
  add('HTextAlign', l.HTextAlign ? luaStr(l.HTextAlign) : undefined);
  add('VTextAlign', l.VTextAlign ? luaStr(l.VTextAlign) : undefined);
  add('IsReadOnly', l.IsReadOnly ? 'true' : undefined);
  add('Margin', numOrUndef(l.Margin));
  add('Padding', numOrUndef(l.Padding));
  add('CornerRadius', numOrUndef(l.CornerRadius));
  add('StrokeColor', hexToRgbTable(l.StrokeColor));
  add('StrokeWidth', numOrUndef(l.StrokeWidth));
  add('ClassName', l.ClassName ? luaStr(l.ClassName) : undefined);
  add('Legend', l.Legend ? luaStr(l.Legend) : undefined);
  add('ButtonStyle', l.ButtonStyle ? luaStr(l.ButtonStyle) : undefined);
  add('ButtonVisualStyle', l.ButtonVisualStyle ? luaStr(l.ButtonVisualStyle) : undefined);
  add('CustomButtonUp', l.CustomButtonUp ? luaStr(l.CustomButtonUp) : undefined);
  add('CustomButtonDown', l.CustomButtonDown ? luaStr(l.CustomButtonDown) : undefined);
  add('OffColor', hexToRgbTable(l.OffColor));
  add('UnlinkOffColor', l.UnlinkOffColor ? 'true' : undefined);
  add('IconColor', hexToRgbTable(l.IconColor));
  add('WordWrap', l.WordWrap ? 'true' : undefined);
  add('TextBoxStyle', l.TextBoxStyle ? luaStr(l.TextBoxStyle) : undefined);
  add('ShowTextbox', l.ShowTextbox === true ? 'true' : (l.ShowTextbox === false ? 'false' : undefined));
  add('FaderStyle', l.FaderStyle ? luaStr(l.FaderStyle) : undefined);
  add('BackgroundColor', hexToRgbTable(l.BackgroundColor));
  add('MeterStyle', l.MeterStyle ? luaStr(l.MeterStyle) : undefined);
  add('Fill', hexToRgbTable(l.Fill));
  add('ControlUnit', l.ControlUnit ? luaStr(l.ControlUnit) : undefined);
  add('TextBoxHeight', numOrUndef(l.TextBoxHeight));
  add('TextFontSize', numOrUndef(l.TextFontSize));
  add('DrawChrome', l.DrawChrome === false ? 'false' : (l.DrawChrome ? 'true' : undefined));
  add('IndicatorType', l.IndicatorType ? luaStr(l.IndicatorType) : undefined);
  // unknown extra fields of the layout object (e.g. IndicatorStyle, CapRadius, FaderStyle,
  // ButtonType, TextSize) are passed through as-is
  Object.keys(l).forEach(k => {
    if (LAYOUT_KNOWN_KEYS.indexOf(k) >= 0) return;
    const v = l[k];
    if (v === undefined || v === null || v === '' || typeof v === 'object') return;
    if (typeof v === 'number') parts.push(k + ' = ' + luaNum(v));
    else if (typeof v === 'boolean') parts.push(k + ' = ' + luaBool(v));
    else parts.push(k + ' = ' + luaStr(v));
  });
  return parts;
}

// keys handled explicitly above + app-internal fields (never exported)
var LAYOUT_KNOWN_KEYS = ['Color', 'TextColor', 'FontSize', 'Font', 'FontStyle', 'IsBold', 'HTextAlign', 'VTextAlign',
  'IsReadOnly', 'Margin', 'Padding', 'CornerRadius', 'StrokeColor', 'StrokeWidth', 'ClassName', 'Legend',
  'ButtonStyle', 'ButtonVisualStyle', 'CustomButtonUp', 'CustomButtonDown', 'OffColor', 'UnlinkOffColor',
  'IconColor', 'WordWrap', 'TextBoxStyle', 'ShowTextbox', 'FaderStyle', 'BackgroundColor', 'MeterStyle', 'Fill', 'ControlUnit',
  'TextBoxHeight', 'TextFontSize', 'DrawChrome', 'IndicatorType',
  // internal / handled elsewhere
  'Page', 'ExtraPages', 'PageLayouts', 'PageElements', 'PageHidden', 'Invisible', 'Direction', 'Spacing',
  'Hidden', 'HideFrom', 'Elements', 'PrettyName', 'Position', 'Size', 'Style', 'ZOrder'];

// Q-SYS executes the runtime section only when the Controls table exists, and the
// QSC encryption tool (used for .qplugx2) requires the runtime code to begin with
// "if Controls then" verbatim (leading comments are allowed). Wrap the merged
// script tabs when the user did not write that block themselves.
function runtimeBlock(runtime, wiring) {
  const gen = String(wiring || '').trim();
  const code = String(runtime || '').trim();
  // skip leading blank lines and comment lines
  const stripped = code.replace(/^(?:[ \t]*(?:--[^\n]*)?\r?\n)*/, '');
  if (/^\s*if\s+Controls\s+then\b/.test(stripped)) {
    if (!gen) return code;
    // generated control wiring goes right inside the existing "if Controls then" block
    return code.replace(/^([ \t]*if\s+Controls\s+then\b[^\n]*\n)/,
      '$1' + gen.split('\n').map(x => '  ' + x).join('\n') + '\n');
  }
  const body = [gen, code].filter(Boolean).join('\n\n');
  return 'if Controls then\n' + (body || '  -- (no runtime code)') + '\nend';
}

// ============================================================================
// Control wiring (Schematic -> runtime Lua)
// Q-SYS GetWiring covers audio / serial pins only. Control links between the
// plugin controls (Controls-IN / Controls-OUT nodes) and the control pins of
// embedded components (or between two components) are exported as runtime Lua:
// the source control's EventHandler copies its value to the target control,
// plus one initial assignment. Only pins listed in qsysControlWiring.js are
// exported (everything else is not shown in the Schematic).
// ============================================================================
function luaCompExpr(name) {
  const s = String(name || '');
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) && !QPLUG_LUA_WORDS[s]
    ? s
    : '_G[' + luaStr(s) + ']';
}

function controlWiringRuntime(project, st) {
  if (typeof controlPinIndex !== 'function' || typeof controlWiringFind !== 'function') return '';
  st = st || stateFromProject(project);
  const proc = st.process || {};
  const nodes = {};
  (proc.nodes || []).forEach(n => { if (n && n.id != null) nodes[n.id] = n; });
  const controls = st.controls || [];
  const pinMap = controlPinIndex(controls, st.properties || project.properties || []);

  // endpoint -> { expr, field } ; asSource: node is the wire source (output side)
  function portOf(node, pinName, asSource) {
    if (!node) return null;
    if (node.kind === 'controls') {
      // Controls-IN drives the design (control = source), Controls-OUT receives (target)
      if (node.dir === 'out' && asSource) return null;
      if (node.dir !== 'out' && !asSource) return null;
      const e = pinMap[pinName];
      if (!e) return null;
      return { expr: qplugControlLua(e), field: qplugControlField(e.ctrl) };
    }
    if (node.kind === 'comp') {
      const cp = controlWiringFind(node.type, node.props, pinName);
      if (!cp) return null;
      const field = cp.kind === 'bool' ? 'Boolean' : (cp.kind === 'string' ? 'String' : 'Value');
      return { expr: luaCompExpr(node.name) + '[' + luaStr(cp.lua) + ']', field: field };
    }
    return null;
  }

  const sources = {};
  const order = [];
  (proc.links || []).forEach(l => {
    const a = nodes[l.from], b = nodes[l.to];
    if (!a || !b) return;
    if (a.kind === 'pin' || b.kind === 'pin') return;          // audio / serial wiring
    if (a.kind !== 'controls' && a.kind !== 'comp') return;
    const src = portOf(a, l.fromPin, true);
    const dst = portOf(b, l.toPin, false);
    if (!src || !dst) return;
    const key = src.expr + '.' + src.field;
    if (!sources[key]) { sources[key] = { expr: src.expr, field: src.field, targets: [] }; order.push(key); }
    if (!sources[key].targets.some(t => t.expr === dst.expr && t.field === dst.field)) sources[key].targets.push(dst);
  });
  if (!order.length) return '';
  const L = [];
  L.push('-- Control wiring from the Schematic (plugin controls <-> embedded components)');
  order.forEach(k => {
    const s = sources[k];
    L.push(s.expr + '.EventHandler = function(ctl)');
    s.targets.forEach(t => L.push('  ' + t.expr + '.' + t.field + ' = ctl.' + s.field));
    L.push('end');
    s.targets.forEach(t => L.push(t.expr + '.' + t.field + ' = ' + s.expr + '.' + s.field));
  });
  return L.join('\n');
}

// merge all script tabs (packed one below the other)
// export order = Project.scriptOrder (set in the "Script Order" tab), NOT the tab order
function orderedScripts(project) {
  const scripts = Array.isArray(project.scripts) ? project.scripts : [];
  const order = Array.isArray(project.scriptOrder) ? project.scriptOrder : [];
  const out = [];
  order.forEach(n => { const s = scripts.find(x => x.name === n); if (s && out.indexOf(s) < 0) out.push(s); });
  scripts.forEach(s => { if (out.indexOf(s) < 0) out.push(s); });
  return out;
}

function mergeScripts(scripts) {
  if (!Array.isArray(scripts)) return '';
  return scripts
    .map(s => {
      const name = String(s.name || 'script.lua');
      const code = String(s.code || '').replace(/\s+$/, '');
      return '-- ===== Script: ' + name + ' =====\n' + code;
    })
    .join('\n\n');
}

// Legend for array elements: "{i}" becomes the element number
// ("IN {i}" -> "IN " .. i, "F{i}" -> "F" .. i, "{i}" -> i)
function luaLegendExpr(legend) {
  const parts = String(legend).split('{i}');
  if (parts.length === 1) return luaStr(legend);
  const segs = [];
  parts.forEach((p, idx) => {
    if (p) segs.push(luaStr(p));
    if (idx < parts.length - 1) segs.push('i');
  });
  if (segs.length === 1 && segs[0] === 'i') return 'tostring(i)';
  return segs.join(' .. ') || '""';
}

// Q-SYS ZOrder: higher value = closer to the front; the layering scheme is shared
// by graphics and controls (per page). Rank = position of the item in the Layers
// list among the items of its page.
function makePageRanker(project) {
  const order = Array.isArray(project.layerOrder) ? project.layerOrder : [];
  const layout = project.layout || {};
  const graphics = project.graphics || [];
  if (!order.length) return null;
  return function (kind, id, page) {
    let rank = 0;
    for (let i = 0; i < order.length; i++) {
      const k = order[i];
      if (k === kind + ':' + id) return rank;
      const item = k.indexOf('gfx:') === 0 ? graphics[+k.slice(4)] : layout[k.slice(5)];
      if (item && layoutOnPage(item, page)) rank++;
    }
    return rank;
  };
}

// Q-SYS's default stacking: graphics in list order (back -> front), controls on top
// in layout order. When the Layers order equals that, no ZOrder is written at all
// (the originals do the same; explicit ZOrder on every graphic proved unreliable).
function layerOrderIsNatural(project) {
  const order = Array.isArray(project.layerOrder) ? project.layerOrder : [];
  if (!order.length) return true;
  const gfx = (project.graphics || []).map((_, i) => 'gfx:' + i);
  const ctrls = Object.keys(project.layout || {}).map(n => 'ctrl:' + n);
  const natural = gfx.concat(ctrls);
  const have = order.filter(k => natural.indexOf(k) >= 0);
  return have.length === natural.length && have.every((k, i) => k === natural[i]);
}

// keys handled explicitly in graphicLines + app-internal fields (never exported)
var GRAPHIC_KNOWN_KEYS = ['Type', 'Image', 'Position', 'Size', 'Text', 'FontSize', 'Font', 'FontStyle', 'Color',
  'HTextAlign', 'VTextAlign', 'Fill', 'IsBold', 'CornerRadius', 'Margin', 'Padding', 'StrokeColor', 'StrokeWidth',
  'WordWrap', 'ZOrder', 'ClassName', 'TextSize', 'TextFontStyle', 'Page', 'Invisible', 'Base64', 'ImageType'];

// Lua code for the graphics of one page (Q-SYS graphics table)
function graphicLines(project, page, ranker, indent) {
  const L = [];
  (project.graphics || []).forEach((g, i) => {
    if (g.Page !== page) return;
    if (g.Invisible) return;                      // hidden in the Layers list
    const parts = ['Type = ' + luaStr(g.Type === 'Rectangle' ? 'FramedRectangle' : g.Type)];
    const add = (k, v) => { if (v !== undefined && v !== null && v !== '') parts.push(k + ' = ' + v); };

    if (g.Type === 'Image' || g.Type === 'Svg') {
      parts.push('Image = ' + luaStr(g.Base64 || ''));
      parts.push('Position = ' + luaTable(g.Position || [0, 0]));
      parts.push('Size = ' + luaTable(g.Size || [100, 100]));
    } else if (g.Type === 'Text') {
      // free text graphic (app type): Color = text color, TextSize = font size
      // (Q-SYS "Text" graphics use Font / FontSize / FontStyle like Label)
      add('Text', g.Text ? luaStr(g.Text) : undefined);
      parts.push('Position = ' + luaTable(g.Position || [0, 0]));
      parts.push('Size = ' + luaTable(g.Size || [100, 20]));
      add('FontSize', numOrUndef(g.TextSize));
      add('Font', g.TextFontStyle ? luaStr(g.TextFontStyle) : undefined);
      add('FontStyle', g.FontStyle ? luaStr(g.FontStyle) : undefined);
      add('Color', hexToRgbTable(g.Color));
      add('HTextAlign', g.HTextAlign ? luaStr(g.HTextAlign) : undefined);
      add('VTextAlign', g.VTextAlign ? luaStr(g.VTextAlign) : undefined);
    } else {
      // Label, GroupBox, Header, Rectangle -> FramedRectangle
      add('Text', g.Text ? luaStr(g.Text) : undefined);
      parts.push('Position = ' + luaTable(g.Position || [0, 0]));
      parts.push('Size = ' + luaTable(g.Size || [100, 20]));
      add('Color', hexToRgbTable(g.Color));        // text color (Label/GroupBox/Header) / fill (Rectangle)
      add('Fill', hexToRgbTable(g.Fill));          // background fill
      add('Font', g.Font ? luaStr(g.Font) : undefined);
      add('FontSize', numOrUndef(g.FontSize !== undefined ? g.FontSize : g.TextSize));
      add('FontStyle', g.FontStyle ? luaStr(g.FontStyle) : undefined);
      add('IsBold', g.IsBold ? 'true' : undefined);
      add('HTextAlign', g.HTextAlign ? luaStr(g.HTextAlign) : undefined);
      add('VTextAlign', g.VTextAlign ? luaStr(g.VTextAlign) : undefined);
      add('CornerRadius', numOrUndef(g.CornerRadius));
      add('Margin', numOrUndef(g.Margin));
      add('Padding', numOrUndef(g.Padding));
      add('StrokeColor', hexToRgbTable(g.StrokeColor));
      add('StrokeWidth', numOrUndef(g.StrokeWidth));
      add('WordWrap', g.WordWrap ? 'true' : undefined);
    }
    // unknown extra graphic fields are passed through
    Object.keys(g).forEach(k => {
      if (GRAPHIC_KNOWN_KEYS.indexOf(k) >= 0) return;
      const v = g[k];
      if (v === undefined || v === null || v === '' || typeof v === 'object') return;
      if (typeof v === 'number') parts.push(k + ' = ' + luaNum(v));
      else if (typeof v === 'boolean') parts.push(k + ' = ' + luaBool(v));
      else parts.push(k + ' = ' + luaStr(v));
    });
    if (g.ZOrder !== undefined && g.ZOrder !== null && g.ZOrder !== '') {
      parts.push('ZOrder = ' + luaNum(g.ZOrder));           // explicit ZOrder (e.g. from an original plugin)
    } else if (ranker) {
      const z = ranker('gfx', i, page);
      if (z !== null) parts.push('ZOrder = ' + z);
    }
    add('ClassName', g.ClassName ? luaStr(g.ClassName) : undefined);
    L.push(indent + 'table.insert(graphics, { ' + parts.join(', ') + ' })');
  });
  return L;
}

// Lua code for the control layout entries of one page
function layoutLines(project, page, ranker, indent) {
  const L = [];
  const layout = project.layout || {};
  const controls = project.controls || [];
  Object.keys(layout).forEach(name => {
    const base = layout[name];
    if (!layoutOnPage(base, page)) return;
    // per-page layout override (a control can look completely different on another page)
    const l = (base.PageLayouts && base.PageLayouts[page]) ? base.PageLayouts[page] : base;
    const ctrl = controls.find(c => c.Name === name);
    const isProp = ctrl && ctrl.CountSource === 'property' && ctrl.CountProperty;
    const arrCount = isProp
      ? Math.max(1, Math.floor(ctrl.Count) || 1)
      : (ctrl && ctrl.Count > 1 ? Math.floor(ctrl.Count) : 1);
    // common style fields (identical for every array element)
    const stylePartsFor = (src) => {
      const sp = [];
      if (src.Invisible) sp.push('Style = "None"');   // hidden in the Layers list (pins stay)
      else if (qsysLayoutStyle(src)) sp.push('Style = ' + luaStr(qsysLayoutStyle(src)));
      sp.push(...layoutStyleExtras(src, ctrl));
      if (src.Style === 'Label' && !src.IsReadOnly) sp.push('IsReadOnly = true');
      if (src.ZOrder !== undefined && src.ZOrder !== null && src.ZOrder !== '') {
        sp.push('ZOrder = ' + luaNum(src.ZOrder));      // explicit ZOrder (e.g. from an original plugin)
      } else if (ranker) {
        const z = ranker('ctrl', name, page);
        if (z !== null) sp.push('ZOrder = ' + z);
      }
      return sp;
    };
    const styleParts = stylePartsFor(l);

    if (l.Direction === 'none' && (isProp || arrCount > 1)) {
      // No Stacking: every array element has its own layout entry layout["NAME i"] with its
      // own position / size / style (per-element layouts in l.PageElements[page]); no loop,
      // so "{i}" is replaced by the element number directly
      const pe = (l.PageElements && l.PageElements[page]) || {};
      for (let i = 1; i <= arrCount; i++) {
        const src = Object.assign({}, l, pe[String(i)] || {});
        const ep = [];
        const pn = src.PrettyName
          ? luaStr(String(src.PrettyName).replace(/\{i\}/g, String(i)))
          : luaStr(name + ' ' + i);
        ep.push('PrettyName = ' + pn);
        stylePartsFor(src).filter(p => !/^Legend = /.test(p)).forEach(p => ep.push(p));
        if (src.Legend) ep.push('Legend = ' + luaStr(String(src.Legend).replace(/\{i\}/g, String(i))));
        ep.push('Position = ' + luaTable(src.Position || [0, 0]));
        ep.push('Size = ' + luaTable(src.Size || [100, 24]));
        L.push(indent + 'layout' + key(name + ' ' + i) + ' = { ' + ep.join(', ') + ' }');
      }
      return;
    }

    if (isProp || arrCount > 1) {
      // array control: exported as a loop -> layout["NAME " .. i] entries
      // stacking direction: vertical (default) or horizontal; the loop count is
      // either the fixed count or a plugin property value (user-adjustable in Q-SYS)
      const horiz = l.Direction === 'h';
      const step = (horiz ? (l.Size ? l.Size[0] : 100) : (l.Size ? l.Size[1] : 24)) +
                   (l.Spacing != null ? l.Spacing : 3);
      const countExpr = isProp
        ? 'props["' + String(ctrl.CountProperty).replace(/"/g, '\\"') + '"].Value'
        : String(arrCount);
      const x = luaNum(l.Position ? l.Position[0] : 0);
      const y = luaNum(l.Position ? l.Position[1] : 0);
      L.push(indent + 'for i = 1, ' + countExpr + ' do');
      L.push(indent + '  layout["' + String(name).replace(/"/g, '\\"') + ' " .. i] = {');
      L.push(indent + '    PrettyName = ' + (l.PrettyName && l.PrettyName.indexOf('{i}') >= 0
        ? luaLegendExpr(l.PrettyName)
        : luaStr(name) + ' .. "~ " .. i') + ',');
      // Legend may use {i} for the element number -> per-index expression
      styleParts.filter(p => !/^Legend = /.test(p) && !/^Style = /.test(p)).forEach(p => L.push(indent + '    ' + p + ','));
      const baseStyle = qsysLayoutStyle(l) ? luaStr(qsysLayoutStyle(l)) : 'nil';
      const hidden = [];
      if (l.Invisible) hidden.push('true');
      if (l.HideFrom) hidden.push('i >= ' + l.HideFrom);
      if (Array.isArray(l.Hidden) && l.Hidden.length) hidden.push('i == ' + l.Hidden.join(' or i == '));
      const ph = (l.PageHidden && l.PageHidden[page]) || null;
      if (ph && ph.length) hidden.push('i == ' + ph.join(' or i == '));
      if (hidden.length) L.push(indent + '    Style = (' + hidden.join(' or ') + ') and "None" or ' + baseStyle + ',');
      else if (qsysLayoutStyle(l)) L.push(indent + '    Style = ' + baseStyle + ',');
      if (l.Legend) L.push(indent + '    Legend = ' + luaLegendExpr(l.Legend) + ',');
      // hidden elements (HideFrom) stay at the position of the last visible one
      const idx = l.HideFrom ? 'math.min(i, ' + (l.HideFrom - 1) + ')' : 'i';
      if (horiz) L.push(indent + '    Position = { ' + x + ' + (' + idx + ' - 1) * ' + step + ', ' + y + ' },');
      else L.push(indent + '    Position = { ' + x + ', ' + y + ' + (' + idx + ' - 1) * ' + step + ' },');
      L.push(indent + '    Size = ' + luaTable(l.Size || [100, 24]));
      L.push(indent + '  }');
      L.push(indent + 'end');
      // per-element overrides for this page (single array elements with their own layout)
      const pe = (l.PageElements && l.PageElements[page]) || null;
      if (pe) Object.keys(pe).forEach(idx => {
        const el = pe[idx] || {};
        const ep = [];
        if (qsysLayoutStyle(el)) ep.push('Style = ' + luaStr(qsysLayoutStyle(el)));
        ep.push(...layoutStyleExtras(el, ctrl));
        ep.push('PrettyName = ' + luaStr(el.PrettyName || (name + ' ' + idx)));
        ep.push('Position = ' + luaTable(el.Position || [0, 0]));
        ep.push('Size = ' + luaTable(el.Size || [100, 24]));
        L.push(indent + 'layout["' + String(name).replace(/"/g, '\\"') + ' ' + idx + '"] = { ' + ep.join(', ') + ' }');
      });
      return;
    }

    const parts = ['PrettyName = ' + luaStr(l.PrettyName || name)];
    parts.push(...styleParts);
    parts.push('Position = ' + luaTable(l.Position || [0, 0]));
    parts.push('Size = ' + luaTable(l.Size || [100, 20]));
    L.push(indent + 'layout' + key(name) + ' = { ' + parts.join(', ') + ' }');
  });
  return L;
}

// component property text "key=value" lines -> [[key, value], ...]
function parseKeyValues(text) {
  const out = [];
  String(text || '').split(/\r?\n/).forEach(line => {
    const s = line.trim();
    if (!s) return;
    const i = s.indexOf('=');
    if (i < 0) return;
    const k = s.slice(0, i).trim();
    const v = s.slice(i + 1).trim();
    if (k) out.push([k, v]);
  });
  return out;
}

// control-object keys handled in GetControls + app-internal bookkeeping fields
var CTRL_KNOWN_KEYS = ['Name', 'ControlType', 'Count', 'ButtonType', 'ControlUnit', 'Min', 'Max', 'IndicatorType',
  'Icon', 'IconType', 'DefaultValue', 'TextBoxStyle', 'PinStyle', 'UserPin', 'CountSource', 'CountProperty'];

// ============================================================================
// Snapshots (named plugin states)
// A state holds everything Q-SYS rebuilds from the properties: controls, layout,
// graphics, pages, pins, schematic, prettyName, color. states[0] is always the
// default state; the rest are named snapshots with stored content.
// SnapshotSelect(props) — user code from the "Design Time" Script Editor tab —
// decides which state applies. Every props-driven reserved function gets a name
// dispatch, but only when the generated bodies actually differ between states.
// ============================================================================
function stateFromProject(project) {
  return {
    prettyName: project.prettyName || '',
    color: project.color || '#666666',
    pages: Array.isArray(project.pages) && project.pages.length ? project.pages : [{ Name: 'Page 1' }],
    activePage: project.activePage,
    controls: project.controls || [],
    layout: project.layout || {},
    graphics: project.graphics || [],
    layerOrder: Array.isArray(project.layerOrder) ? project.layerOrder : [],
    pins: project.pins || [],
    components: project.components || [],
    wiringText: project.wiringText || '',
    process: project.process || { nodes: [], links: [] }
  };
}

function collectExportStates(project) {
  const active = project.activeSnapshot || null;
  const def = (active && project.defaultState) ? project.defaultState : stateFromProject(project);
  const states = [{ name: 'Default', state: def }];
  (Array.isArray(project.snapshots) ? project.snapshots : []).forEach(s => {
    if (!s || !s.state) return;
    const name = String(s.name || '').trim();
    if (!name || /^default$/i.test(name)) return;
    if (states.some(x => x.name.toLowerCase() === name.toLowerCase())) return;
    states.push({ name: name, state: s.state });
  });
  return states;
}

function statePages(st) {
  return Array.isArray(st.pages) && st.pages.length ? st.pages : [{ Name: 'Page 1' }];
}

function stateWires(st) {
  return String(st.wiringText || '').split(/\r?\n/)
    .map(l => l.trim()).filter(Boolean)
    .map(l => {
      const parts = l.split('->');
      const src = (parts[0] || '').trim();
      const dsts = (parts[1] || '').split(',').map(s => s.trim()).filter(Boolean);
      return src ? [src].concat(dsts) : [];
    })
    .filter(w => w.length);
}

// ---------- body generators (lines between the function header and the return) ----------
function controlsBodyLines(st) {
  const L = [];
  (st.controls || []).forEach(c => {
    const isProp = c.CountSource === 'property' && c.CountProperty;
    const l = (st.layout || {})[c.Name] || {};
    const ct = qsysControlType(c);
    const parts = ['Name = ' + luaStr(c.Name), 'ControlType = ' + luaStr(ct)];
    if (isProp) parts.push('Count = props["' + String(c.CountProperty).replace(/"/g, '\\"') + '"].Value');
    else parts.push('Count = ' + (c.Count || 1));
    if (ct === 'Button') {
      const bt = c.ButtonType || l.ButtonStyle || 'Trigger';
      parts.push('ButtonType = ' + luaStr(bt));
      if (bt === 'StateTrigger') {
        parts.push('Min = ' + luaNum(c.Min, 0));
        parts.push('Max = ' + luaNum(c.Max, 100));
      }
    }
    if (ct === 'Knob') {
      parts.push('ControlUnit = ' + luaStr(c.ControlUnit || 'Float'));
      parts.push('Min = ' + luaNum(c.Min, 0));
      parts.push('Max = ' + luaNum(c.Max, 100));
    } else {
      // other control types may carry Min / Max / ControlUnit too (originals use them on meters etc.)
      if (c.ControlUnit) parts.push('ControlUnit = ' + luaStr(c.ControlUnit));
      if (c.Min !== undefined && c.Min !== null && c.Min !== '') parts.push('Min = ' + luaNum(c.Min, 0));
      if (c.Max !== undefined && c.Max !== null && c.Max !== '') parts.push('Max = ' + luaNum(c.Max, 100));
    }
    if (ct === 'Indicator') parts.push('IndicatorType = ' + luaStr(c.IndicatorType || l.IndicatorType || 'Led'));
    if (c.Icon) {
      parts.push('Icon = ' + luaStr(c.Icon));
      parts.push('IconType = ' + luaStr(c.IconType || 'Icon'));
    }
    if (c.DefaultValue !== undefined && c.DefaultValue !== null && c.DefaultValue !== '') {
      if (ct === 'Button') {
        const b = c.DefaultValue === true || c.DefaultValue === 1 || /^(true|1|on|yes)$/i.test(String(c.DefaultValue));
        parts.push('DefaultValue = ' + luaBool(b));
      } else if (ct === 'Knob' || (ct === 'Indicator' && !isNaN(parseFloat(c.DefaultValue)) && /^-?[\d.]+$/.test(String(c.DefaultValue).trim()))) {
        parts.push('DefaultValue = ' + luaNum(c.DefaultValue, 0));
      } else {
        parts.push('DefaultValue = ' + luaStr(c.DefaultValue));
      }
    }
    if (c.TextBoxStyle) parts.push('TextBoxStyle = ' + luaStr(c.TextBoxStyle));
    if (c.PinStyle) parts.push('PinStyle = ' + luaStr(c.PinStyle));
    if (c.UserPin) parts.push('UserPin = true');
    // unknown extra control fields (e.g. MeterStyle, TextBoxType, Units) are passed through
    Object.keys(c).forEach(k => {
      if (CTRL_KNOWN_KEYS.indexOf(k) >= 0) return;
      const v = c[k];
      if (v === undefined || v === null || v === '' || typeof v === 'object') return;
      if (typeof v === 'number') parts.push(k + ' = ' + luaNum(v));
      else if (typeof v === 'boolean') parts.push(k + ' = ' + luaBool(v));
      else parts.push(k + ' = ' + luaStr(v));
    });
    L.push('  table.insert(ctrls, { ' + parts.join(', ') + ' })');
  });
  return L;
}

function pagesBodyLines(st) {
  return statePages(st).map(p => '  table.insert(pages, { name = ' + luaStr(p.Name) + ' })');
}

// legacy = single-state export: keeps the old output byte-identical (file-level
// pagenames, no page_index guard). Branch mode declares pagenames per state.
function layoutBodyLines(st, legacy) {
  const pages = statePages(st);
  const multiPage = pages.length > 1;
  const ranker = layerOrderIsNatural(st) ? null : makePageRanker(st);
  const out = [];
  if (!multiPage) {
    graphicLines(st, pages[0].Name, ranker, '  ').forEach(x => out.push(x));
    if (ranker) out.push('');
    layoutLines(st, pages[0].Name, ranker, '  ').forEach(x => out.push(x));
  } else {
    if (!legacy) out.push('  local pagenames = { ' + pages.map(p => luaStr(p.Name)).join(', ') + ' }');
    out.push('  local CurrentPage = pagenames[props["page_index"].Value]' + (legacy ? '' : ' or pagenames[1]'));
    pages.forEach((p, i) => {
      out.push('  ' + (i === 0 ? 'if' : 'elseif') + ' CurrentPage == ' + luaStr(p.Name) + ' then');
      graphicLines(st, p.Name, ranker, '    ').forEach(x => out.push(x));
      layoutLines(st, p.Name, ranker, '    ').forEach(x => out.push(x));
    });
    out.push('  end');
  }
  return out;
}

function pinsBodyLines(st) {
  const out = [];
  (st.pins || []).forEach(p => {
    const parts = ['Name = ' + luaStr(p.Name || 'Pin'), 'Direction = ' + luaStr(p.Direction || 'input')];
    if (p.Domain) parts.push('Domain = ' + luaStr(p.Domain));
    out.push('  table.insert(pins, { ' + parts.join(', ') + ' })');
  });
  return out;
}

function componentsBodyLines(st) {
  const out = [];
  (st.components || []).forEach(c => {
    const parts = ['Name = ' + luaStr(c.Name || 'Component'), 'Type = ' + luaStr(c.Type || 'mixer')];
    const kv = parseKeyValues(c.Props);
    if (kv.length) {
      parts.push('Properties = { ' + kv.map(pair => '["' + pair[0].replace(/"/g, '\\"') + '"] = ' + luaVal(pair[1])).join(', ') + ' }');
    }
    out.push('  table.insert(components, { ' + parts.join(', ') + ' })');
  });
  return out;
}

function wiresBodyLines(st) {
  return stateWires(st).map(w => '  table.insert(wiring, { ' + w.map(x => luaStr(x)).join(', ') + ' })');
}

// ---------- design-time Lua in the "Design Time" tab ----------
// The tab holds free-form design-time Lua: top-level helper code plus complete
// functions. Global functions the author defines there are recognised by name:
// SnapshotSelect picks the snapshot; the listed reserved functions override the
// generated blocks.
var PROPERTY_CTRL_FNS = ['SnapshotSelect', 'GetControls', 'GetPages', 'GetControlLayout',
  'GetPins', 'GetComponents', 'GetWiring', 'GetPrettyName', 'GetColor'];

function loadLuaparse() {
  if (typeof window !== 'undefined' && window.luaparse) return window.luaparse;
  if (typeof require === 'function') {
    try {
      var p = decodeURIComponent((typeof location !== 'undefined' && location.pathname) || '');
      if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1);            // /C:/… -> C:/…
      const root = p.replace(/[\\/][^\\/]*$/, '');              // …/index.html -> app dir
      if (root) return require(root.replace(/\//g, '\\') + '\\MODULES\\ScriptEditor\\lib\\luaparse.js');
    } catch (e) { }
  }
  return null;
}

// parse design-time Lua -> { ok, error, functions: [{ name, start, end }] }
// only GLOBAL top-level functions are listed (local functions are invisible to Q-SYS)
function luaCheck(code) {
  const src = String(code || '');
  if (!src.trim()) return { ok: true, error: '', functions: [] };
  const lp = loadLuaparse();
  if (!lp) {
    const out = [];
    const re = /^(?:function\s+([A-Za-z_][\w]*)\s*\(|([A-Za-z_][\w]*)\s*=\s*function\b)/gm;
    let m;
    while ((m = re.exec(src))) out.push({ name: m[1] || m[2], start: m.index, end: src.length });
    return { ok: true, error: '', functions: out };
  }
  try {
    const ast = lp.parse(src, { ranges: true, luaVersion: '5.3' });
    const out = [];
    (ast.body || []).forEach(st => {
      let name = null;
      let fn = null;
      if (st.type === 'FunctionDeclaration' && st.identifier && st.identifier.name) { name = st.identifier.name; fn = st; }
      else if (st.type === 'AssignmentStatement' && Array.isArray(st.variables) && Array.isArray(st.init) &&
               st.variables[0] && st.variables[0].type === 'Identifier' &&
               st.init[0] && st.init[0].type === 'FunctionDeclaration') { name = st.variables[0].name; fn = st.init[0]; }
      if (!name) return;
      // a function without a single statement (only comments — an untouched stub) is
      // ignored: it must NOT replace the generated function
      if (fn && Array.isArray(fn.body) && fn.body.length === 0) return;
      out.push({ name: name, start: st.range ? st.range[0] : 0, end: st.range ? st.range[1] : src.length });
    });
    return { ok: true, error: '', functions: out };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e), functions: [] };
  }
}

// emit one reserved function; wraps the bodies in a snapshot dispatch only when
// they differ between states (states[0] = Default = the else fallback)
function pushStateFunction(L, fnName, intro, states, bodies, tail, allowBranch) {
  const same = bodies.every(b => b.join('\n') === bodies[0].join('\n'));
  const branched = allowBranch !== false && states.length > 1 && !same;
  L.push('function ' + fnName + '(props)');
  intro.forEach(x => L.push(x));
  if (!branched) {
    bodies[0].forEach(x => L.push(x));
  } else {
    L.push('  local snap = __snapshotName(props)');
    for (let i = 1; i < states.length; i++) {
      L.push('  ' + (i === 1 ? 'if' : 'elseif') + ' snap == ' + luaStr(states[i].name) + ' then');
      bodies[i].forEach(x => L.push(x ? '    ' + x : x));
    }
    L.push('  else');
    bodies[0].forEach(x => L.push(x ? '    ' + x : x));
    L.push('  end');
  }
  tail.forEach(x => L.push(x));
  L.push('end');
  L.push('');
}

function buildLua(project) {
  const info = project.info || {};
  const runtime = mergeScripts(orderedScripts(project)) || project.runtime || '';

  // ---------- snapshots / states ----------
  const states = collectExportStates(project);
  const multiState = states.length > 1;
  const stateOf = states.map(s => s.state);

  // ---------- Design Time (design-time Lua: helpers, SnapshotSelect + generator overrides) ----------
  const propCode = String(project.designTimeCode || '');
  const propCheck = luaCheck(propCode);
  const definedFns = {};
  propCheck.functions.forEach(f => { definedFns[f.name] = 1; });
  const ov = name => !!definedFns[name];
  const hasSelector = !!definedFns['SnapshotSelect'];
  const branchOk = multiState && hasSelector;

  const bodies = {
    controls: stateOf.map(st => controlsBodyLines(st)),
    pages: stateOf.map(st => pagesBodyLines(st)),
    layout: stateOf.map(st => layoutBodyLines(st, states.length === 1)),
    pins: stateOf.map(st => pinsBodyLines(st)),
    components: stateOf.map(st => componentsBodyLines(st)),
    wires: stateOf.map(st => wiresBodyLines(st))
  };
  const anyPretty = stateOf.some(st => !!st.prettyName);
  const prettyBodies = stateOf.map(st => ['  return ' + (st.prettyName ? luaStr(st.prettyName) : 'PluginInfo.Name')]);
  const colorOf = st => hexToRgbTable(st.color || '#666666') || hexToRgbTable('#666666');
  const colorBodies = stateOf.map(st => ['  return ' + colorOf(st)]);
  const anyPins = bodies.pins.some(b => b.length);
  const anyComponents = bodies.components.some(b => b.length);
  const anyWires = bodies.wires.some(b => b.length);
  const differs = arr => arr.some(b => b.join('\n') !== arr[0].join('\n'));
  const anyDiff = (!ov('GetControls') && differs(bodies.controls)) ||
    (!ov('GetPages') && differs(bodies.pages)) ||
    (!ov('GetControlLayout') && differs(bodies.layout)) ||
    (!ov('GetPins') && differs(bodies.pins)) ||
    (!ov('GetComponents') && differs(bodies.components)) ||
    (!ov('GetWiring') && differs(bodies.wires)) ||
    (!ov('GetPrettyName') && anyPretty && differs(prettyBodies)) ||
    (!ov('GetColor') && differs(colorBodies));
  const hasBranches = branchOk && anyDiff;

  const L = [];
  L.push('-- ============================================================');
  L.push('-- Plugin Info');
  L.push('-- ============================================================');
  L.push('PluginInfo = {');
  L.push('  Name = ' + luaStr(info.Name || 'My Plugin') + ',');
  L.push('  Version = ' + luaStr(info.Version || '1.0') + ',');
  if (info.BuildVersion) L.push('  BuildVersion = ' + luaStr(info.BuildVersion) + ',');
  // Q-SYS Designer keys plugins by Id – an empty Id makes plugins collide
  const pluginId = (info.Id && String(info.Id).trim()) ? info.Id : (typeof newGuid === 'function' ? newGuid() : '');
  L.push('  Id = ' + luaStr(pluginId) + ',');
  if (info.Author) L.push('  Author = ' + luaStr(info.Author) + ',');
  if (info.Manufacturer) L.push('  Manufacturer = ' + luaStr(info.Manufacturer) + ',');
  if (info.Model) L.push('  Model = ' + luaStr(info.Model) + ',');
  if (info.Type) {
    // Reflect type: "Reflect.Types.AudioIO" -> Type = Reflect and Reflect.Types.AudioIO or 0
    // (the guard keeps the plugin working on Q-SYS versions without the global Reflect)
    const t = String(info.Type).trim();
    L.push('  Type = ' + (/^Reflect\./.test(t) ? 'Reflect and ' + t + ' or 0' : (/^Reflect\b/.test(t) ? t : luaStr(t))) + ',');
  }
  if (info.IsManaged) L.push('  IsManaged = true,');
  if (info.ExcludeLicense) L.push('  ExcludeLicense = true,');
  L.push('  Description = ' + luaStr(info.Description || '') + ',');
  L.push('  ShowDebug = ' + luaBool(info.ShowDebug));
  L.push('}');
  L.push('');

  // Design Time: the design-time Lua from the Script Editor tab, emitted verbatim.
  // Top-level helper code (constants, functions, tables) plus global functions that
  // replace the generated blocks below — SnapshotSelect, GetControls, GetPages,
  // GetControlLayout, GetPins, GetComponents, GetWiring, GetPrettyName, GetColor are
  // detected by luaCheck().
  if (propCode.trim()) {
    L.push('-- ============================================================');
    L.push('-- Design Time (design-time Lua from the Script Editor tab)');
    L.push('-- ============================================================');
    L.push(propCode.replace(/\s+$/, ''));
    L.push('');
  }
  if (hasBranches) {
    L.push('-- resolves the snapshot name safely: a selector error falls back to "Default"');
    L.push('local function __snapshotName(props)');
    L.push('  if type(SnapshotSelect) ~= "function" then return "Default" end');
    L.push('  local ok, name = pcall(SnapshotSelect, props)');
    L.push('  if not ok or type(name) ~= "string" then return "Default" end');
    L.push('  return name');
    L.push('end');
    L.push('');
  }

  if (anyPretty && !ov('GetPrettyName')) {
    L.push('-- ============================================================');
    L.push('-- Pretty Name (GetPrettyName)');
    L.push('-- ============================================================');
    pushStateFunction(L, 'GetPrettyName', [], states, prettyBodies, [], branchOk);
  }

  if (!ov('GetColor')) {
    L.push('-- ============================================================');
    L.push('-- Plugin Color (GetColor)');
    L.push('-- ============================================================');
    pushStateFunction(L, 'GetColor', [], states, colorBodies, [], branchOk);
  }

  L.push('-- ============================================================');
  L.push('-- Properties (GetProperties)');
  L.push('-- ============================================================');
  L.push('function GetProperties()');
  const props = project.properties || [];
  if (!props.length) {
    L.push('  -- no properties needed');
    L.push('  return {}');
  } else {
    L.push('  local props = {}');
    props.forEach(p => {
      let type = p.Type || 'string';
      if (type === 'text') type = 'string';
      if (type === 'number') type = 'double';
      const parts = ['Name = ' + luaStr(p.Name || ''), 'Type = ' + luaStr(type)];
      if (type === 'integer' || type === 'double') {
        parts.push('Min = ' + luaNum(p.Min, 0));
        parts.push('Max = ' + luaNum(p.Max, 100));
      }
      if (type === 'enum') {
        const choices = Array.isArray(p.Choices) && p.Choices.length ? p.Choices : ['Choice 1'];
        parts.push('Choices = { ' + choices.map(c => luaStr(c)).join(', ') + ' }');
      }
      if (type === 'boolean') parts.push('Value = ' + luaBool(p.Value));
      else if (type === 'integer' || type === 'double') parts.push('Value = ' + luaNum(p.Value, 0));
      else parts.push('Value = ' + luaStr(p.Value == null ? '' : p.Value));
      if (p.Header) parts.push('Header = ' + luaStr(p.Header));
      if (p.Comment) parts.push('Comment = ' + luaStr(p.Comment));
      if (p.Description) parts.push('Description = ' + luaStr(p.Description));
      L.push('  table.insert(props, { ' + parts.join(', ') + ' })');
    });
    L.push('  return props');
  }
  L.push('end');
  L.push('');

  if (project.rectifyCode && String(project.rectifyCode).trim()) {
    L.push('-- ============================================================');
    L.push('-- RectifyProperties (dynamic property visibility)');
    L.push('-- ============================================================');
    L.push('function RectifyProperties(props)');
    const rBody = String(project.rectifyCode).replace(/\s+$/, '');
    L.push(rBody);
    // "return props" is added automatically unless the body already returns
    if (!/(^|\n)\s*return\s+props\b/.test(rBody)) L.push('  return props');
    L.push('end');
    L.push('');
  }

  if (!ov('GetControls')) {
    L.push('-- ============================================================');
    L.push('-- Controls (GetControls)');
    L.push('-- ============================================================');
    pushStateFunction(L, 'GetControls', ['  local ctrls = {}'], states, bodies.controls, ['  return ctrls'], branchOk);
  }

  if (!ov('GetPages')) {
    L.push('-- ============================================================');
    L.push('-- Pages (GetPages)');
    L.push('-- ============================================================');
    if (!multiState) {
      // single state: keep the file-level page list of the classic export
      L.push('local pagenames = { ' + statePages(stateOf[0]).map(p => luaStr(p.Name)).join(', ') + ' }');
      L.push('');
    }
    pushStateFunction(L, 'GetPages', ['  local pages = {}'], states, bodies.pages, ['  return pages'], branchOk);
  }

  if (!ov('GetControlLayout')) {
    L.push('-- ============================================================');
    L.push('-- Layout (GetControlLayout)');
    L.push('-- ============================================================');
    pushStateFunction(L, 'GetControlLayout', ['  local layout = {}', '  local graphics = {}'], states,
      multiState ? bodies.layout : [[''].concat(bodies.layout[0])],
      ['', '  return layout, graphics'], branchOk);
  }

  if (anyPins && !ov('GetPins')) {
    L.push('-- ============================================================');
    L.push('-- Pins (GetPins)');
    L.push('-- ============================================================');
    pushStateFunction(L, 'GetPins', ['  local pins = {}'], states, bodies.pins, ['  return pins'], branchOk);
  }

  if (anyComponents && !ov('GetComponents')) {
    L.push('-- ============================================================');
    L.push('-- Embedded Components (GetComponents)');
    L.push('-- ============================================================');
    pushStateFunction(L, 'GetComponents', ['  local components = {}'], states, bodies.components, ['  return components'], branchOk);
  }

  if (anyWires && !ov('GetWiring')) {
    L.push('-- ============================================================');
    L.push('-- Wiring (GetWiring)');
    L.push('-- ============================================================');
    pushStateFunction(L, 'GetWiring', ['  local wiring = {}'], states, bodies.wires, ['  return wiring'], branchOk);
  }

  L.push('-- ============================================================');
  L.push('-- Runtime logic (Lua)');
  L.push('-- ============================================================');
  L.push(runtimeBlock(runtime, controlWiringRuntime(project, stateOf[0])));
  L.push('');
  return L.join('\n');
}
