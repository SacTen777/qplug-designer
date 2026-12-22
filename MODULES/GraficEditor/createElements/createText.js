// createText.js – control layout style "Text" (text box / text readout)
function renderTextControl(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-textbox pv-item', 'ctrl', 'ctrl:' + name, index);
  applyElementStyle(d, l, { defaultBg: '#b4b4b4', autoTextColor: true });
  d.textContent = legendText(l, index) || (arrayCount > 1 ? name + ' ' + index : name);
  d.title = name + (arrayCount > 1 ? ' [' + index + '/' + arrayCount + ']' : '') +
    (l.PrettyName ? ' (' + l.PrettyName + ')' : '');
  return d;
}
