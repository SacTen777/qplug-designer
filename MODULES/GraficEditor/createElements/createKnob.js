// createKnob.js – control layout style "Knob"
function renderKnob(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-knob pv-item', 'ctrl', 'ctrl:' + name, index);
  applyElementStyle(d, l, { defaultBg: '#b4b4b4', autoTextColor: true });
  if (l.Size && Math.abs((l.Size[0] || 0) - (l.Size[1] || 0)) < 2 && !l.CornerRadius) d.style.borderRadius = '50%';
  d.textContent = arrayCount > 1 ? name + ' ' + index : name;
  d.title = name + (arrayCount > 1 ? ' [' + index + '/' + arrayCount + ']' : '') +
    (l.PrettyName ? ' (' + l.PrettyName + ')' : '');
  return d;
}
