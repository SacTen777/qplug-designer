// createLabel.js – graphic type "Label" (static text)
function renderLabel(g, index) {
  const d = elDiv('el-gfx el-label pv-item', 'gfx', 'gfx:' + index, null);
  applyElementStyle(d, g, { colorIsText: true });
  d.textContent = g.Text || '';
  d.title = 'Label' + (g.Text ? ': ' + g.Text : '');
  return d;
}
