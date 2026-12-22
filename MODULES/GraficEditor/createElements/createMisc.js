// createMisc.js – remaining Q-SYS layout styles: Meter, ListBox, ComboBox, Media, None
function renderMeter(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-meter pv-item', 'ctrl', 'ctrl:' + name, index);
  applyElementStyle(d, l, { defaultBg: '#2b2b2b', autoTextColor: true });
  if (l.BackgroundColor) d.style.background = l.BackgroundColor;
  if (l.ShowTextbox) {
    const t = document.createElement('span');
    t.className = 'meter-value';
    t.textContent = legendText(l, index) || (arrayCount > 1 ? name + ' ' + index : name);
    d.appendChild(t);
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
