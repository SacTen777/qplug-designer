// createIndicator.js – control layout styles "Indicator" / "Led" (Led, Meter, Text, Status)
function renderIndicator(l, name, index, arrayCount) {
  const ctrl = ctrlOf(name);
  const itype = (ctrl && ctrl.IndicatorType) || l.IndicatorType || 'Led';
  const d = elDiv('el-ctrl el-indicator pv-item', 'ctrl', 'ctrl:' + name, index);
  applyElementStyle(d, l, { defaultBg: '#ff2323', autoTextColor: true });
  if (itype === 'Led') {
    d.classList.add('el-led');
    if (!l.CornerRadius) d.style.borderRadius = '50%';
  } else if (itype === 'Meter') {
    d.classList.add('el-meter');
  }
  const text = legendText(l, index) || ((itype === 'Text' || itype === 'Status') ? (arrayCount > 1 ? name + ' ' + index : name) : '');
  if (text) d.textContent = text;
  d.title = name + ' (' + itype + ')' + (arrayCount > 1 ? ' [' + index + '/' + arrayCount + ']' : '') +
    (l.PrettyName ? ' (' + l.PrettyName + ')' : '');
  return d;
}
