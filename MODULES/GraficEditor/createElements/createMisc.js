// meter bar (Q-SYS look): vertical/horizontal by proportions, Segmented = stacked blocks,
// all other MeterStyles = one solid bar; ShowTextbox adds the small value box
function renderMeter(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-meter pv-item', 'ctrl', 'ctrl:' + name, index);
  const ctrl = ctrlOf(name);
  const g = qsGaugeGeom(l);
  const horiz = g.horiz, areaCross = g.areaCross;
  d.classList.add(horiz ? 'meter-h' : 'meter-v');
  qsPlainRoot(d, horiz);

  const barColor = (typeof l.Color === 'string' && l.Color) ? l.Color : '#c0c0c0';
  const edge = (typeof l.StrokeColor === 'string' && l.StrokeColor) ? l.StrokeColor : '#7b7b7b';
  const border = '1px solid ' + edge;
  const seg = String(l.MeterStyle || '').trim().toLowerCase() === 'segmented';

  const area = document.createElement('div');
  area.className = 'meter-area';
  const aW = horiz ? g.areaLen : areaCross, aH = horiz ? areaCross : g.areaLen;
  area.style.cssText = 'position:relative;flex:0 0 auto;width:' + aW + 'px;height:' + aH + 'px;display:flex;' +
    (horiz ? 'flex-direction:row;' : 'flex-direction:column;') + 'align-items:stretch;overflow:hidden;';
  if (typeof l.BackgroundColor === 'string' && l.BackgroundColor) area.style.background = l.BackgroundColor;

  if (seg) {
    // segmented meter: stacked blocks with small gaps (Segment count = layout MeterSegments, 3..100)
    const want = parseInt(l.MeterSegments, 10);
    const n = (want >= 2) ? Math.min(100, want) : qsClamp(Math.round(g.areaLen / Math.max(8, areaCross * 0.55)), 2, 24);
    const gp = Math.max(1, Math.round(areaCross * 0.06));
    const segLen = Math.max(2, (g.areaLen - gp * (n - 1)) / n);
    area.style.gap = gp + 'px';
    for (let i = 0; i < n; i++) {
      const blk = document.createElement('div');
      blk.className = 'meter-seg';
      blk.style.cssText = 'flex:0 0 auto;box-sizing:border-box;background:' + barColor + ';border:' + border + ';' +
        (horiz ? 'width:' + segLen + 'px;height:' + areaCross + 'px;' : 'height:' + segLen + 'px;width:' + areaCross + 'px;');
      area.appendChild(blk);
    }
  } else {
    // single solid bar
    const bar = document.createElement('div');
    bar.className = 'meter-bar';
    bar.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;box-sizing:border-box;background:' +
      ((typeof l.BackgroundColor === 'string' && l.BackgroundColor) ? 'transparent' : barColor) +
      ';border:' + border + ';';
    area.appendChild(bar);
  }

  let box = null;
  if (l.ShowTextbox) {
    box = qsValueBox(horiz ? g.boxAlong : g.boxCross, horiz ? g.boxCross : g.boxAlong,
      qsDefaultText(ctrl), Math.max(8, Math.min(12, Math.round(g.cross * 0.28))),
      (typeof l.TextColor === 'string' && l.TextColor) ? l.TextColor : '');
  }
  if (horiz) {
    if (box) { d.style.gap = g.gap + 'px'; d.appendChild(box); }
    d.appendChild(area);
  } else {
    d.appendChild(area);
    if (box) { d.style.gap = g.gap + 'px'; d.appendChild(box); }
  }

  d.title = name + ' (Meter' + (l.MeterStyle ? ' ' + l.MeterStyle : '') + ')' +
    (arrayCount > 1 ? ' [' + index + '/' + arrayCount + ']' : '');
  return d;
}

function renderListBox(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-listbox pv-item', 'ctrl', 'ctrl:' + name, index);
  applyElementStyle(d, l, { defaultBg: '#b4b4b4', autoTextColor: true });
  d.textContent = legendText(l, index) || (arrayCount > 1 ? name + ' ' + index : name);
  d.title = name + ' (' + (l.Style || 'ListBox') + ')' + (arrayCount > 1 ? ' [' + index + '/' + arrayCount + ']' : '');
  return d;
}

function renderMedia(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-media pv-item', 'ctrl', 'ctrl:' + name, index);
  applyElementStyle(d, l, { defaultBg: '#2b2b2b', autoTextColor: true });
  d.textContent = legendText(l, index) || name;
  d.title = name + ' (Media)';
  return d;
}

// Style "None": the control is hidden in Q-SYS but still has pins -> show a faint
// placeholder in the editor so it can be selected and positioned.
function renderNone(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-none pv-item', 'ctrl', 'ctrl:' + name, index);
  d.textContent = name + ' (hidden)';
  d.title = name + ' – Style "None" (not visible in Q-SYS, pins only)';
  return d;
}
