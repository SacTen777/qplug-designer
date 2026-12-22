// createFader.js – control layout style "Fader"
function renderFader(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-fader pv-item', 'ctrl', 'ctrl:' + name, index);
  applyElementStyle(d, l, { defaultBg: '#b4b4b4', autoTextColor: true });
  const track = document.createElement('div');
  track.className = 'fader-track';
  d.appendChild(track);
  if (l.ShowTextbox) {
    const box = document.createElement('span');
    box.className = 'fader-value';
    box.textContent = legendText(l, index) || (arrayCount > 1 ? name + ' ' + index : name);
    d.appendChild(box);
  }
  d.title = name + (arrayCount > 1 ? ' [' + index + '/' + arrayCount + ']' : '') +
    (l.PrettyName ? ' (' + l.PrettyName + ')' : '');
  return d;
}
