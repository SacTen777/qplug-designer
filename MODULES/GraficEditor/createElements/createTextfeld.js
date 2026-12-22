// createTextfeld.js – graphic type "Text" (free text, Color = text color)
function renderTextfeld(g, index) {
  const d = elDiv('el-gfx el-text pv-item', 'gfx', 'gfx:' + index, null);
  applyElementStyle(d, g, { colorIsText: true, sizeKey: 'TextSize', fontKey: 'TextFontStyle' });
  d.textContent = g.Text || '';
  d.title = 'Text' + (g.Text ? ': ' + g.Text : '');
  return d;
}
