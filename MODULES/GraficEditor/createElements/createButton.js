// createButton.js – control layout style "Button"
function renderButton(l, name, index, arrayCount) {
  const d = elDiv('el-ctrl el-btn pv-item', 'ctrl', 'ctrl:' + name, index);
  applyElementStyle(d, l, { defaultBg: '#ffffff', autoTextColor: true, darkenBg: 0.5 });
  const ctrl = ctrlOf(name);
  // Q-SYS icon settings: Icon/IconType on the control, IconColor in the layout
  if (ctrl && ctrl.Icon) {
    const ic = document.createElement('span');
    if (ctrl.IconType === 'Image' || ctrl.IconType === 'SVG') {
      ic.className = 'el-icon-img';
      ic.style.backgroundImage = 'url("data:image/' + (ctrl.IconType === 'SVG' ? 'svg+xml' : 'png') + ';base64,' + ctrl.Icon + '")';
    } else {
      ic.className = 'el-icon-name';
      ic.textContent = ctrl.Icon;
    }
    if (l.IconColor) ic.style.color = l.IconColor;
    d.appendChild(ic);
  }
  const legend = legendText(l, index);
  const label = legend ? legend : (ctrl && ctrl.Icon ? '' : (arrayCount > 1 ? name + ' ' + index : name));
  if (label) {
    const t = document.createElement('span');
    t.textContent = label;
    d.appendChild(t);
  }
  if (l.UnlinkOffColor && l.OffColor) d.style.borderColor = l.OffColor;
  d.title = name + (arrayCount > 1 ? ' [' + index + '/' + arrayCount + ']' : '') +
    (l.PrettyName ? ' (' + l.PrettyName + ')' : '');
  return d;
}
