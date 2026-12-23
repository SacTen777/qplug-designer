// createKnob.js – control layout style "Knob" (Q-SYS look: dome on a rectangular base)
// Drawn with an inline SVG so it scales with the control size; Color = knob colour.
function renderKnob(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-knob pv-item', 'ctrl', 'ctrl:' + name, index);
  const W = Math.max(8, (l.Size && l.Size[0]) || 100);
  const H = Math.max(8, (l.Size && l.Size[1]) || 100);
  qsPlainRoot(d, false);

  const fill = (typeof l.Color === 'string' && l.Color) ? l.Color : ((typeof l.Fill === 'string' && l.Fill) ? l.Fill : '#f8f8f8');
  const stroke = (typeof l.StrokeColor === 'string' && l.StrokeColor) ? l.StrokeColor : '#6f6f6f';
  const s = Math.max(6, Math.min(W, H / 1.06));          // knob width in px
  const sw = (l.StrokeWidth != null && l.StrokeWidth !== '' && Number(l.StrokeWidth) > 0)
    ? (Number(l.StrokeWidth) * 100 / s)
    : 2.4;                                               // viewBox units

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'knob-svg');
  svg.setAttribute('width', s);
  svg.setAttribute('height', Math.round(s * 1.06));
  svg.setAttribute('viewBox', '0 0 100 106');
  svg.style.display = 'block';
  svg.style.overflow = 'visible';

  const mk = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    svg.appendChild(e);
    return e;
  };
  // dome (upper half circle) + rectangular base
  mk('path', {
    d: 'M 2 56 A 48 48 0 0 1 98 56 L 98 104 L 2 104 Z',
    fill: fill, stroke: stroke, 'stroke-width': sw, 'stroke-linejoin': 'round'
  });
  // dome base line (separates dome and base like in Q-SYS)
  mk('line', { x1: 2, y1: 56, x2: 98, y2: 56, stroke: stroke, 'stroke-width': sw });
  // soft highlight on the dome
  mk('path', {
    d: 'M 18 48 A 38 38 0 0 1 54 15',
    fill: 'none', stroke: 'rgba(255,255,255,.75)', 'stroke-width': 4.5, 'stroke-linecap': 'round'
  });

  d.appendChild(svg);
  d.title = name + ' (Knob)' + (arrayCount > 1 ? ' [' + index + '/' + arrayCount + ']' : '') +
    (l.PrettyName ? ' (' + l.PrettyName + ')' : '');
  return d;
}
