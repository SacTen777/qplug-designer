// createLayer.js – Layers window: one merged list of graphics and controls
// drag = z-order, double-click = rename (control) / edit text (graphic),
// per control: type dropdown + element count, delete button per item.
var layerSortable = null;
var layerFilter = '';   // search text (Layers search bar)

var EYE_ON = '<svg class="eye-on" viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M12 5C6.5 5 2.7 9.1 1.5 12 2.7 14.9 6.5 19 12 19s9.3-4.1 10.5-7C21.3 9.1 17.5 5 12 5zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/></svg>';
var EYE_OFF = '<svg class="eye-off" viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M2.8 3.2 20.8 21l-1.4 1.4-3.2-3.2A11 11 0 0 1 12 20c-5.5 0-9.3-4.1-10.5-7a13.4 13.4 0 0 1 3.9-4.9L1.4 4.6l1.4-1.4zM12 7.5c-.5 0-1 .1-1.4.2l6.7 6.7c.1-.4.2-.9.2-1.4A5.5 5.5 0 0 0 12 7.5zM12 5c5.5 0 9.3 4.1 10.5 7a13.6 13.6 0 0 1-2.6 3.7l-2.7-2.7A4.5 4.5 0 0 0 12 7.5c-.3 0-.6 0-.9.1L9.2 5.7C10.1 5.2 11 5 12 5z"/></svg>';

function P() { return TOP.Project; }

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>').replace(/"/g, '"');
}

function projectChanged() { renderLayerList(); }
function selectionChanged() { highlightSelection(); }

function highlightSelection() {
  const keys = TOP.selectedKeys;
  document.querySelectorAll('.layer-item').forEach(el => {
    el.classList.toggle('selected', keys.includes(el.dataset.key));
  });
}

// is the element (by layer key) on the given page? Controls and graphics both carry
// their page in the layout entry / graphic object (Page, ExtraPages, PageLayouts …).
function layerOnPage(key, page) {
  if (key.startsWith('gfx:')) {
    const g = P().graphics[parseInt(key.slice(4))];
    return !!(g && TOP.layoutOnPage(g, page));
  }
  const l = P().layout[key.slice(5)];
  return !!(l && TOP.layoutOnPage(l, page));
}

function renderLayerList() {
  const list = document.getElementById('layerList');
  // layerOrder: index 0 = back, last = front. The list shows the FRONT element at the
  // top (like a layer stack in an image editor) -> display the order reversed.
  const order = Array.isArray(P().layerOrder) ? P().layerOrder.slice().reverse() : [];
  list.innerHTML = '';
  if (!order.length) {
    const hint = document.createElement('div');
    hint.className = 'empty-hint';
    hint.textContent = 'No elements yet — add them in the Add menu.';
    list.appendChild(hint);
    return;
  }

  const q = layerFilter.trim().toLowerCase();
  const page = P().activePage;
  let shown = 0;
  let otherPages = 0;   // elements that live on another page (not listed here)

  order.forEach(key => {
    const kind = key.startsWith('gfx:') ? 'gfx' : 'ctrl';
    const idx = kind === 'gfx' ? parseInt(key.slice(4)) : null;
    const name = kind === 'gfx' ? null : key.slice(5);

    const d = document.createElement('div');
    d.className = 'layer-item';
    d.dataset.key = key;
    d.title = 'Click: select · Double-click: rename · Drag: z-order (top = front)';

    if (kind === 'gfx') {
      const g = P().graphics[idx];
      if (!g) return;
      if (!TOP.layoutOnPage(g, page)) { otherPages++; return; }
      if (q && String((g.Text || '') + ' ' + g.Type).toLowerCase().indexOf(q) < 0) return;
      shown++;
      if (g.Invisible) d.classList.add('is-hidden');
      const badges = { GroupBox: '[G]', Label: '[L]', Text: '[T]', Rectangle: '[R]', Image: '[I]', Svg: '[S]' };
      d.innerHTML =
        '<button class="l-eye" title="Hide / show in the UI Editor and in the plugin">' + EYE_ON + EYE_OFF + '</button>' +
        '<span class="l-badge">' + (badges[g.Type] || '[G]') + '</span>' +
        '<span class="l-name">' + esc(g.Text || g.Type) + '</span>' +
        '<span class="l-meta">' + esc(g.Type) + ' · ' + g.Position[0] + ',' + g.Position[1] + ' · ' + g.Size[0] + '×' + g.Size[1] + '</span>' +
        '<button class="danger" title="Delete">&#x2715;</button>';
    } else {
      const c = P().controls.find(x => x.Name === name);
      const l = P().layout[name];
      if (!c || !l) return;
      if (!TOP.layoutOnPage(l, page)) { otherPages++; return; }
      if (q && String(name).toLowerCase().indexOf(q) < 0) return;
      shown++;
      if (l.Invisible) d.classList.add('is-hidden');
      const n = TOP.controlCount(name);
      const isProp = c.CountSource === 'property';
      d.innerHTML =
        '<button class="l-eye" title="Hide / show in the UI Editor and in the plugin">' + EYE_ON + EYE_OFF + '</button>' +
        '<span class="l-badge">[C]</span>' +
        '<span class="l-name">' + esc(name) + '</span>' +
        '<select class="l-type" title="Control type">' +
        ['Text', 'Button', 'Knob', 'Indicator', 'Fader', 'Label'].map(t =>
          '<option' + (t === c.ControlType ? ' selected' : '') + '>' + t + '</option>').join('') +
        '</select>' +
        (isProp
          ? '<span class="l-meta" title="Element count from property ' + esc(c.CountProperty || '') + '">×' + n + ' (prop)</span>'
          : '<input type="number" class="l-count" min="1" max="999" value="' + n + '" title="Element count">') +
        '<button class="danger" title="Delete">&#x2715;</button>';
    }

    d.querySelector('.l-eye').addEventListener('click', ev => {
      ev.stopPropagation();
      const cur = kind === 'gfx' ? !!P().graphics[idx].Invisible : !!P().layout[name].Invisible;
      TOP.setElementInvisible(key, !cur);
    });

    d.querySelector('.danger').addEventListener('click', ev => {
      ev.stopPropagation();
      if (kind === 'gfx') TOP.removeGraphic(idx);
      else TOP.removeControl(name);
    });

    if (kind === 'ctrl') {
      d.querySelector('.l-type').addEventListener('change', ev => {
        ev.stopPropagation();
        TOP.setControlField(name, 'ControlType', ev.target.value);
      });
      const cnt = d.querySelector('.l-count');
      if (cnt) cnt.addEventListener('change', ev => {
        ev.stopPropagation();
        TOP.setControlField(name, 'Count', Math.max(1, Math.min(999, parseInt(ev.target.value) || 1)));
      });
      d.querySelectorAll('select, input').forEach(el => el.addEventListener('mousedown', ev => ev.stopPropagation()));
    }

    list.appendChild(d);
  });

  if (!shown) {
    const hint = document.createElement('div');
    hint.className = 'empty-hint';
    if (layerFilter.trim()) hint.textContent = 'No elements match "' + layerFilter.trim() + '".';
    else if (otherPages) hint.textContent = 'No elements on this page.';
    else hint.textContent = 'No elements yet — add them in the Add menu.';
    list.appendChild(hint);
  }

  // the list only shows the active page – tell the user that other pages have elements too
  if (otherPages) {
    const info = document.createElement('div');
    info.className = 'layer-other-pages';
    info.title = 'The Layers list shows the active page (' + page + '). Switch the page in the Pages pane to see these elements.';
    info.textContent = otherPages + (otherPages === 1 ? ' element on other pages' : ' elements on other pages');
    list.appendChild(info);
  }

  highlightSelection();
  bindSortable(list);
}

// drag = z-order (top of the list = front -> reverse back into layerOrder)
function bindSortable(list) {
  if (layerSortable) layerSortable.destroy();
  layerSortable = Sortable.create(list, {
    animation: 120,
    handle: '.layer-item',
    draggable: '.layer-item',
    onEnd: () => {
      const visible = Array.from(list.querySelectorAll('.layer-item')).map(el => el.dataset.key).reverse();
      // the list can be filtered (search text / only the active page is shown):
      // replace only the shown slots in the full z-order, the hidden keys keep their place
      const cur = (P().layerOrder || []).slice();
      let vi = 0;
      TOP.setLayerOrder(cur.map(k => visible.indexOf(k) >= 0 ? visible[vi++] : k));
    }
  });
}

// interactions
document.addEventListener('click', ev => {
  const item = ev.target.closest('.layer-item');
  if (!item) return;
  const additive = ev.ctrlKey || ev.metaKey;
  const keys = TOP.selectedKeys.slice();
  const key = item.dataset.key;
  if (additive) {
    const i = keys.indexOf(key);
    if (i >= 0) keys.splice(i, 1);
    else keys.push(key);
    TOP.setSelected(keys);
  } else {
    TOP.setSelected([key]);
  }
});

document.addEventListener('dblclick', ev => {
  const item = ev.target.closest('.layer-item');
  if (!item || ev.target.closest('select, input, button')) return;
  const key = item.dataset.key;
  if (key.startsWith('ctrl:')) {
    const name = key.slice(5);
    TOP.promptDialog('Rename control "' + name + '"', name).then(v => {
      if (v && v.trim() && v.trim() !== name) TOP.renameControl(name, v.trim());
    });
  } else {
    const idx = parseInt(key.slice(4));
    const g = P().graphics[idx];
    if (!g) return;
    TOP.promptDialog('Text for ' + g.Type + ':', g.Text || '').then(v => {
      if (v != null) TOP.updateGraphicText(idx, v);
    });
  }
});

// Delete / Backspace removes the selected element(s) (same as the ✕ buttons)
document.addEventListener('keydown', function (ev) {
  if (ev.key !== 'Delete' && ev.key !== 'Backspace') return;
  const t = ev.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  const keys = (TOP.selectedKeys || []).slice();
  if (!keys.length) return;
  const gfxIdx = keys.filter(k => k.startsWith('gfx:')).map(k => parseInt(k.slice(4))).sort((a, b) => b - a);
  gfxIdx.forEach(i => TOP.removeGraphic(i));
  keys.filter(k => k.startsWith('ctrl:')).forEach(k => TOP.removeControl(k.slice(5)));
  ev.preventDefault();
});

window.addEventListener('DOMContentLoaded', () => {
  const inp = document.getElementById('layerSearchInput');
  const box = document.getElementById('layerSearch');
  const clr = document.getElementById('layerSearchClear');
  inp.addEventListener('input', () => {
    layerFilter = inp.value || '';
    box.classList.toggle('has-text', !!layerFilter);
    renderLayerList();
  });
  inp.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') { inp.value = ''; layerFilter = ''; box.classList.remove('has-text'); renderLayerList(); }
    ev.stopPropagation();
  });
  clr.addEventListener('click', () => {
    inp.value = ''; layerFilter = ''; box.classList.remove('has-text'); renderLayerList(); inp.focus();
  });
  renderLayerList();
});
