// createGroupBox.js – graphic type "GroupBox" (frame with a small label)
function renderGroupBox(g, index) {
  const d = elDiv('el-gfx el-groupbox pv-item', 'gfx', 'gfx:' + index, null);
  // Q-SYS: Color = text colour for a GroupBox (Fill = background)
  applyElementStyle(d, g, { colorIsText: true });
  if (g.Text) {
    const lbl = document.createElement('span');
    lbl.className = 'gb-label';
    lbl.textContent = g.Text;
    if (g.Color) lbl.style.color = g.Color;
    if (g.FontSize) lbl.style.fontSize = g.FontSize + 'px';
    if (g.Font) lbl.style.fontFamily = gfxFontStack(g.Font);
    if (g.IsBold) lbl.style.fontWeight = '600';
    d.appendChild(lbl);
  }
  d.title = 'GroupBox' + (g.Text ? ': ' + g.Text : '');
  return d;
}
