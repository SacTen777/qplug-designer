// createFader.js – control layout style "Fader" (Q-SYS look: track + thumb + value box)
// Orientation is automatic: wider than tall -> horizontal, otherwise vertical (like Q-SYS).
// FaderStyle: Classic (pill thumb), Round, Square, Tick (wide bar + thin plate), None (bar only).
function renderFader(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-fader pv-item', 'ctrl', 'ctrl:' + name, index);
  const ctrl = ctrlOf(name);
  // Q-SYS style strings may carry the fader style as a second word ("Fader None")
  const stWords = String(l.Style || '').trim().split(/\s+/);
  const fs = String(l.FaderStyle || stWords[1] || 'Classic').trim().toLowerCase() || 'classic';
  // Fader None draws the value inside the bar -> no space is reserved for a separate textbox
  const g = qsGaugeGeom(fs === 'none' ? Object.assign({}, l, { ShowTextbox: false }) : l);
  const horiz = g.horiz, cross = g.cross, areaCross = g.areaCross;
  d.classList.add(horiz ? 'fader-h' : 'fader-v');
  qsPlainRoot(d, horiz);

  // thumb colour: Q-SYS uses the layout Color (default: pale yellow); the track is grey
  const thumbColor = (typeof l.Color === 'string' && l.Color) ? l.Color : '#f4ee8c';
  const edge = (typeof l.StrokeColor === 'string' && l.StrokeColor) ? l.StrokeColor : '#696969';
  const trackFill = '#d3d3d3';
  const border = '1px solid ' + edge;
  const shadow = '1px 1px 2px rgba(0,0,0,.28)';

  const area = document.createElement('div');
  area.className = 'fader-area';
  area.style.position = 'relative';
  area.style.flex = '0 0 auto';
  area.style.width = (horiz ? g.areaLen : areaCross) + 'px';
  area.style.height = (horiz ? areaCross : g.areaLen) + 'px';

  const ctr = areaCross / 2;
  // Q-SYS: thin slot (~5.5 px on a 46 px wide fader), light grey fill, 1 px outline
  const tThick = Math.max(3, Math.round(areaCross * 0.12));    // thin track (Classic / Round / Square)
  const barThick = Math.max(4, Math.round(areaCross * 0.9));   // wide bar (None / Tick)
  const rect = function (cls, along, crossSz, radius, bg, borderStyle) {
    // along = position/size on the track axis, crossSz = size across the track
    const pos = horiz
      ? { left: along[0] + 'px', top: (ctr - crossSz[0] / 2) + 'px', width: along[1] + 'px', height: crossSz[0] + 'px' }
      : { top: along[0] + 'px', left: (ctr - crossSz[0] / 2) + 'px', height: along[1] + 'px', width: crossSz[0] + 'px' };
    return qsPart(area, cls, Object.assign({ position: 'absolute', background: bg, border: borderStyle, borderRadius: (typeof radius === 'string') ? radius : radius + 'px', boxShadow: cls.indexOf('fader-thumb') >= 0 ? shadow : 'none', boxSizing: 'border-box', cursor: 'default' }, pos));
  };
  const track = function (thick) {
    rect('fader-track', [0, g.areaLen], [thick, 0], Math.ceil(thick / 2), trackFill, border);
  };
  const thumbEnd = function (thickAlong) {
    // thumb sits at the low end of the track: bottom (vertical) / left (horizontal)
    return horiz ? [0, thickAlong] : [g.areaLen - thickAlong, thickAlong];
  };

  if (fs === 'none') {
    // Q-SYS "Fader None" (measured in Q-SYS Designer): dark bar with a filled value portion
    // in the layout Color; the value text sits centred inside the bar (Show textbox)
    const fillColor = (typeof l.Color === 'string' && l.Color) ? l.Color : '#646464';
    rect('fader-bar', [0, g.areaLen], [barThick, 0], 2, '#1c1c1c', border);
    let frac = 0;
    if (ctrl) {
      const dv = Number(ctrl.DefaultValue), mn = Number(ctrl.Min), mx = Number(ctrl.Max);
      if (isFinite(dv) && isFinite(mn) && isFinite(mx) && mx > mn) frac = qsClamp((dv - mn) / (mx - mn), 0, 1);
    }
    if (frac > 0) {
      const fw = Math.max(2, Math.round(g.areaLen * frac));
      rect('fader-fill', [0, fw], [barThick, 0], 2, fillColor, 'none');
    }
    if (l.ShowTextbox) {
      const t = qsPart(area, 'fader-val', {
        position: 'absolute', left: '0', top: '0', width: '100%', height: '100%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: (typeof l.TextColor === 'string' && l.TextColor) ? l.TextColor : '#ffffff',
        fontSize: Math.max(8, Math.min(16, Math.round(l.FontSize || 12))) + 'px',
        fontFamily: gfxFontStack(l.Font || 'Roboto'),
        pointerEvents: 'none', whiteSpace: 'nowrap'
      });
      t.textContent = qsNoneValueText(ctrl);
    }
  } else if (fs === 'tick') {
    // wide bar + thin tick plate (the thumb)
    rect('fader-bar', [0, g.areaLen], [barThick, 0], 1, trackFill, border);
    const plateAlong = Math.max(3, Math.round(areaCross * 0.13));
    const plateCross = Math.max(4, Math.round(areaCross * 1.0));
    rect('fader-thumb fader-tick', thumbEnd(plateAlong), [plateCross, 0], 1, thumbColor, border);
  } else if (fs === 'round') {
    track(tThick);
    const dd = Math.max(6, Math.round(areaCross * 0.92));
    rect('fader-thumb fader-round', thumbEnd(dd), [dd, 0], '50%', thumbColor, border);
  } else if (fs === 'square') {
    track(tThick);
    const ss = Math.max(6, Math.round(areaCross * 0.82));
    rect('fader-thumb fader-square', thumbEnd(ss), [ss, 0], 2, thumbColor, border);
  } else {
    // Classic: rounded pill thumb on a thin track (Q-SYS: ~0.84 x 0.36 of the fader width)
    track(tThick);
    const pAlong = Math.max(6, Math.round(areaCross * 0.36));
    const pCross = Math.max(6, Math.round(areaCross * 0.84));
    rect('fader-thumb fader-classic', thumbEnd(pAlong), [pCross, 0], Math.round(Math.min(pAlong, pCross) / 2), thumbColor, border);
  }

  // optional value textbox: left of a horizontal fader, below a vertical one
  // (Fader None draws the value inside the bar instead)
  let box = null;
  if (l.ShowTextbox && fs !== 'none') {
    box = qsValueBox(horiz ? g.boxAlong : g.boxCross, horiz ? g.boxCross : g.boxAlong,
      qsDefaultText(ctrl), Math.max(8, Math.min(12, Math.round(cross * 0.28))),
      (typeof l.TextColor === 'string' && l.TextColor) ? l.TextColor : '');
  }
  if (horiz) {
    if (box) { d.style.gap = g.gap + 'px'; d.appendChild(box); }
    d.appendChild(area);
  } else {
    d.appendChild(area);
    if (box) { d.style.gap = g.gap + 'px'; d.appendChild(box); }
  }

  d.title = name + ' (Fader' + ((l.FaderStyle || stWords[1]) ? ' ' + (l.FaderStyle || stWords[1]) : '') + ')' +
    (arrayCount > 1 ? ' [' + index + '/' + arrayCount + ']' : '') +
    (l.PrettyName ? ' (' + l.PrettyName + ')' : '');
  return d;
}
