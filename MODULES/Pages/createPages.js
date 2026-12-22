// createPages.js – Pages window: vertical list of the plugin's pages.
// click = switch page, double-click = rename, ✕ = remove, drag = order,
// "+ New Page" button adds a page directly here.
var pagesSortable = null;

function P() { return TOP.Project; }

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>').replace(/"/g, '"');
}

function projectChanged() { renderPages(); }
function selectionChanged() { /* pages ignore the element selection */ }

function renderPages() {
  const list = document.getElementById('pagesList');
  list.innerHTML = '';
  const pages = P().pages || [];
  if (!pages.length) return;

  pages.forEach((p, i) => {
    const t = document.createElement('div');
    t.className = 'page-item' + (p.Name === P().activePage ? ' active' : '');
    t.dataset.page = p.Name;
    t.title = 'Click: switch page · Double-click: rename · Drag: order';

    const num = document.createElement('span');
    num.className = 'p-num';
    num.textContent = (i + 1);
    t.appendChild(num);

    const name = document.createElement('span');
    name.className = 'p-name';
    name.textContent = p.Name;
    t.appendChild(name);

    if (pages.length > 1) {
      const x = document.createElement('button');
      x.className = 'danger';
      x.textContent = '\u2715';
      x.title = 'Remove page';
      x.addEventListener('click', ev => {
        ev.stopPropagation();
        TOP.removePage(p.Name);
      });
      t.appendChild(x);
    }

    list.appendChild(t);
  });

  bindSortable(list);
}

function bindSortable(list) {
  if (pagesSortable) pagesSortable.destroy();
  pagesSortable = Sortable.create(list, {
    animation: 120,
    handle: '.page-item',
    draggable: '.page-item',
    ghostClass: 'ghost-class',
    dragClass: 'dragging',
    onEnd: () => {
      const names = Array.from(list.querySelectorAll('.page-item')).map(t => t.dataset.page);
      const ordered = names.map(n => P().pages.find(p => p.Name === n)).filter(Boolean);
      TOP.setPageOrder(ordered);
    }
  });
}

document.addEventListener('click', ev => {
  const tile = ev.target.closest('.page-item');
  if (!tile || ev.target.closest('button')) return;
  TOP.setActivePage(tile.dataset.page);
});

document.addEventListener('dblclick', ev => {
  const tile = ev.target.closest('.page-item');
  if (!tile || ev.target.closest('button')) return;
  const name = tile.dataset.page;
  TOP.promptDialog('Rename page "' + name + '"', name).then(v => {
    if (v && v.trim() && v.trim() !== name) TOP.renamePage(name, v.trim());
  });
});

document.getElementById('btnAddPage').addEventListener('click', () => {
  TOP.addPage();
});

// Delete / Backspace removes the active page (when more than one page exists)
document.addEventListener('keydown', function (ev) {
  if (ev.key !== 'Delete' && ev.key !== 'Backspace') return;
  const t = ev.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  const pages = P().pages || [];
  if (pages.length <= 1) return;
  TOP.removePage(P().activePage);
  ev.preventDefault();
});

window.addEventListener('DOMContentLoaded', renderPages);

// ribbon: switch to this pane's tab while working here
document.addEventListener('mousedown', function () {
  if (TOP && TOP.menuPaneFocus) TOP.menuPaneFocus('pages');
}, true);
