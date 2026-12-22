// createSelectBox.js – rubber-band selection, ported from the reference app.
// Drag a box on empty viewer space; every intersecting element gets "selected01".
// Ctrl keeps the current selection and adds to it (clearSelectedClass respects ctrl).
var isSelecting = false;
var isReadyToDrag = false;
var startX = 0, startY = 0;
var selectBox = null;
var keepSelection = false;

var viewerContainer = document.querySelector('.viewer');

viewerContainer.addEventListener('mousedown', onMouseDown);

function onMouseDown(e) {
  if (e.button !== 0) return; // left button only
  if (shift) return;          // shift is reserved for additive click-select

  isReadyToDrag = true;
  isSelecting = false;
  keepSelection = e.ctrlKey || e.metaKey;

  const rect = viewerContainer.getBoundingClientRect();
  startX = e.clientX - rect.left;
  startY = e.clientY - rect.top;

  document.addEventListener('mousemove', onMouseMoveHandler);
  document.addEventListener('mouseup', onMouseUp);
}

function onMouseMoveHandler(e) {
  onMouseMove(e, viewerContainer);
}

function onMouseMove(e, container) {
  if (!isReadyToDrag) return;

  const rect = container.getBoundingClientRect();
  const currentX = e.clientX - rect.left;
  const currentY = e.clientY - rect.top;

  // the box is only created once the mouse really moves
  if (!isSelecting) {
    removeSelectBox();
    isSelecting = true;
    selectBox = document.createElement('div');
    selectBox.className = 'select-box';
    selectBox.style.pointerEvents = 'none';
    selectBox.style.position = 'absolute';
    selectBox.style.left = startX + 'px';
    selectBox.style.top = startY + 'px';
    viewerContainer.appendChild(selectBox);
  }

  if (selectBox) {
    selectBox.style.width = Math.abs(currentX - startX) + 'px';
    selectBox.style.height = Math.abs(currentY - startY) + 'px';
    selectBox.style.left = Math.min(currentX, startX) + 'px';
    selectBox.style.top = Math.min(currentY, startY) + 'px';
  }
}

function onMouseUp() {
  document.removeEventListener('mousemove', onMouseMoveHandler);
  document.removeEventListener('mouseup', onMouseUp);
  isReadyToDrag = false;

  if (!isSelecting || !selectBox) return;
  isSelecting = false;

  const selectRect = selectBox.getBoundingClientRect();
  const items = document.querySelectorAll('.pv-item');
  if (items.length > 0) removeHandler(); // clears (unless ctrl) + destroys moveable

  items.forEach(item => {
    const r = item.getBoundingClientRect();
    const overlap = !(
      selectRect.right < r.left ||
      selectRect.left > r.right ||
      selectRect.bottom < r.top ||
      selectRect.top > r.bottom
    );
    if (overlap) {
      item.classList.add('selected01');
      objectSelection(item);
    }
  });
  syncSelectionToStore();
  removeSelectBox();
}

function removeSelectBox() {
  if (selectBox) { selectBox.remove(); selectBox = null; }
  document.querySelectorAll('.select-box').forEach(box => box.remove());
}
