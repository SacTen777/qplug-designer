// createAlignment.js – align / distribute / match / center (ported from the reference)
// Operates on all selected elements (Ctrl+Click multi-select). <2 selected = no-op.
function selectedItems() {
  const items = [];
  TOP.selectedKeys.forEach(k => {
    const it = TOP.elementByKey(k);
    if (it) items.push(it.item);
  });
  return items;
}

function alignLeft() {
  const items = selectedItems();
  if (items.length < 2) return needMore();
  const minX = Math.min(...items.map(it => it.Position[0]));
  items.forEach(it => { it.Position[0] = minX; });
  finishAlign();
}
function alignRight() {
  const items = selectedItems();
  if (items.length < 2) return needMore();
  const maxX = Math.max(...items.map(it => it.Position[0] + it.Size[0]));
  items.forEach(it => { it.Position[0] = maxX - it.Size[0]; });
  finishAlign();
}
function alignTop() {
  const items = selectedItems();
  if (items.length < 2) return needMore();
  const minY = Math.min(...items.map(it => it.Position[1]));
  items.forEach(it => { it.Position[1] = minY; });
  finishAlign();
}
function alignBottom() {
  const items = selectedItems();
  if (items.length < 2) return needMore();
  const maxY = Math.max(...items.map(it => it.Position[1] + it.Size[1]));
  items.forEach(it => { it.Position[1] = maxY - it.Size[1]; });
  finishAlign();
}
function centerHorizontal() { // align vertical centers to their common average
  const items = selectedItems();
  if (items.length < 2) return needMore();
  const centers = items.map(it => it.Position[0] + it.Size[0] / 2);
  const avg = centers.reduce((a, b) => a + b, 0) / items.length;
  items.forEach(it => { it.Position[0] = Math.round(avg - it.Size[0] / 2); });
  finishAlign();
}
function centerVertical() { // align horizontal centers to their common average
  const items = selectedItems();
  if (items.length < 2) return needMore();
  const centers = items.map(it => it.Position[1] + it.Size[1] / 2);
  const avg = centers.reduce((a, b) => a + b, 0) / items.length;
  items.forEach(it => { it.Position[1] = Math.round(avg - it.Size[1] / 2); });
  finishAlign();
}
function distributeHorizontal() {
  const items = selectedItems();
  if (items.length < 3) { TOP.showAlert('info', 'Select at least 3 elements to distribute.'); return; }
  items.sort((a, b) => a.Position[0] - b.Position[0]);
  let totalGap = 0;
  for (let i = 0; i < items.length - 1; i++)
    totalGap += items[i + 1].Position[0] - (items[i].Position[0] + items[i].Size[0]);
  const avgGap = totalGap / (items.length - 1);
  for (let i = 1; i < items.length; i++)
    items[i].Position[0] = items[i - 1].Position[0] + items[i - 1].Size[0] + avgGap;
  finishAlign();
}
function distributeVertical() {
  const items = selectedItems();
  if (items.length < 3) { TOP.showAlert('info', 'Select at least 3 elements to distribute.'); return; }
  items.sort((a, b) => a.Position[1] - b.Position[1]);
  let totalGap = 0;
  for (let i = 0; i < items.length - 1; i++)
    totalGap += items[i + 1].Position[1] - (items[i].Position[1] + items[i].Size[1]);
  const avgGap = totalGap / (items.length - 1);
  for (let i = 1; i < items.length; i++)
    items[i].Position[1] = items[i - 1].Position[1] + items[i - 1].Size[1] + avgGap;
  finishAlign();
}
function matchWidth() {
  const items = selectedItems();
  if (items.length < 2) return needMore();
  const w = Math.max(...items.map(it => it.Size[0]));
  items.forEach(it => { it.Size[0] = w; });
  finishAlign();
}
function matchHeight() {
  const items = selectedItems();
  if (items.length < 2) return needMore();
  const h = Math.max(...items.map(it => it.Size[1]));
  items.forEach(it => { it.Size[1] = h; });
  finishAlign();
}

function needMore() {
  TOP.showAlert('info', 'Select at least 2 elements first (Ctrl+Click for multi-select).');
}

function finishAlign() {
  const items = selectedItems();
  items.forEach(it => {
    it.Position = [Math.round(it.Position[0]), Math.round(it.Position[1])];
    it.Size = [Math.max(5, Math.round(it.Size[0])), Math.max(5, Math.round(it.Size[1]))];
  });
  TOP.saveWorkSteps();
  TOP.broadcast('projectChanged');
}
