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
