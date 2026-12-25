// createControlProperties.js – properties of the selected element (control or graphic)
// All mutations go through the project store (top window) so every pane stays in sync.
function P() { return TOP.Project; }
let selfEditUntil = 0;
let currentKey = null;

function selfEdit() {
  selfEditUntil = Date.now() + 300;
}

function T() {
  const key = TOP.selectedKeys[TOP.selectedKeys.length - 1];
  const t = key ? TOP.elementByKey(key) : null;
  // No Stacking: a single array element selected in the UI Editor edits its own layout
  // (the element's PageElements override) instead of the control's base layout
  if (t && t.kind === 'ctrl') {
    const base = P().layout[t.name];
    const n = Math.max(1, Math.floor(TOP.controlCount(t.name)) || 1);
    const idx = TOP.selectedIndex;
    if (base && n > 1 && base.Direction === 'none' && idx) {
      const ov = TOP.arrayElementOverride(t.name, idx, false);
      if (ov) return Object.assign({}, t, { item: ov });
    }
  }
  return t;
}

function showField(id, vis) {
  const lbl = document.getElementById(id + 'Label');
  const el = document.getElementById(id);
  if (lbl) lbl.style.display = vis ? '' : 'none';
  if (el) el.style.display = vis ? '' : 'none';
  const clr = document.getElementById(id + 'Clear');
  if (clr) clr.style.display = vis ? '' : 'none';
}

const COLOR_FIELDS = ['Color', 'TextColor', 'Fill', 'StrokeColor', 'OffColor', 'BackgroundColor', 'IconColor'];

// "Display style" is the only selector in the Properties pane; the Q-SYS GetControls
// ControlType (Button / Knob / Indicator / Text) is derived from it automatically —
// exactly how Q-SYS pairs a layout style with its control type:
//   Button → Button · Knob/Fader → Knob (value) · Meter/Led/Indicator/Status → Indicator ·
//   Text/TextBox/Text Field/ComboBox/ListBox → Text
// Styles without a clear counterpart (None, Media) keep the current control type.
const STYLE_CONTROL_TYPE = {
  button: 'Button', knob: 'Knob', fader: 'Knob',
  meter: 'Indicator', led: 'Indicator', indicator: 'Indicator', status: 'Indicator',
  text: 'Text', textbox: 'Text', combobox: 'Text', listbox: 'Text'
};
function controlTypeForStyle(style) {
  const s = String(style || '').trim().toLowerCase().split(/\s+/)[0];
  return STYLE_CONTROL_TYPE[s] || null;
}

// font style dropdown – the valid FontStyle values depend on the selected font
// (Q-SYS: "Font and FontStyle Combinations"); an unknown/old value is kept as an option
function fillFontStyles(font, current) {
  const sel = document.getElementById('cp-FontStyle');
  if (!sel) return;
  const list = (typeof TOP.qplugFontStyles === 'function') ? TOP.qplugFontStyles(font) : ['Regular'];
  let html = '<option value="">(default Regular)</option>' + list.map(s => '<option>' + s + '</option>').join('');
  if (current && list.indexOf(current) < 0) html += '<option>' + current + '</option>';
  sel.innerHTML = html;
  sel.value = current || '';
}

function setColor(id, hex) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.background = (typeof hex === 'string' && /^#[0-9a-fA-F]{6}/.test(hex)) ? hex : '#242424';
}

// set a <select> value; an unknown value (e.g. Style "Fader None" from an imported
// project) is added as an option so it stays visible
function setSelectValue(id, value) {
  const sel = document.getElementById(id);
  if (!sel) return;
  if (value && !Array.prototype.some.call(sel.options, o => o.value === value)) {
    const o = document.createElement('option');
    o.textContent = value;
    o.value = value;
    sel.appendChild(o);
  }
  sel.value = value || '';
}

// Q-SYS style strings may carry a second word (e.g. "Fader None" from real plugins):
// the first word is the display style, the second the fader style when FaderStyle is unset
function styleWordsOf(l) {
  return String((l && l.Style) || '').trim().split(/\s+/).filter(Boolean);
}
function baseStyleOf(l) {
  return styleWordsOf(l)[0] || '';
}
function faderStyleOf(l) {
  if (l && l.FaderStyle) return l.FaderStyle;
  return styleWordsOf(l)[1] || '';
}

// ---------- process node (selected in the Process Editor) ----------
let pnNodeId = null;
let pnRows = [];

function pnRangeHint(p) {
  if (p.type === 'enum' && p.options) return p.options.length + ' choices';
  if (p.min != null && p.max != null) return p.min + ' – ' + p.max;
  return '';
}

function pnSyncReset(row, p, value) {
  const btn = row.querySelector('.pn-reset');
  if (!btn) return;
  const same = (p.type === 'boolean') ? (!!value === !!p.default) : (String(value) === String(p.default));
  btn.style.visibility = same ? 'hidden' : '';
}

function pnApplyFilter() {
  const f = (document.getElementById('cpNodeFilter').value || '').trim().toLowerCase();
  pnRows.forEach(r => {
    const hit = !f || r.p.label.toLowerCase().indexOf(f) >= 0 || String(r.p.luaKey || '').toLowerCase().indexOf(f) >= 0;
    r.row.style.display = hit ? '' : 'none';
  });
}

function fillProcessNode() {
  const sec = document.getElementById('cpNodeSec');
  const ids = (TOP.processSelection || []);
  const pe = (typeof TOP.PROCESSEDITOR === 'function') ? TOP.PROCESSEDITOR() : null;
  if (!ids.length || !pe || typeof pe.getNodeInfo !== 'function') {
    sec.style.display = 'none';
    pnNodeId = null;
    pnRows = [];
    return false;
  }
  const info = pe.getNodeInfo(ids[0]);
  if (!info) { sec.style.display = 'none'; pnNodeId = null; pnRows = []; return false; }

  document.getElementById('cpEmpty').style.display = 'none';
  document.getElementById('cpBody').style.display = 'none';
  sec.style.display = '';
  pnNodeId = info.id;
  document.getElementById('cpNodeTitle').textContent = info.title;
  document.getElementById('cpNodeInfo').textContent = info.info || '';

  const host = document.getElementById('cpNodeProps');
  host.innerHTML = '';
  pnRows = [];
  document.getElementById('cpNodeFilter').value = '';

  const props = info.props || [];
  const hasFilter = props.length > 4;
  document.getElementById('cpNodeFilterWrap').style.display = hasFilter ? '' : 'none';

  props.forEach(p => {
    const row = document.createElement('div');
    row.className = 'pn-row' + (p.pin ? ' pn-pin' : '');
    row.dataset.key = p.key;
    row.title = p.tip || p.key;

    const lab = document.createElement('div');
    lab.className = 'pn-label';
    const nm = document.createElement('span');
    nm.className = 'pn-name';
    nm.textContent = p.label;
    const sub = document.createElement('span');
    sub.className = 'pn-sub';
    const hint = pnRangeHint(p);
    sub.textContent = (p.luaKey || p.key) + (hint ? '  ·  ' + hint : '');
    lab.appendChild(nm);
    lab.appendChild(sub);
    row.appendChild(lab);

    const ctl = document.createElement('div');
    ctl.className = 'pn-ctl';
    let el;
    if (p.type === 'boolean') {
      el = document.createElement('input');
      el.type = 'checkbox';
      el.className = 'pn-in';
      el.checked = !!p.value;
      el.addEventListener('change', () => {
        pe.setNodeProperty(info.id, p.key, el.checked);
        pnSyncReset(row, p, el.checked);
      });
    } else if (p.type === 'enum') {
      el = document.createElement('select');
      el.className = 'pn-in';
      (p.options || []).forEach(o => {
        const opt = document.createElement('option');
        opt.value = String(o.value);
        opt.textContent = o.label;
        el.appendChild(opt);
      });
      el.value = String(p.value);
      el.addEventListener('change', () => {
        const v = parseFloat(el.value);
        pe.setNodeProperty(info.id, p.key, v);
        pnSyncReset(row, p, v);
      });
    } else if (p.type === 'number') {
      el = document.createElement('input');
      el.type = 'number';
      el.className = 'pn-in';
      el.step = (p.step != null) ? String(p.step) : 'any';
      if (p.min != null) el.min = String(p.min);
      if (p.max != null) el.max = String(p.max);
      el.value = (p.value == null ? '' : p.value);
      el.addEventListener('change', () => {
        const n = parseFloat(el.value);
        const v = isNaN(n) ? (p.default != null ? p.default : 0) : n;
        pe.setNodeProperty(info.id, p.key, v);
        const cur = pe.getNodeInfo(info.id);
        const cp = cur && cur.props.find(x => x.key === p.key);
        if (cp && cp.value != null) el.value = cp.value;
        pnSyncReset(row, p, cp ? cp.value : v);
      });
    } else {
      el = document.createElement('input');
      el.type = 'text';
      el.className = 'pn-in';
      el.value = (p.value == null ? '' : p.value);
      el.addEventListener('change', () => {
        pe.setNodeProperty(info.id, p.key, el.value);
        pnSyncReset(row, p, el.value);
      });
    }
    if (p.readonly) el.disabled = true;
    ctl.appendChild(el);

    if (p.key !== 'name' && p.default !== undefined) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pn-reset';
      btn.textContent = '\u21ba';
      btn.title = 'Reset to default' + (p.default !== null && p.default !== '' ? ' (' + p.default + ')' : '');
      btn.addEventListener('click', () => {
        pe.setNodeProperty(info.id, p.key, p.default);
        fillProcessNode();
      });
      ctl.appendChild(btn);
    }
    row.appendChild(ctl);
    host.appendChild(row);
    pnRows.push({ row, p, el });
    pnSyncReset(row, p, p.value);
  });

  if (!props.length) {
    const e = document.createElement('div');
    e.className = 'empty-hint';
    e.textContent = 'This node has no editable properties.';
    host.appendChild(e);
  }

  // components without design-time properties (Q-SYS: "no configurable properties")
  if (info.noProps) {
    const hint = document.createElement('div');
    hint.className = 'pn-noprops';
    hint.textContent = 'Q-SYS: this component has no configurable properties. Its controls are available at runtime via comp:GetControls().';
    host.appendChild(hint);
  }

  // exportable control pins (Schematic): checkbox = pin shown on the node and wired
  // as runtime Lua on export (only concrete Q-SYS controls of supported components)
  if (info.controlPins && info.controlPins.length) {
    const det = document.createElement('details');
    det.className = 'pn-ctrls pn-pins';
    const enabledCount = info.controlPins.filter(p => p.enabled).length;
    const sum = document.createElement('summary');
    sum.textContent = 'Control pins (Schematic) · ' + enabledCount + ' of ' + info.controlPins.length + ' enabled';
    det.appendChild(sum);
    const filter = document.createElement('input');
    filter.type = 'text';
    filter.className = 'pn-in pn-pin-filter';
    filter.placeholder = 'Filter pins…';
    det.appendChild(filter);
    const list = document.createElement('div');
    list.className = 'pn-ctrl-list';
    info.controlPins.forEach(cp => {
      const row = document.createElement('label');
      row.className = 'pn-ctrl-row pn-pin-row';
      row.dataset.pin = String(cp.pin).toLowerCase();
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!cp.enabled;
      cb.addEventListener('change', () => {
        pe.setNodeProperty(info.id, '__pin:' + cp.pin, cb.checked);
        fillProcessNode();
      });
      const n = document.createElement('span');
      n.className = 'pn-ctrl-name';
      n.textContent = cp.pin;
      const t = document.createElement('span');
      t.className = 'pn-ctrl-type pn-ct-' + cp.kind;
      t.textContent = cp.kind;
      row.appendChild(cb);
      row.appendChild(n);
      row.appendChild(t);
      row.title = 'Control "' + cp.lua + '" (' + cp.kind + ')';
      list.appendChild(row);
    });
    filter.addEventListener('input', () => {
      const q = filter.value.trim().toLowerCase();
      list.querySelectorAll('.pn-pin-row').forEach(r => {
        r.style.display = (!q || r.dataset.pin.indexOf(q) >= 0) ? '' : 'none';
      });
    });
    det.appendChild(list);
    host.appendChild(det);
  }

  // runtime controls of the component (read-only reference for scripting)
  if (info.controls && info.controls.length) {
    const det = document.createElement('details');
    det.className = 'pn-ctrls';
    const sum = document.createElement('summary');
    sum.textContent = 'Controls (runtime) · ' + info.controls.length;
    det.appendChild(sum);
    const list = document.createElement('div');
    list.className = 'pn-ctrl-list';
    info.controls.forEach(c => {
      const row = document.createElement('div');
      row.className = 'pn-ctrl-row';
      const n = document.createElement('span');
      n.className = 'pn-ctrl-name';
      n.textContent = c.name;
      const t = document.createElement('span');
      t.className = 'pn-ctrl-type pn-ct-' + c.type;
      t.textContent = c.type;
      const d = document.createElement('span');
      d.className = 'pn-ctrl-dir';
      d.textContent = c.dir === 'both' ? 'in/out' : c.dir;
      row.appendChild(n);
      row.appendChild(t);
      row.appendChild(d);
      list.appendChild(row);
    });
    det.appendChild(list);
    host.appendChild(det);
  }
  return true;
}

// refresh values of an already rendered node without rebuilding the DOM (keeps focus)
function refreshProcessNode() {
  const ids = (TOP.processSelection || []);
  if (!ids.length || pnNodeId == null || ids[0] !== pnNodeId) return false;
  const pe = (typeof TOP.PROCESSEDITOR === 'function') ? TOP.PROCESSEDITOR() : null;
  if (!pe || typeof pe.getNodeInfo !== 'function') return false;
  const info = pe.getNodeInfo(ids[0]);
  if (!info) return false;
  const props = info.props || [];
  if (props.length !== pnRows.length) return false;
  for (let i = 0; i < props.length; i++) {
    if (!pnRows[i] || pnRows[i].p.key !== props[i].key) return false;
  }
  document.getElementById('cpNodeTitle').textContent = info.title;
  document.getElementById('cpNodeInfo').textContent = info.info || '';
  props.forEach((p, i) => {
    const r = pnRows[i];
    r.p = p;
    if (p.type === 'boolean') {
      if (r.el !== document.activeElement) r.el.checked = !!p.value;
    } else if (document.activeElement !== r.el) {
      r.el.value = (p.value == null ? '' : p.value);
    }
    pnSyncReset(r.row, p, p.value);
  });
  return true;
}

// ---------- fill ----------
function fill() {
  if (fillProcessNode()) { currentKey = null; return; }
  const t = T();
  document.getElementById('cpEmpty').style.display = t ? 'none' : '';
  document.getElementById('cpBody').style.display = t ? '' : 'none';
  if (!t) { currentKey = null; return; }
  const newKey = t.kind === 'gfx' ? 'gfx:' + t.index : 'ctrl:' + t.name;
  currentKey = newKey;

  const isCtrl = t.kind === 'ctrl';
  const item = t.item;
  const ctrl = t.ctrl;
  const style = isCtrl ? (baseStyleOf(item) || 'Text') : item.Type;
  const gfxType = isCtrl ? null : item.Type;

  document.getElementById('cp-BaseTitle').textContent = isCtrl ? 'Control' : 'Graphic';
  showField('cp-Name', isCtrl);
  showField('cp-GfxType', !isCtrl);
  showField('cp-PrettyName', isCtrl);
  showField('cp-Legend', isCtrl && style === 'Button');
  showField('cp-Text', !isCtrl && ['Label', 'GroupBox', 'Text', 'Header'].includes(gfxType));

  if (isCtrl) {
    document.getElementById('cp-Name').value = t.name;
    document.getElementById('cp-PrettyName').value = item.PrettyName || '';
  } else {
    document.getElementById('cp-GfxType').value = item.Type;
  }
  document.getElementById('cp-Legend').value = item.Legend || '';
  document.getElementById('cp-Text').value = item.Text || '';
  document.getElementById('cp-X').value = item.Position[0];
  document.getElementById('cp-Y').value = item.Position[1];
  document.getElementById('cp-W').value = item.Size[0];
  document.getElementById('cp-H').value = item.Size[1];

  // page assignment (only relevant with more than one page)
  showField('cp-Page', TOP.Project.pages.length > 1);
  if (TOP.Project.pages.length > 1) {
    const sel = document.getElementById('cp-Page');
    sel.innerHTML = TOP.Project.pages.map(p =>
      '<option' + (p.Name === item.Page ? ' selected' : '') + '>' + p.Name + '</option>').join('');
  }

  // array section (controls only)
  document.getElementById('cp-ArraySec').style.display = isCtrl ? '' : 'none';
  if (isCtrl) fillArray(ctrl);

  // ---- Control (GetControls) section ----
  document.getElementById('cp-ControlSec').style.display = isCtrl ? '' : 'none';
  if (isCtrl) fillControl(ctrl, item, style);

  // ---- Style (layout) section ----
  const showStyle = isCtrl ? true : ['Label', 'GroupBox', 'Text', 'Rectangle', 'Header'].includes(gfxType);
  document.getElementById('cp-StyleSec').style.display = showStyle ? '' : 'none';
  showField('cp-Style', isCtrl);   // Display style sits in the Element section, right under Name
  if (!showStyle) return;

  const isTextGfx = !isCtrl && gfxType === 'Text';
  const isRect = !isCtrl && gfxType === 'Rectangle';
  const isLabel = !isCtrl && gfxType === 'Label';
  const isGroupBox = !isCtrl && gfxType === 'GroupBox';
  const isHeader = !isCtrl && gfxType === 'Header';

  showField('cp-Color', isCtrl || isRect || isTextGfx || isLabel || isGroupBox || isHeader);
  showField('cp-TextColor', isCtrl);
  showField('cp-Fill', isLabel || isGroupBox || isRect);
  showField('cp-StrokeColor', isCtrl || isGroupBox || isLabel || isRect);
  showField('cp-OffColor', isCtrl && (style === 'Button' || style === 'Indicator' || style === 'Led'));
  showField('cp-BackgroundColor', isCtrl && style === 'Meter');
  showField('cp-IconColor', isCtrl && style === 'Button');
  showField('cp-StrokeWidth', isCtrl || isGroupBox || isLabel || isRect);
  showField('cp-CornerRadius', isCtrl || isGroupBox || isLabel || isRect);
  showField('cp-Margin', isCtrl || isLabel);
  showField('cp-Padding', isCtrl || isLabel);
  showField('cp-FontSize', isCtrl || isLabel || isGroupBox || isHeader || isTextGfx);
  showField('cp-Font', isCtrl || isLabel || isGroupBox || isHeader || isTextGfx);
  showField('cp-FontStyle', isCtrl || isLabel || isGroupBox || isHeader || isTextGfx);
  showField('cp-HAlign', isCtrl || isLabel || isGroupBox || isHeader || isTextGfx);
  showField('cp-VAlign', isCtrl || isLabel || isGroupBox || isHeader || isTextGfx);
  showField('cp-WordWrap', (isCtrl && (style === 'Button' || style === 'Text')) || isLabel);
  showField('cp-ButtonStyle', isCtrl && style === 'Button');
  showField('cp-ButtonVisualStyle', isCtrl && style === 'Button');
  showField('cp-CustomButtonUp', isCtrl && style === 'Button' && (item.ButtonStyle || (ctrl && ctrl.ButtonType)) === 'Custom');
  showField('cp-CustomButtonDown', isCtrl && style === 'Button' && (item.ButtonStyle || (ctrl && ctrl.ButtonType)) === 'Custom');
  showField('cp-UnlinkOffColor', isCtrl && (style === 'Button' || style === 'Indicator' || style === 'Led'));
  showField('cp-TextBoxStyle', isCtrl && style === 'Text');
  showField('cp-ShowTextbox', isCtrl && (style === 'Fader' || style === 'Meter'));
  showField('cp-FaderStyle', isCtrl && style === 'Fader');
  showField('cp-IsReadOnly', isCtrl && style === 'Text');
  showField('cp-MeterStyle', isCtrl && style === 'Meter');
  showField('cp-MeterSegments', isCtrl && style === 'Meter' && String(item.MeterStyle || '').toLowerCase() === 'segmented');
  showField('cp-LedStyle', isCtrl && (style === 'Led' || style === 'Indicator'));
  showField('cp-ClassName', true);

  COLOR_FIELDS.forEach(f => setColor('cp-' + f, item[f]));
  setSelectValue('cp-Style', isCtrl ? (baseStyleOf(item) || 'Text') : '');
  document.getElementById('cp-FontSize').value = isTextGfx ? (item.TextSize != null ? item.TextSize : '') : (item.FontSize != null ? item.FontSize : '');
  document.getElementById('cp-Font').value = isTextGfx ? (item.TextFontStyle || '') : (item.Font || '');
  fillFontStyles(isTextGfx ? item.TextFontStyle : item.Font, item.FontStyle || '');
  document.getElementById('cp-CornerRadius').value = item.CornerRadius != null ? item.CornerRadius : '';
  document.getElementById('cp-Margin').value = item.Margin != null ? item.Margin : '';
  document.getElementById('cp-Padding').value = item.Padding != null ? item.Padding : '';
  document.getElementById('cp-StrokeWidth').value = item.StrokeWidth != null ? item.StrokeWidth : '';
  document.getElementById('cp-HAlign').value = item.HTextAlign || '';
  document.getElementById('cp-VAlign').value = item.VTextAlign || '';
  document.getElementById('cp-WordWrap').checked = !!item.WordWrap;
  document.getElementById('cp-ButtonStyle').value = item.ButtonStyle || (ctrl && ctrl.ButtonType) || 'Trigger';
  document.getElementById('cp-ButtonVisualStyle').value = item.ButtonVisualStyle || '';
  document.getElementById('cp-CustomButtonUp').value = item.CustomButtonUp || '';
  document.getElementById('cp-CustomButtonDown').value = item.CustomButtonDown || '';
  document.getElementById('cp-UnlinkOffColor').checked = !!item.UnlinkOffColor;
  document.getElementById('cp-TextBoxStyle').value = item.TextBoxStyle || '';
  document.getElementById('cp-ShowTextbox').checked = !!item.ShowTextbox;
  document.getElementById('cp-FaderStyle').value = isCtrl ? faderStyleOf(item) : '';
  document.getElementById('cp-IsReadOnly').checked = !!item.IsReadOnly;
  document.getElementById('cp-MeterStyle').value = item.MeterStyle || '';
  document.getElementById('cp-MeterSegments').value = (item.MeterSegments != null && item.MeterSegments !== '') ? item.MeterSegments : '';
  document.getElementById('cp-LedStyle').value = item.LedStyle || '';
  document.getElementById('cp-ClassName').value = item.ClassName || '';
}

// ---------- Control (GetControls) fields ----------
function fillControl(ctrl, item, style) {
  // the type selects belong to the control type (GetControls), not to the display style:
  // an Indicator control keeps its Indicator type even when it is shown as Style "Meter"/"Text"/"None"
  const ct = String(ctrl.ControlType || '').toLowerCase();
  const isKnob = ct === 'knob' || ct === 'fader';
  const isButton = ct === 'button';
  const isIndicator = ct === 'indicator';
  const bt = ctrl.ButtonType || item.ButtonStyle || 'Trigger';
  setSelectValue('cp-ButtonType', bt);
  setSelectValue('cp-ControlUnit', ctrl.ControlUnit || 'Float');
  setSelectValue('cp-IndicatorType', ctrl.IndicatorType || item.IndicatorType || 'Led');
  document.getElementById('cp-Min').value = (ctrl.Min != null) ? ctrl.Min : '';
  document.getElementById('cp-Max').value = (ctrl.Max != null) ? ctrl.Max : '';
  document.getElementById('cp-DefaultValue').value = (ctrl.DefaultValue != null) ? ctrl.DefaultValue : '';
  document.getElementById('cp-PinStyle').value = ctrl.PinStyle || '';
  document.getElementById('cp-UserPin').checked = !!ctrl.UserPin;

  showField('cp-ButtonType', isButton);
  showField('cp-ControlUnit', isKnob);
  showField('cp-IndicatorType', isIndicator);
  showField('cp-Min', isKnob || (isButton && bt === 'StateTrigger'));
  showField('cp-Max', isKnob || (isButton && bt === 'StateTrigger'));
  showField('cp-DefaultValue', true);
  showField('cp-PinStyle', true);
  showField('cp-UserPin', true);

  // icon settings (Q-SYS: Icon + IconType in GetControls, IconColor in the layout)
  const sel = document.getElementById('cp-Icon');
  const icons = TOP.QPLUG_ICONS || [];
  const cur = ctrl.Icon || '';
  const isCustom = cur && !icons.includes(cur);
  if (sel.dataset.built !== '1') {
    sel.innerHTML = '<option value="">(none)</option>' +
      icons.map(n => '<option>' + n + '</option>').join('') +
      '<option value="__custom__">(custom image / SVG)</option>';
    sel.dataset.built = '1';
  }
  if (isCustom) {
    sel.value = '__custom__';
    document.getElementById('cp-IconInfo').textContent = (ctrl.IconType || 'Image') + ' data (' + Math.round(cur.length / 1024) + ' KB)';
  } else {
    sel.value = cur;
    document.getElementById('cp-IconInfo').textContent = '';
  }
  document.getElementById('cp-IconType').value = ctrl.IconType || 'Icon';
  showField('cp-Icon', true);
  showField('cp-IconType', true);
}

// ---------- array fields ----------
function fillArray(ctrl) {
  const l = P().layout[ctrl.Name] || {};
  const dir = l.Direction === 'none' ? 'none' : (l.Direction === 'h' ? 'h' : 'v');
  const srcSel = document.getElementById('cs-Src');
  document.getElementById('cs-Dir').value = dir;
  srcSel.value = (dir !== 'none' && ctrl.CountSource === 'property') ? 'property' : 'fixed';
  srcSel.disabled = (dir === 'none');
  srcSel.title = (dir === 'none') ? 'No Stacking always uses a fixed count' : '';
  document.getElementById('cs-Count').value = ctrl.Count || 1;
  document.getElementById('cs-Gap').value = (l.Spacing != null ? l.Spacing : 3);
  document.getElementById('cs-GapRow').style.display = (dir === 'none') ? 'none' : '';

  const intProps = P().properties.filter(p => p.Type === 'integer');
  document.getElementById('cs-Prop').innerHTML = intProps.map(p =>
    '<option' + (p.Name === ctrl.CountProperty ? ' selected' : '') + '>' + p.Name + '</option>').join('');
  const prop = intProps.find(p => p.Name === ctrl.CountProperty);
  document.getElementById('cs-Min').value = prop ? prop.Min : 1;
  document.getElementById('cs-Max').value = prop ? prop.Max : 16;
  document.getElementById('cs-Start').value = prop ? prop.Value : (ctrl.Count || 1);
  document.getElementById('cs-fixed').style.display = srcSel.value === 'fixed' ? '' : 'none';
  document.getElementById('cs-prop').style.display = srcSel.value === 'property' ? '' : 'none';
}

// ---------- events ----------
function bind() {
  document.getElementById('cp-Name').addEventListener('change', () => {
    const t = T();
    if (t && t.kind === 'ctrl') {
      selfEdit();
      TOP.renameControl(t.name, document.getElementById('cp-Name').value);
    }
  });
  document.getElementById('cp-PrettyName').addEventListener('input', () => {
    const t = T();
    if (t && t.kind === 'ctrl') {
      selfEdit();
      t.item.PrettyName = document.getElementById('cp-PrettyName').value;
      TOP.markDirty();
      TOP.saveWorkSteps();
    }
  });
  document.getElementById('cp-Legend').addEventListener('input', () => {
    const t = T();
    if (t) {
      selfEdit();
      t.item.Legend = document.getElementById('cp-Legend').value;
      TOP.markDirty();
      TOP.saveWorkSteps();
      const g = TOP.GFX();
      if (g) g.projectChanged();
    }
  });
  document.getElementById('cp-Text').addEventListener('input', () => {
    const t = T();
    if (t && t.kind === 'gfx') {
      selfEdit();
      t.item.Text = document.getElementById('cp-Text').value;
      TOP.markDirty();
      TOP.saveWorkSteps();
      const g = TOP.GFX();
      if (g) g.projectChanged();
      const l = TOP.LYR();
      if (l) l.projectChanged();
    }
  });

  ['cp-X', 'cp-Y', 'cp-W', 'cp-H'].forEach(id => {
    document.getElementById(id).addEventListener('change', () => {
      const t = T();
      if (!t) return;
      const x = Math.round(+document.getElementById('cp-X').value || 0);
      const y = Math.round(+document.getElementById('cp-Y').value || 0);
      const w = Math.max(1, Math.round(+document.getElementById('cp-W').value || 10));
      const h = Math.max(1, Math.round(+document.getElementById('cp-H').value || 10));
      selfEdit();
      t.item.Position = [x, y];
      t.item.Size = [w, h];
      TOP.markDirty();
      TOP.saveWorkSteps();
      TOP.broadcast('projectChanged');
    });
  });

  // array fields: stacking direction ('v' | 'h' | 'none' = No Stacking)
  document.getElementById('cs-Dir').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    const v = document.getElementById('cs-Dir').value;
    if (v === 'none') TOP.toNoStacking(t.name);
    else TOP.toStacking(t.name, v);
    TOP.markDirty();
    TOP.saveWorkSteps();
    TOP.broadcast('projectChanged');
    fill();
  });
  document.getElementById('cs-Src').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    const c = t.ctrl;
    selfEdit();
    if (document.getElementById('cs-Src').value === 'property') {
      c.CountSource = 'property';
      let prop = P().properties.find(p => p.Type === 'integer' && p.Name === c.CountProperty);
      if (!prop) prop = P().properties.find(p => p.Type === 'integer');
      if (!prop) {
        TOP.addProperty('integer');
        prop = P().properties[P().properties.length - 1];
        prop.Name = TOP.uniqueName(c.Name + 'Count');
        prop.Value = c.Count || 1;
        prop.Min = 1;
        prop.Max = 16;
      }
      c.CountProperty = prop.Name;
      c.Count = Math.max(1, prop.Value || 1);
    } else {
      c.CountSource = 'fixed';
    }
    TOP.markDirty();
    TOP.saveWorkSteps();
    TOP.broadcast('projectChanged');
    fillArray(c);
  });
  document.getElementById('cs-Count').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    TOP.setControlField(t.name, 'Count', Math.max(1, Math.min(999, parseInt(document.getElementById('cs-Count').value) || 1)));
    document.getElementById('cs-Count').value = t.ctrl.Count;
    fillArray(t.ctrl);
  });
  // gap between the array elements (layout Spacing, default 3 px)
  document.getElementById('cs-Gap').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    let n = parseInt(document.getElementById('cs-Gap').value);
    if (isNaN(n) || n < 0) n = 3;
    n = Math.min(999, n);
    document.getElementById('cs-Gap').value = n;
    TOP.setLayoutField(t.name, 'Spacing', n === 3 ? null : n);
  });
  document.getElementById('cs-Prop').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    TOP.setControlField(t.name, 'CountProperty', document.getElementById('cs-Prop').value);
    fillArray(t.ctrl);
  });
  document.getElementById('cs-Min').addEventListener('change', () => {
    const t = T();
    const prop = t && t.ctrl && P().properties.find(p => p.Name === t.ctrl.CountProperty);
    if (prop) { selfEdit(); prop.Min = Math.max(1, parseInt(document.getElementById('cs-Min').value) || 1); TOP.markDirty(); TOP.saveWorkSteps(); }
  });
  document.getElementById('cs-Max').addEventListener('change', () => {
    const t = T();
    const prop = t && t.ctrl && P().properties.find(p => p.Name === t.ctrl.CountProperty);
    if (prop) { selfEdit(); prop.Max = Math.max(1, parseInt(document.getElementById('cs-Max').value) || 16); TOP.markDirty(); TOP.saveWorkSteps(); }
  });
  document.getElementById('cs-Start').addEventListener('change', () => {
    const t = T();
    const prop = t && t.ctrl && P().properties.find(p => p.Name === t.ctrl.CountProperty);
    if (prop) {
      selfEdit();
      const n = Math.max(1, Math.min(999, parseInt(document.getElementById('cs-Start').value) || 1));
      prop.Value = n;
      t.ctrl.Count = n;
      document.getElementById('cs-Start').value = n;
      TOP.markDirty();
      TOP.saveWorkSteps();
      TOP.broadcast('projectChanged');
    }
  });

  // ---- Control (GetControls) fields ----
  document.getElementById('cp-ButtonType').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    const v = document.getElementById('cp-ButtonType').value;
    TOP.setControlField(t.name, 'ButtonType', v);
    t.item.ButtonStyle = v;
    TOP.setLayoutField(t.name, 'ButtonStyle', v);
    fill();
  });
  document.getElementById('cp-ControlUnit').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    TOP.setControlField(t.name, 'ControlUnit', document.getElementById('cp-ControlUnit').value);
  });
  document.getElementById('cp-IndicatorType').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    const v = document.getElementById('cp-IndicatorType').value;
    TOP.setControlField(t.name, 'IndicatorType', v);
    TOP.setLayoutField(t.name, 'IndicatorType', v);
    fill();
  });
  document.getElementById('cp-Min').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    const v = document.getElementById('cp-Min').value;
    TOP.setControlField(t.name, 'Min', v === '' ? '' : parseFloat(v));
  });
  document.getElementById('cp-Max').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    const v = document.getElementById('cp-Max').value;
    TOP.setControlField(t.name, 'Max', v === '' ? '' : parseFloat(v));
  });
  document.getElementById('cp-DefaultValue').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    TOP.setControlField(t.name, 'DefaultValue', document.getElementById('cp-DefaultValue').value);
  });
  document.getElementById('cp-PinStyle').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    TOP.setControlField(t.name, 'PinStyle', document.getElementById('cp-PinStyle').value);
  });
  document.getElementById('cp-UserPin').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    TOP.setControlField(t.name, 'UserPin', document.getElementById('cp-UserPin').checked);
  });
  document.getElementById('cp-Icon').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    const v = document.getElementById('cp-Icon').value;
    if (v === '__custom__') { fill(); return; } // keep the current custom image
    selfEdit();
    if (!v) {
      TOP.setControlField(t.name, 'Icon', '');
      TOP.setControlField(t.name, 'IconType', '');
    } else {
      TOP.setControlField(t.name, 'Icon', v);
      TOP.setControlField(t.name, 'IconType', 'Icon');
    }
    fill();
  });
  document.getElementById('cp-IconType').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    TOP.setControlField(t.name, 'IconType', document.getElementById('cp-IconType').value);
  });
  document.getElementById('cp-IconImage').addEventListener('click', async () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    const res = await TOP.ipcRenderer.invoke('chooseImageFile', 'Choose icon image');
    if (!res || !res.dataUrl) return;
    const b64 = String(res.dataUrl).split(',')[1] || '';
    if (!b64) return;
    selfEdit();
    TOP.setControlField(t.name, 'Icon', b64);
    TOP.setControlField(t.name, 'IconType', res.ext === 'svg' ? 'SVG' : 'Image');
    fill();
  });
  document.getElementById('cp-IconClear').addEventListener('click', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    TOP.setControlField(t.name, 'Icon', '');
    TOP.setControlField(t.name, 'IconType', '');
    fill();
  });

  // ---- Style (layout) fields ----
  // Display style: also sets the GetControls control type (Q-SYS pairs style → control type)
  document.getElementById('cp-Style').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    const st = document.getElementById('cp-Style').value;
    // re-picking the current display style keeps a Q-SYS style string like "Fader None" intact
    if (st === baseStyleOf(t.item)) { fill(); return; }
    t.item.Style = st;
    const ct = controlTypeForStyle(st);
    if (ct && t.ctrl && t.ctrl.ControlType !== ct) {
      t.ctrl.ControlType = ct;
      // make a freshly derived control type usable right away (like addControl does)
      if (ct === 'Knob') {
        if (!t.ctrl.ControlUnit) t.ctrl.ControlUnit = 'Float';
        if (t.ctrl.Min == null) t.ctrl.Min = 0;
        if (t.ctrl.Max == null) t.ctrl.Max = 100;
      } else if (ct === 'Indicator' && !t.ctrl.IndicatorType) {
        t.ctrl.IndicatorType = 'Led';
      } else if (ct === 'Button' && !t.ctrl.ButtonType) {
        t.ctrl.ButtonType = 'Trigger';
      }
    }
    if (TOP.markDirty) TOP.markDirty();
    TOP.saveWorkSteps();
    TOP.broadcast('projectChanged');
    fill();   // the type-specific selects depend on the control type
  });

  COLOR_FIELDS.forEach(key2 => {
    const id = 'cp-' + key2;
    const el = document.getElementById(id);
    el.addEventListener('click', async () => {
      const t = T();
      if (!t) return;
      const res = await TOP.ipcRenderer.invoke('showColorpicker', t.item[key2] || '#ffffffff');
      if (!res) return;
      let hex = String(res);
      if (/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(hex)) hex = hex.slice(0, 7); // drop alpha
      selfEdit();
      t.item[key2] = hex;
      el.style.background = hex;
      TOP.markDirty();
      TOP.saveWorkSteps();
      const g = TOP.GFX();
      if (g) g.projectChanged();
    });
    document.getElementById(id + 'Clear').addEventListener('click', () => {
      const t = T();
      if (!t) return;
      selfEdit();
      delete t.item[key2];
      setColor(id, undefined);
      TOP.markDirty();
      TOP.saveWorkSteps();
      const g = TOP.GFX();
      if (g) g.projectChanged();
    });
  });

  document.getElementById('cp-FontSize').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    const n = parseInt(document.getElementById('cp-FontSize').value) || undefined;
    if (t.kind === 'gfx' && t.item.Type === 'Text') t.item.TextSize = n;
    else t.item.FontSize = n;
    commitItem();
  });
  document.getElementById('cp-Font').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    const v = document.getElementById('cp-Font').value || undefined;
    if (t.kind === 'gfx' && t.item.Type === 'Text') t.item.TextFontStyle = v;
    else t.item.Font = v;
    commitItem();
    // the available font styles depend on the font
    fillFontStyles(v, t.item.FontStyle || '');
  });
  document.getElementById('cp-FontStyle').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    const v = document.getElementById('cp-FontStyle').value || undefined;
    if (v) t.item.FontStyle = v; else delete t.item.FontStyle;
    commitItem();
  });
  ['CornerRadius', 'Margin', 'Padding', 'StrokeWidth'].forEach(k => {
    document.getElementById('cp-' + k).addEventListener('change', () => {
      const t = T();
      if (!t) return;
      selfEdit();
      const n = parseInt(document.getElementById('cp-' + k).value);
      if (isNaN(n)) delete t.item[k]; else t.item[k] = n;
      commitItem();
    });
  });
  document.getElementById('cp-HAlign').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    const v = document.getElementById('cp-HAlign').value;
    if (v) t.item.HTextAlign = v; else delete t.item.HTextAlign;
    commitItem();
  });
  document.getElementById('cp-VAlign').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    const v = document.getElementById('cp-VAlign').value;
    if (v) t.item.VTextAlign = v; else delete t.item.VTextAlign;
    commitItem();
  });
  document.getElementById('cp-WordWrap').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    t.item.WordWrap = document.getElementById('cp-WordWrap').checked || undefined;
    commitItem();
  });
  document.getElementById('cp-ButtonStyle').addEventListener('change', () => {
    const t = T();
    if (!t || t.kind !== 'ctrl') return;
    selfEdit();
    const v = document.getElementById('cp-ButtonStyle').value;
    t.item.ButtonStyle = v;
    if (t.ctrl) t.ctrl.ButtonType = v;
    commitItem();
    fill();
  });
  document.getElementById('cp-ButtonVisualStyle').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    const v = document.getElementById('cp-ButtonVisualStyle').value;
    if (v) t.item.ButtonVisualStyle = v; else delete t.item.ButtonVisualStyle;
    commitItem();
  });
  document.getElementById('cp-FaderStyle').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    // a combined Q-SYS style ("Fader None") becomes Style "Fader" + explicit FaderStyle
    const w = styleWordsOf(t.item);
    if (w.length > 1) t.item.Style = w[0];
    const v = document.getElementById('cp-FaderStyle').value;
    if (v) t.item.FaderStyle = v; else delete t.item.FaderStyle;
    commitItem();
  });
  ['CustomButtonUp', 'CustomButtonDown'].forEach(k => {
    document.getElementById('cp-' + k).addEventListener('change', () => {
      const t = T();
      if (!t) return;
      selfEdit();
      const v = document.getElementById('cp-' + k).value;
      if (v) t.item[k] = v; else delete t.item[k];
      commitItem();
    });
  });
  document.getElementById('cp-UnlinkOffColor').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    t.item.UnlinkOffColor = document.getElementById('cp-UnlinkOffColor').checked || undefined;
    commitItem();
  });
  document.getElementById('cp-TextBoxStyle').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    const v = document.getElementById('cp-TextBoxStyle').value;
    if (v) t.item.TextBoxStyle = v; else delete t.item.TextBoxStyle;
    commitItem();
  });
  document.getElementById('cp-ShowTextbox').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    t.item.ShowTextbox = document.getElementById('cp-ShowTextbox').checked || undefined;
    commitItem();
  });
  document.getElementById('cp-IsReadOnly').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    t.item.IsReadOnly = document.getElementById('cp-IsReadOnly').checked || undefined;
    commitItem();
  });
  document.getElementById('cp-MeterStyle').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    const v = document.getElementById('cp-MeterStyle').value;
    if (v) t.item.MeterStyle = v; else delete t.item.MeterStyle;
    commitItem();
    fill();   // "Segment count" only applies to Segmented meters
  });
  document.getElementById('cp-MeterSegments').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    const el = document.getElementById('cp-MeterSegments');
    let n = parseInt(el.value, 10);
    if (isNaN(n)) { delete t.item.MeterSegments; el.value = ''; }
    else { n = Math.max(3, Math.min(100, n)); t.item.MeterSegments = n; el.value = n; }
    commitItem();
  });
  document.getElementById('cp-LedStyle').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    const v = document.getElementById('cp-LedStyle').value;
    if (v) t.item.LedStyle = v; else delete t.item.LedStyle;
    commitItem();
  });
  document.getElementById('cp-ClassName').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    const v = document.getElementById('cp-ClassName').value.trim();
    if (t.kind === 'gfx') TOP.setGraphicField(t.index, 'ClassName', v || null);
    else TOP.setLayoutField(t.name, 'ClassName', v || null);
  });
  document.getElementById('cp-Page').addEventListener('change', () => {
    const t = T();
    if (!t) return;
    selfEdit();
    t.item.Page = document.getElementById('cp-Page').value;
    TOP.markDirty();
    TOP.saveWorkSteps();
    TOP.broadcast('projectChanged');
    TOP.broadcast('selectionChanged');
  });
}

// style field committed -> re-render the editor
function commitItem(rerender) {
  TOP.markDirty();
  TOP.saveWorkSteps();
  if (rerender !== false) {
    const g = TOP.GFX();
    if (g) g.projectChanged();
  }
}

// ---------- events from the store ----------
function projectChanged() {
  if (Date.now() < selfEditUntil) return;
  if ((TOP.processSelection || []).length) {
    if (!refreshProcessNode()) fillProcessNode();
    return;
  }
  const t = T();
  const key = t ? (t.kind === 'gfx' ? 'gfx:' + t.index : 'ctrl:' + t.name) : null;
  if (!t || key !== currentKey) { fill(); return; }
  // same element: refresh position/size only (style inputs keep the focus)
  document.getElementById('cp-X').value = t.item.Position[0];
  document.getElementById('cp-Y').value = t.item.Position[1];
  document.getElementById('cp-W').value = t.item.Size[0];
  document.getElementById('cp-H').value = t.item.Size[1];
}

function selectionChanged() { fill(); }

// font list (Q-SYS fonts)
window.addEventListener('DOMContentLoaded', () => {
  const sel = document.getElementById('cp-Font');
  TOP.QPLUG_FONTS.forEach(f => {
    const o = document.createElement('option');
    o.textContent = f;
    sel.appendChild(o);
  });
  bind();
  document.getElementById('cpNodeFilter').addEventListener('input', pnApplyFilter);
  fill();
});
