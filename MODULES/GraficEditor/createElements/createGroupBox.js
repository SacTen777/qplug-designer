// createGroupBox.js – graphic type "GroupBox": Q-SYS look – rounded frame with the title
// sitting in a notch cut into the top border (HTextAlign: Left / Center / Right),
// Fill = background, StrokeColor/StrokeWidth = outline, CornerRadius = corner radius.
function renderGroupBox(g, index) {
  const d = elDiv('el-gfx el-groupbox pv-item', 'gfx', 'gfx:' + index, null);
  const W = Math.max(10, (g.Size && g.Size[0]) || 100);
  const H = Math.max(10, (g.Size && g.Size[1]) || 40);
  const sw = (g.StrokeWidth != null && g.StrokeWidth !== '') ? Math.max(0, Number(g.StrokeWidth) || 0) : 1;
  const stroke = (typeof g.StrokeColor === 'string' && g.StrokeColor) ? g.StrokeColor : '#333333';
  const fill = (typeof g.Fill === 'string' && g.Fill) ? g.Fill : 'none';
  const fs = (g.FontSize != null && g.FontSize !== '') ? Math.max(6, Number(g.FontSize) || 11) : 11;
  const text = (g.Text != null) ? String(g.Text) : '';

  d.style.background = 'transparent';
  d.style.border = 'none';
  d.style.padding = '0';
  d.style.margin = '0';
  d.style.borderRadius = '0';
  d.style.overflow = 'visible';

  // font used for the title (also needed to measure the notch width)
  const wfn = (typeof qplugFontWeight === 'function') ? qplugFontWeight
    : (TOP && typeof TOP.qplugFontWeight === 'function') ? TOP.qplugFontWeight : null;
  const weight = g.IsBold ? '700'
    : String(wfn ? wfn(g.FontStyle || '') : (/bold|black/i.test(g.FontStyle || '') ? '600' : '400'));
  const family = gfxFontStack(g.Font) || "'Segoe UI', Tahoma, sans-serif";

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.style.cssText = 'position:absolute;left:0;top:0;display:block;overflow:visible;pointer-events:none;';

  const inset = sw / 2;
  const rr = Math.max(0.01, Math.min(
    (g.CornerRadius != null && g.CornerRadius !== '') ? Math.max(0, Number(g.CornerRadius) || 0) : 6,
    Math.max(0, (W - sw) / 2 - 0.01), Math.max(0, (H - sw) / 2 - 0.01)));
  const ix = inset, iy = inset, iw = W - sw, ih = H - sw;   // inner edge of the stroke
  const f = n => (Math.round(n * 100) / 100);
  let notch = null;

  if (text) {
    let textW = 0;
    try {
      const cv = document.createElement('canvas').getContext('2d');
      cv.font = weight + ' ' + fs + 'px ' + family;
      textW = cv.measureText(text).width;
    } catch (e) { textW = text.length * fs * 0.55; }
    const pad = Math.round(fs * 0.65);
    const notchW = Math.min(iw - 4, textW + pad * 2 + 2);
    const depth = Math.min(Math.round(fs * 1.25), Math.max(4, ih - 6));
    const ny = iy + depth;
    const rt = Math.min(Math.round(fs * 0.55), notchW / 2, depth);
    const align = String(g.HTextAlign || 'Center');
    let x0;
    if (/left/i.test(align)) x0 = ix + Math.max(rr, Math.round(fs * 0.7));
    else if (/right/i.test(align)) x0 = W - inset - Math.max(rr, Math.round(fs * 0.7)) - notchW;
    else x0 = (W - notchW) / 2;
    x0 = qsClamp(x0, ix + 2, Math.max(ix + 2, W - inset - notchW - 2));
    const x1 = x0 + notchW;
    const tx = /left/i.test(align) ? x0 + pad : (/right/i.test(align) ? x1 - pad : W / 2);
    notch = { x0, x1, ny, rt, tx, anchor: /left/i.test(align) ? 'start' : (/right/i.test(align) ? 'end' : 'middle'), ty: ny - Math.round(fs * 0.3) };
  }

  const r = rr;
  let p = 'M ' + f(ix + r) + ' ' + f(iy) + ' ';
  if (notch) {
    p += 'H ' + f(notch.x0) + ' ' +
      'Q ' + f(notch.x0) + ' ' + f(notch.ny) + ' ' + f(notch.x0 + notch.rt) + ' ' + f(notch.ny) + ' ' +
      'H ' + f(notch.x1 - notch.rt) + ' ' +
      'Q ' + f(notch.x1) + ' ' + f(notch.ny) + ' ' + f(notch.x1) + ' ' + f(iy) + ' ';
  }
  p += 'H ' + f(ix + iw - r) + ' ' +
    'A ' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(ix + iw) + ' ' + f(iy + r) + ' ' +
    'V ' + f(iy + ih - r) + ' ' +
    'A ' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(ix + iw - r) + ' ' + f(iy + ih) + ' ' +
    'H ' + f(ix + r) + ' ' +
    'A ' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(ix) + ' ' + f(iy + ih - r) + ' ' +
    'V ' + f(iy + r) + ' ' +
    'A ' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(ix + r) + ' ' + f(iy) + ' Z';

  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', p);
  path.setAttribute('fill', fill);
  path.setAttribute('stroke', sw > 0 ? stroke : 'none');
  path.setAttribute('stroke-width', sw);
  svg.appendChild(path);

  if (notch) {
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', f(notch.tx));
    t.setAttribute('y', f(notch.ty));
    t.setAttribute('text-anchor', notch.anchor);
    t.setAttribute('font-family', family);
    t.setAttribute('font-size', fs);
    t.setAttribute('font-weight', weight);
    t.setAttribute('fill', (typeof g.Color === 'string' && g.Color) ? g.Color : '#141414');
    t.textContent = text;
    svg.appendChild(t);
  }

  d.appendChild(svg);
  d.title = 'GroupBox' + (text ? ': ' + text : '');
  return d;
}
