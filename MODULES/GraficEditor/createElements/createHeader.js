// createHeader.js – graphic type "Header" (single line with header text)
function renderHeader(g, index) {
  const d = elDiv('el-gfx el-header pv-item', 'gfx', 'gfx:' + index, null);
  applyElementStyle(d, g, { colorIsText: true });
  d.textContent = g.Text || '';
  d.title = 'Header' + (g.Text ? ': ' + g.Text : '');
  return d;
}
