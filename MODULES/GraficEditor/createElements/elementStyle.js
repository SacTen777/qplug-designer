// elementStyle.js – shared helpers for all element renderers
// Access to the project store (top window)
function P() { return TOP.Project; }
function GFXP() { return window.parent; }

function gfxEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function elDiv(cls, kind, key, index) {
  const d = document.createElement('div');
  d.className = cls;
  d.dataset.kind = kind;
  d.dataset.key = key;
  if (index != null) d.dataset.index = index;
  return d;
}

// Elements are positioned via transform (Moveable works on e.transform directly)
function placeElement(el, x, y, w, h) {
  el.style.width = w + 'px';
  el.style.height = h + 'px';
  el.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
  el.dataset.rx = x;
  el.dataset.ry = y;
}

function parseTranslate(t) {
  const m = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px\s*\)/.exec(t || '');
  return m ? [parseFloat(m[1]), parseFloat(m[2])] : null;
}

// css font stack for the preview (Fonts.js lives in the shell window)
function gfxFontStack(name) {
  if (!name) return '';
  if (typeof qplugFontStack === 'function') return qplugFontStack(name);
  if (TOP && typeof TOP.qplugFontStack === 'function') return TOP.qplugFontStack(name);
  return "'" + name + "', 'Segoe UI', sans-serif";
}

// '#rrggbb' helpers for the preview (Q-SYS darkens button colours, auto text colour)
function hexLuminance(hex) {
  const m = /^#?([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})/.exec(hex || '');
  if (!m) return 1;
  const r = parseInt(m[1], 16) / 255, g = parseInt(m[2], 16) / 255, b = parseInt(m[3], 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function darkenHex(hex, f) {
  const m = /^#?([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})/.exec(hex || '');
  if (!m) return hex;
  return '#' + [1, 2, 3].map(i => {
    const v = Math.max(0, Math.min(255, Math.round(parseInt(m[i], 16) * f)));
    return v.toString(16).padStart(2, '0');
  }).join('');
}

// Apply Q-SYS style fields to a preview element.
// Keep it simple: the preview must show the SIZE and the COLORS of the element
// exactly as Q-SYS Designer will draw it (Color = fill / text color, TextColor,
// Fill, StrokeColor/StrokeWidth, CornerRadius, FontSize, Font, IsBold, H/VTextAlign,
// Margin, Padding, WordWrap, TextBoxStyle).
//   opts.darkenBg      – Q-SYS draws a button's "on" colour at ~50 % brightness
//   opts.autoTextColor – no TextColor set: Q-SYS picks white/black by contrast
function applyElementStyle(el, s, opts) {
  opts = opts || {};
  let bg = '';
  if (opts.colorIsText) {
    if (typeof s.Color === 'string' && s.Color) el.style.color = s.Color;
  } else if (typeof s.Color === 'string' && s.Color) {
    bg = s.Color;
  } else if (opts.defaultBg) {
    bg = opts.defaultBg;
  }
  if (typeof s.Fill === 'string' && s.Fill) bg = s.Fill;
  if (s.TextBoxStyle === 'NoBackground') bg = 'transparent';
  else if (s.TextBoxStyle === 'Meter') bg = '#2b2b2b';
  if (bg && bg !== 'transparent' && opts.darkenBg) bg = darkenHex(bg, opts.darkenBg);
  if (bg) el.style.background = bg;
  if (typeof s.TextColor === 'string' && s.TextColor) el.style.color = s.TextColor;
  else if (opts.autoTextColor && bg && bg !== 'transparent') {
    el.style.color = hexLuminance(bg) < 0.55 ? '#ffffff' : '#000000';
  }
  const sizeKey = opts.sizeKey || 'FontSize';
  if (s[sizeKey]) el.style.fontSize = s[sizeKey] + 'px';
  const fontKey = opts.fontKey || 'Font';
  if (s[fontKey]) el.style.fontFamily = gfxFontStack(s[fontKey]);
  if (s.FontStyle) {
    el.style.fontStyle = /italic/i.test(s.FontStyle) ? 'italic' : 'normal';
    var fw = (typeof qplugFontWeight === 'function') ? qplugFontWeight
      : (TOP && typeof TOP.qplugFontWeight === 'function') ? TOP.qplugFontWeight : null;
    el.style.fontWeight = String(fw ? fw(s.FontStyle) : (/bold|black/i.test(s.FontStyle) ? 600 : 400));
  }
  if (s.IsBold) el.style.fontWeight = '700';
  if (s.CornerRadius != null && s.CornerRadius !== '') el.style.borderRadius = s.CornerRadius + 'px';
  if (s.Margin) el.style.margin = s.Margin + 'px';
  if (s.Padding) el.style.padding = s.Padding + 'px';
  if (typeof s.StrokeColor === 'string' && s.StrokeColor) el.style.borderColor = s.StrokeColor;
  if (s.StrokeWidth != null && s.StrokeWidth !== '') {
    el.style.borderWidth = s.StrokeWidth + 'px';
    el.style.borderStyle = 'solid';
  }
  if (s.HTextAlign) {
    el.style.textAlign = s.HTextAlign;
    el.style.justifyContent = /left/i.test(s.HTextAlign) ? 'flex-start' : (/right/i.test(s.HTextAlign) ? 'flex-end' : 'center');
  }
  if (s.VTextAlign) {
    el.style.alignItems = /top/i.test(s.VTextAlign) ? 'flex-start' : (/bottom/i.test(s.VTextAlign) ? 'flex-end' : 'center');
  }
  if (s.WordWrap) {
    el.style.whiteSpace = 'normal';
    el.style.wordBreak = 'break-word';
  }
}

// mime type for a stored image extension
function imageMime(ext) {
  ext = (ext || 'png').toLowerCase();
  if (ext === 'svg') return 'svg+xml';
  if (ext === 'jpg') return 'jpeg';
  return ext;
}

// control lookup for renderers (Icon / ControlUnit / IndicatorType live on the control)
function ctrlOf(name) {
  const p = P();
  return p && p.controls ? p.controls.find(c => c.Name === name) : null;
}

// Legend text for the preview: "{i}" becomes the element number (array controls,
// e.g. Legend "IN {i}" -> "IN 1", "IN 2" … — exported as "IN " .. i)
function legendText(l, index) {
  if (!l || l.Legend == null) return '';
  return String(l.Legend).replace(/\{i\}/g, index != null ? String(index) : '');
}

// ---------- Q-SYS-like control drawings (Fader / Knob / Meter / GroupBox) ----------
function qsClamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// small white value box used by Fader / Meter with layout ShowTextbox
function qsValueBox(w, h, text, fontSize, color) {
  const b = document.createElement('div');
  b.className = 'qs-textbox';
  b.style.width = Math.max(6, Math.round(w)) + 'px';
  b.style.height = Math.max(6, Math.round(h)) + 'px';
  b.style.fontSize = Math.max(8, Math.min(12, Math.round(fontSize || 10))) + 'px';
  if (color) b.style.color = color;
  b.textContent = text == null ? '' : String(text);
  return b;
}

// value shown in the preview textbox: the control's default value (fallback "0")
function qsDefaultText(ctrl) {
  if (ctrl && ctrl.DefaultValue !== undefined && ctrl.DefaultValue !== null && ctrl.DefaultValue !== '') return String(ctrl.DefaultValue);
  return '0';
}

// value text of a "Fader None" bar, formatted like Q-SYS Designer (integer unit -> "3",
// float -> 3 decimals without the leading zero: 0.25 -> ".250")
function qsNoneValueText(ctrl) {
  const v = (ctrl && ctrl.DefaultValue !== undefined && ctrl.DefaultValue !== null && ctrl.DefaultValue !== '') ? ctrl.DefaultValue : 0;
  if (ctrl && /integer/i.test(String(ctrl.ControlUnit || ''))) return String(Math.round(Number(v) || 0));
  const n = Number(v);
  if (!isFinite(n)) return String(v);
  return n.toFixed(3).replace(/^(-?)0\./, '$1.');
}

// layered child div (absolute parts of the Q-SYS drawings)
function qsPart(parent, cls, st) {
  const e = document.createElement('div');
  e.className = cls;
  if (st) Object.assign(e.style, st);
  parent.appendChild(e);
  return e;
}

// transparent root for the drawn controls (no box, no border – only the parts are visible)
function qsPlainRoot(d, horiz) {
  d.style.background = 'transparent';
  d.style.border = 'none';
  d.style.padding = '0';
  d.style.margin = '0';
  d.style.borderRadius = '0';
  d.style.display = 'flex';
  d.style.flexDirection = horiz ? 'row' : 'column';
  d.style.alignItems = 'center';
  d.style.justifyContent = 'center';
  d.style.overflow = 'hidden';
}

// shared geometry of a Q-SYS "gauge" control (Fader, Meter):
// orientation follows the proportions (wider than tall -> horizontal), the optional
// value textbox sits left (horizontal) or below (vertical)
function qsGaugeGeom(l) {
  const W = Math.max(8, (l.Size && l.Size[0]) || 100);
  const H = Math.max(8, (l.Size && l.Size[1]) || 24);
  const horiz = W > H;
  const cross = horiz ? H : W;
  const len = horiz ? W : H;
  let boxAlong = 0, boxCross = 0;
  if (l.ShowTextbox) {
    if (horiz) { boxCross = Math.min(cross, 64); boxAlong = qsClamp(Math.round(cross * 0.9), 12, 64); }
    else { boxCross = cross; boxAlong = qsClamp(Math.round(cross * 0.42), 10, 26); }
  }
  const gap = l.ShowTextbox ? Math.max(2, Math.round(cross * 0.1)) : 0;
  const areaLen = Math.max(6, len - boxAlong - gap);
  return { W, H, horiz, cross, len, boxAlong, boxCross, gap, areaLen, areaCross: cross };
}
