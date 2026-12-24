// createKnob.js – control layout style "Knob" (Q-SYS look: half-circle dome on a body)
// Q-SYS geometry (measured in Q-SYS Designer): the dome's diameter is ALWAYS the full
// control width (dome height = width / 2); the body below the dome stretches to the
// control height. A control that is only half as tall as wide is just the dome (no body),
// a tall narrow one is a dome with a long body. Colour is ghost white (#f8f8ff) with a
// #696969 outline, a horizontal dome/base line and a soft shadow crescent on the dome's left.
// Drawn as inline SVG in real pixel coordinates so it scales with the control size.
let knobClipSeq = 0;

function renderKnob(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-knob pv-item', 'ctrl', 'ctrl:' + name, index);
  const W = Math.max(8, (l.Size && l.Size[0]) || 100);
  const H = Math.max(8, (l.Size && l.Size[1]) || 100);
  qsPlainRoot(d, false);

  const fill = '#f8f8ff';
  const stroke = (typeof l.StrokeColor === 'string' && l.StrokeColor) ? l.StrokeColor : '#696969';
  const swRaw = (l.StrokeWidth != null && l.StrokeWidth !== '' && !isNaN(Number(l.StrokeWidth))) ? Number(l.StrokeWidth) : 1;
  const sw = Math.max(0.6, Math.min(swRaw, Math.min(W, H) / 4));
  const half = sw / 2;
  const R = Math.max(1, (W - sw) / 2);          // dome radius = half the control width
  const cx = W / 2;
  const baseY = half + R;                       // dome base / body separator
  const bottom = H - half;
  const yb = bottom;
  const fullDome = baseY <= yb + 0.01;          // enough height for the whole half circle

  let shape;
  if (fullDome) {
    shape = 'M ' + half + ' ' + baseY +
      ' A ' + R + ' ' + R + ' 0 0 1 ' + (W - half) + ' ' + baseY;
    if (yb > baseY + 0.5) shape += ' L ' + (W - half) + ' ' + yb + ' L ' + half + ' ' + yb; // body
    shape += ' Z';
  } else {
    // control shorter than a half circle -> circular segment cut by the bottom edge
    const dy = baseY - yb;
    const hc = Math.sqrt(Math.max(0, R * R - dy * dy));
    shape = 'M ' + (cx - hc) + ' ' + yb + ' A ' + R + ' ' + R + ' 0 0 1 ' + (cx + hc) + ' ' + yb + ' Z';
  }

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'knob-svg');
  svg.setAttribute('width', W);
  svg.setAttribute('height', H);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.style.display = 'block';
  svg.style.overflow = 'visible';

  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  };

  // 1) fill
  mk('path', { d: shape, fill: fill, stroke: 'none' });

  // 2) shadow crescent on the left inner side of the dome (Q-SYS: soft dark band along the
  //    dome's left edge, vanishing toward the apex). Built as a lune: outer dome circle
  //    minus an equal circle shifted right/down, clipped to the dome (not the body).
  const clipId = 'knobClip' + (++knobClipSeq);
  const domeShape = fullDome
    ? 'M ' + half + ' ' + baseY + ' A ' + R + ' ' + R + ' 0 0 1 ' + (W - half) + ' ' + baseY + ' Z'
    : shape;
  const defs = mk('defs', {});
  const clip = mk('clipPath', { id: clipId }, defs);
  mk('path', { d: domeShape }, clip);
  const dx = R * 0.07, dy = R * 0.09;
  const c2x = cx + dx, c2y = baseY + dy;
  const lune = 'M ' + (cx - R) + ' ' + baseY +
    ' A ' + R + ' ' + R + ' 0 1 1 ' + (cx + R) + ' ' + baseY +
    ' A ' + R + ' ' + R + ' 0 1 1 ' + (cx - R) + ' ' + baseY + ' Z' +
    ' M ' + (c2x - R) + ' ' + c2y +
    ' A ' + R + ' ' + R + ' 0 1 0 ' + (c2x + R) + ' ' + c2y +
    ' A ' + R + ' ' + R + ' 0 1 0 ' + (c2x - R) + ' ' + c2y + ' Z';
  mk('path', { d: lune, fill: 'rgba(0,0,0,0.22)', 'fill-rule': 'evenodd', 'clip-path': 'url(#' + clipId + ')' });

  // 3) dome/base separator line
  if (fullDome) {
    mk('line', { x1: half, y1: baseY, x2: W - half, y2: baseY, stroke: stroke, 'stroke-width': sw });
  }

  // 4) outline
  mk('path', { d: shape, fill: 'none', stroke: stroke, 'stroke-width': sw, 'stroke-linejoin': 'round' });

  d.appendChild(svg);
  d.title = name + ' (Knob)' + (arrayCount > 1 ? ' [' + index + '/' + arrayCount + ']' : '') +
    (l.PrettyName ? ' (' + l.PrettyName + ')' : '');
  return d;
}
