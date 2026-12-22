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
  'IconColor', 'WordWrap', 'TextBoxStyle', 'ShowTextbox', 'BackgroundColor', 'MeterStyle', 'Fill', 'ControlUnit',
  'TextBoxHeight', 'TextFontSize', 'DrawChrome', 'IndicatorType',
  // internal / handled elsewhere
  'Page', 'ExtraPages', 'PageLayouts', 'PageElements', 'PageHidden', 'Invisible', 'Direction', 'Spacing',
  'Hidden', 'HideFrom', 'Elements', 'PrettyName', 'Position', 'Size', 'Style', 'ZOrder'];

// Q-SYS executes the runtime section only when the Controls table exists, and the
// QSC encryption tool (used for .qplugx2) requires the runtime code to begin with
// "if Controls then" verbatim (leading comments are allowed). Wrap the merged
// script tabs when the user did not write that block themselves.
function runtimeBlock(runtime) {
  const code = String(runtime || '').trim();
  // skip leading blank lines and comment lines
  const stripped = code.replace(/^(?:[ \t]*(?:--[^\n]*)?\r?\n)*/, '');
  if (/^\s*if\s+Controls\s+then\b/.test(stripped)) return code;
  return 'if Controls then\n' + (code || '  -- (no runtime code)') + '\nend';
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
    const styleParts = [];
    if (l.Invisible) styleParts.push('Style = "None"');   // hidden in the Layers list (pins stay)
    else if (qsysLayoutStyle(l)) styleParts.push('Style = ' + luaStr(qsysLayoutStyle(l)));
    styleParts.push(...layoutStyleExtras(l, ctrl));
    if (l.Style === 'Label' && !l.IsReadOnly) styleParts.push('IsReadOnly = true');
    if (l.ZOrder !== undefined && l.ZOrder !== null && l.ZOrder !== '') {
      styleParts.push('ZOrder = ' + luaNum(l.ZOrder));      // explicit ZOrder (e.g. from an original plugin)
    } else if (ranker) {
      const z = ranker('ctrl', name, page);
      if (z !== null) styleParts.push('ZOrder = ' + z);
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

function buildLua(project) {
  const info = project.info || {};
  const pages = Array.isArray(project.pages) && project.pages.length
    ? project.pages
    : [{ Name: 'Page 1' }];
  const multiPage = pages.length > 1;
  const ranker = layerOrderIsNatural(project) ? null : makePageRanker(project);
  const runtime = mergeScripts(orderedScripts(project)) || project.runtime || '';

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

  // Preload: constants / helper functions / tables used by the reserved functions
  if (project.preludeCode && String(project.preludeCode).trim()) {
    L.push('-- ============================================================');
    L.push('-- Preload (constants, helper functions, tables, used by the reserved functions)');
    L.push('-- ============================================================');
    L.push(String(project.preludeCode).replace(/\s+$/, ''));
    L.push('');
  }

  if (project.prettyName) {
    L.push('-- ============================================================');
    L.push('-- Pretty Name (GetPrettyName)');
    L.push('-- ============================================================');
    L.push('function GetPrettyName(props)');
    L.push('  return ' + luaStr(project.prettyName));
    L.push('end');
    L.push('');
  }

  const blockColor = hexToRgbTable(project.color || '#666666');
  if (blockColor) {
    L.push('-- ============================================================');
    L.push('-- Plugin Color (GetColor)');
    L.push('-- ============================================================');
    L.push('function GetColor(props)');
    L.push('  return ' + blockColor);
    L.push('end');
    L.push('');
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

  L.push('-- ============================================================');
  L.push('-- Controls (GetControls)');
  L.push('-- ============================================================');
  L.push('function GetControls(props)');
  L.push('  local ctrls = {}');
  (project.controls || []).forEach(c => {
    const isProp = c.CountSource === 'property' && c.CountProperty;
    const l = (project.layout || {})[c.Name] || {};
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
  L.push('  return ctrls');
  L.push('end');
  L.push('');

  L.push('-- ============================================================');
  L.push('-- Pages (GetPages)');
  L.push('-- ============================================================');
  L.push('local pagenames = { ' + pages.map(p => luaStr(p.Name)).join(', ') + ' }');
  L.push('');
  L.push('function GetPages(props)');
  L.push('  local pages = {}');
  pages.forEach(p => L.push('  table.insert(pages, { name = ' + luaStr(p.Name) + ' })'));
  L.push('  return pages');
  L.push('end');
  L.push('');

  L.push('-- ============================================================');
  L.push('-- Layout (GetControlLayout)');
  L.push('-- ============================================================');
  L.push('function GetControlLayout(props)');
  L.push('  local layout = {}');
  L.push('  local graphics = {}');
  L.push('');

  if (!multiPage) {
    graphicLines(project, pages[0].Name, ranker, '  ').forEach(x => L.push(x));
    if (ranker) L.push('');
    layoutLines(project, pages[0].Name, ranker, '  ').forEach(x => L.push(x));
  } else {
    L.push('  local CurrentPage = pagenames[props["page_index"].Value]');
    pages.forEach((p, i) => {
      L.push('  ' + (i === 0 ? 'if' : 'elseif') + ' CurrentPage == ' + luaStr(p.Name) + ' then');
      graphicLines(project, p.Name, ranker, '    ').forEach(x => L.push(x));
      layoutLines(project, p.Name, ranker, '    ').forEach(x => L.push(x));
    });
    L.push('  end');
  }

  L.push('');
  L.push('  return layout, graphics');
  L.push('end');
  L.push('');

  if (Array.isArray(project.pins) && project.pins.length) {
    L.push('-- ============================================================');
    L.push('-- Pins (GetPins)');
    L.push('-- ============================================================');
    L.push('function GetPins(props)');
    L.push('  local pins = {}');
    project.pins.forEach(p => {
      const parts = ['Name = ' + luaStr(p.Name || 'Pin'), 'Direction = ' + luaStr(p.Direction || 'input')];
      if (p.Domain) parts.push('Domain = ' + luaStr(p.Domain));
      L.push('  table.insert(pins, { ' + parts.join(', ') + ' })');
    });
    L.push('  return pins');
    L.push('end');
    L.push('');
  }

  if (Array.isArray(project.components) && project.components.length) {
    L.push('-- ============================================================');
    L.push('-- Embedded Components (GetComponents)');
    L.push('-- ============================================================');
    L.push('function GetComponents(props)');
    L.push('  local components = {}');
    project.components.forEach(c => {
      const parts = ['Name = ' + luaStr(c.Name || 'Component'), 'Type = ' + luaStr(c.Type || 'mixer')];
      const kv = parseKeyValues(c.Props);
      if (kv.length) {
        parts.push('Properties = { ' + kv.map(pair => '["' + pair[0].replace(/"/g, '\\"') + '"] = ' + luaVal(pair[1])).join(', ') + ' }');
      }
      L.push('  table.insert(components, { ' + parts.join(', ') + ' })');
    });
    L.push('  return components');
    L.push('end');
    L.push('');
  }

  if (project.wiringText && String(project.wiringText).trim()) {
    // one wire per line: "source -> dest1, dest2" (destinations are separate strings)
    const wires = String(project.wiringText).split(/\r?\n/)
      .map(l => l.trim()).filter(Boolean)
      .map(l => {
        const parts = l.split('->');
        const src = (parts[0] || '').trim();
        const dsts = (parts[1] || '').split(',').map(s => s.trim()).filter(Boolean);
        return src ? [src].concat(dsts) : [];
      })
      .filter(w => w.length);
    if (wires.length) {
      L.push('-- ============================================================');
      L.push('-- Wiring (GetWiring)');
      L.push('-- ============================================================');
      L.push('function GetWiring(props)');
      L.push('  local wiring = {}');
      wires.forEach(w => L.push('  table.insert(wiring, { ' + w.map(x => luaStr(x)).join(', ') + ' })'));
      L.push('  return wiring');
      L.push('end');
      L.push('');
    }
  }

  L.push('-- ============================================================');
  L.push('-- Runtime logic (Lua)');
  L.push('-- ============================================================');
  L.push(runtimeBlock(runtime));
  L.push('');
  return L.join('\n');
}
