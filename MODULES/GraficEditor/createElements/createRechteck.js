// createRechteck.js – graphic type "Rectangle" (exported as Q-SYS "FramedRectangle")
function renderRechteck(g, index) {
  const d = elDiv('el-gfx el-rechteck pv-item', 'gfx', 'gfx:' + index, null);
  applyElementStyle(d, g, { defaultBg: '#b4b4b4' });
  d.title = 'Rectangle';
  return d;
}
