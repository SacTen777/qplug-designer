// createBild.js – graphic types "Image" and "Svg" (base64 embedded)
function renderBild(g, index) {
  const d = elDiv('el-gfx el-bild pv-item', 'gfx', 'gfx:' + index, null);
  if (g.Base64) {
    d.style.backgroundImage = 'url("data:image/' + imageMime(g.ImageType) + ';base64,' + g.Base64 + '")';
  }
  d.title = g.Type + ' (' + (g.Size ? g.Size[0] + '×' + g.Size[1] : '?') + ')';
  return d;
}
