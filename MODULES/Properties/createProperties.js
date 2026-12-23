// createProperties.js – Plugin Info + Plugin Properties + Pins/Components/Wiring/Rectify + Export
function P() { return TOP.Project; }
let selfEditUntil = 0;
let selectedProp = -1;

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function newGuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function selfEdit() {
  selfEditUntil = Date.now() + 300;
  TOP.markDirty();
  TOP.saveWorkSteps();
}

// ---------- Plugin Info ----------
function readInfo() {
  const info = P().info;
  info.Name = document.getElementById('i-Name').value;
  info.Version = document.getElementById('i-Version').value;
  info.BuildVersion = document.getElementById('i-BuildVersion').value;
  info.Id = document.getElementById('i-Id').value;
  info.Author = document.getElementById('i-Author').value;
  info.Manufacturer = document.getElementById('i-Manufacturer').value;
  info.Model = document.getElementById('i-Model').value;
  info.Type = document.getElementById('i-Type').value;
  info.Description = document.getElementById('i-Description').value;
  info.ShowDebug = document.getElementById('i-ShowDebug').checked;
  info.IsManaged = document.getElementById('i-IsManaged').checked;
  info.ExcludeLicense = document.getElementById('i-ExcludeLicense').checked;
  info.Width = Math.max(50, parseInt(document.getElementById('i-PanelWidth').value) || 400);
  info.Height = Math.max(50, parseInt(document.getElementById('i-PanelHeight').value) || 300);
}

function bindInfo() {
  ['Name', 'Version', 'BuildVersion', 'Id', 'Author', 'Manufacturer', 'Model', 'Type',
    'Description', 'PanelWidth', 'PanelHeight'].forEach(k => {
    document.getElementById('i-' + k).addEventListener('input', () => {
      readInfo();
      selfEdit();
      if (k === 'PanelWidth' || k === 'PanelHeight' || k === 'Name' || k === 'Version') {
        // canvas size / plugin label (UI Editor title bar) changed -> repaint the editor
        TOP.broadcast('projectChanged');
      }
    });
  });
  ['ShowDebug', 'IsManaged', 'ExcludeLicense'].forEach(k => {
    document.getElementById('i-' + k).addEventListener('change', () => {
      readInfo();
      selfEdit();
    });
  });
  document.getElementById('btnNewGuid').addEventListener('click', () => {
    readInfo();
    P().info.Id = newGuid();
    document.getElementById('i-Id').value = P().info.Id;
    selfEdit();
  });
  // plugin-level fields (GetPrettyName / GetColor)
  document.getElementById('i-PrettyName').addEventListener('input', () => {
    selfEdit();
    TOP.setPluginField('prettyName', document.getElementById('i-PrettyName').value);
  });
  document.getElementById('i-Color').addEventListener('click', async () => {
    const res = await TOP.ipcRenderer.invoke('showColorpicker', P().color || '#666666ff');
    if (!res) return;
    let hex = String(res);
    if (/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(hex)) hex = hex.slice(0, 7);
    selfEdit();
    TOP.setPluginField('color', hex);
    renderInfo();
  });
  document.getElementById('i-ColorClear').addEventListener('click', () => {
    selfEdit();
    TOP.setPluginField('color', '#666666');
    renderInfo();
  });
}

function renderInfo() {
  const info = P().info || {};
  const set = (id, v) => {
    const el = document.getElementById(id);
    if (el !== document.activeElement) el.value = v;
  };
  set('i-Name', info.Name || '');
  set('i-Version', info.Version || '');
  set('i-BuildVersion', info.BuildVersion || '');
  set('i-Id', info.Id || '');
  set('i-Author', info.Author || '');
  set('i-Manufacturer', info.Manufacturer || '');
  set('i-Model', info.Model || '');
  set('i-Type', info.Type || '');
  set('i-Description', info.Description || '');
  set('i-PrettyName', P().prettyName || '');
  document.getElementById('i-ShowDebug').checked = !!info.ShowDebug;
  document.getElementById('i-IsManaged').checked = !!info.IsManaged;
  document.getElementById('i-ExcludeLicense').checked = !!info.ExcludeLicense;
  set('i-PanelWidth', info.Width || 400);
  set('i-PanelHeight', info.Height || 300);
  const sw = document.getElementById('i-Color');
  sw.style.background = (typeof P().color === 'string' && /^#[0-9a-fA-F]{6}/.test(P().color)) ? P().color : '#666666';
  renderPluginTexts();
}

function renderPluginTexts() { /* RectifyProperties now lives in the Script Editor */ }

// Q-SYS GetProperties types (help.qsys.com → Reserved Functions → GetProperties)
const PROP_TYPES = [
  ['string', 'String', 'Text value — default optional'],
  ['integer', 'Integer', 'Whole number (signed long) — Min/Max apply, default required'],
  ['double', 'Double', 'Floating point number — Min/Max apply, default required'],
  ['boolean', 'Boolean', 'Yes/No combo box — runtime value true/false'],
  ['enum', 'Enum', 'Combo box of the Choices strings — default optional']
];

// ---------- Plugin Properties ----------
function renderPropTable() {
  const tb = document.querySelector('#propTable tbody');
  tb.innerHTML = '';
  const props = P().properties || [];
  document.getElementById('propEmpty').style.display = props.length ? 'none' : '';
  props.forEach((p, i) => {
    const isNum = p.Type === 'integer' || p.Type === 'double';
    const tr = document.createElement('tr');
    tr.dataset.i = i;
    if (i === selectedProp) tr.classList.add('sel');
    tr.innerHTML =
      '<td><input type="text" data-i="' + i + '" class="p-name" value="' + esc(p.Name) + '"></td>' +
      '<td><select data-i="' + i + '" class="p-type">' +
      PROP_TYPES.map(t => '<option value="' + t[0] + '" title="' + t[2] + '"' + (t[0] === p.Type ? ' selected' : '') + '>' + t[1] + '</option>').join('') +
      '</select></td>' +
      '<td class="p-value-cell"></td>' +
      '<td class="p-minmax-cell" style="width:110px"></td>' +
      '<td style="width:24px"><button class="danger" data-i="' + i + '" title="Delete">&#x2715;</button></td>';

    const vc = tr.querySelector('.p-value-cell');
    if (p.Type === 'boolean') {
      vc.innerHTML = '<input type="checkbox" data-i="' + i + '" class="p-value"' + (p.Value ? ' checked' : '') + '>';
    } else if (p.Type === 'enum') {
      const choices = Array.isArray(p.Choices) && p.Choices.length ? p.Choices : ['Choice 1'];
      vc.innerHTML = '<select data-i="' + i + '" class="p-value">' +
        choices.map(c => '<option' + (c === p.Value ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>';
    } else {
      vc.innerHTML = '<input type="text" data-i="' + i + '" class="p-value" value="' + esc(p.Value) + '">';
    }
    const mc = tr.querySelector('.p-minmax-cell');
    if (isNum) {
      mc.innerHTML = '<div style="display:flex;gap:4px">' +
        '<input type="number" step="any" data-i="' + i + '" class="p-min" value="' + (p.Min != null ? p.Min : 0) + '" title="Min">' +
        '<input type="number" step="any" data-i="' + i + '" class="p-max" value="' + (p.Max != null ? p.Max : 100) + '" title="Max"></div>';
    }
    tb.appendChild(tr);

    tr.addEventListener('click', ev => {
      if (ev.target.closest('button, select, input')) return;
      selectedProp = i;
      renderPropTable();
      renderPropDetail();
    });
  });

  tb.querySelectorAll('.p-name').forEach(el => el.addEventListener('input', () => {
    selfEdit();
    P().properties[+el.dataset.i].Name = el.value || 'Property';
  }));
  tb.querySelectorAll('.p-type').forEach(el => el.addEventListener('change', () => {
    selfEdit();
    TOP.setPropertyField(+el.dataset.i, 'Type', el.value);
    renderPropTable();
    renderPropDetail();
  }));
  tb.querySelectorAll('.p-value').forEach(el => el.addEventListener('change', () => {
    selfEdit();
    const p = P().properties[+el.dataset.i];
    if (p.Type === 'boolean') p.Value = el.checked;
    else if (p.Type === 'integer') p.Value = parseInt(el.value) || 0;
    else if (p.Type === 'double') p.Value = parseFloat(el.value) || 0;
    else p.Value = el.value;
  }));
  tb.querySelectorAll('.p-min').forEach(el => el.addEventListener('change', () => {
    selfEdit();
    P().properties[+el.dataset.i].Min = (P().properties[+el.dataset.i].Type === 'double') ? (parseFloat(el.value) || 0) : (parseInt(el.value) || 0);
  }));
  tb.querySelectorAll('.p-max').forEach(el => el.addEventListener('change', () => {
    selfEdit();
    P().properties[+el.dataset.i].Max = (P().properties[+el.dataset.i].Type === 'double') ? (parseFloat(el.value) || 0) : (parseInt(el.value) || 0);
  }));
  tb.querySelectorAll('.danger').forEach(el => el.addEventListener('click', ev => {
    ev.stopPropagation();
    selfEdit();
    TOP.removeProperty(+el.dataset.i);
    selectedProp = -1;
    renderPropDetail();
  }));
  renderPropDetail();
}

function renderPropDetail() {
  const box = document.getElementById('propDetail');
  const p = (P().properties || [])[selectedProp];
  if (!p) { box.style.display = 'none'; return; }
  box.style.display = '';
  document.getElementById('propDetailTitle').textContent = 'Property details — ' + (p.Name || '');
  const isEnum = p.Type === 'enum';
  document.getElementById('pd-ChoicesLabel').style.display = isEnum ? '' : 'none';
  const set = (id, v) => { const el = document.getElementById(id); if (el !== document.activeElement) el.value = v; };
  set('pd-Choices', Array.isArray(p.Choices) ? p.Choices.join(', ') : '');
  set('pd-Header', p.Header || '');
  set('pd-Comment', p.Comment || '');
  set('pd-Description', p.Description || '');
}

function bindPropDetail() {
  document.getElementById('pd-Choices').addEventListener('change', () => {
    selfEdit();
    TOP.setPropertyField(selectedProp, 'Choices', document.getElementById('pd-Choices').value);
    renderPropTable();
  });
  ['Header', 'Comment', 'Description'].forEach(k => {
    document.getElementById('pd-' + k).addEventListener('input', () => {
      selfEdit();
      const p = P().properties[selectedProp];
      if (!p) return;
      const v = document.getElementById('pd-' + k).value;
      if (v) p[k] = v; else delete p[k];
    });
  });
}

// ---------- Snapshots ----------
function snapSummaryText(st) {
  const ctrls = Array.isArray(st.controls) ? st.controls.length : 0;
  const pages = Array.isArray(st.pages) ? st.pages.length : 0;
  const gfx = Array.isArray(st.graphics) ? st.graphics.length : 0;
  return ctrls + ' ctrl \u00b7 ' + pages + (pages === 1 ? ' page' : ' pages') + ' \u00b7 ' + gfx + ' gfx';
}

function renderSnapshots() {
  const tb = document.querySelector('#snapTable tbody');
  if (!tb) return;
  tb.innerHTML = '';
  const p = P();
  const active = p.activeSnapshot || '';
  const rows = [{ id: '', name: 'Default', fixed: true }]
    .concat((p.snapshots || []).map(s => ({ id: s.id, name: s.name, fixed: false })));
  rows.forEach(row => {
    const entry = row.fixed ? null : (p.snapshots || []).find(s => s.id === row.id);
    const st = row.fixed ? (active ? p.defaultState : p) : (entry ? entry.state : null);
    const on = (active || '') === (row.id || '');
    const tr = document.createElement('tr');
    if (on) tr.className = 'snap-active';
    tr.innerHTML =
      '<td><input type="radio" class="snap-use" name="snapActive"' + (on ? ' checked' : '') +
        ' title="Edit this state in the workspace"></td>' +
      '<td><input type="text" class="snap-name" value="' + esc(row.name) + '"' + (row.fixed ? ' disabled' : '') + '></td>' +
      '<td class="snap-status">' + (st
        ? '<span class="snap-dot on"></span>Saved <span class="snap-sum">' + esc(snapSummaryText(st)) + '</span>'
        : '<span class="snap-dot"></span>Empty') + '</td>' +
      (row.fixed ? '<td></td><td></td>' :
        '<td><button class="mini-btn snap-save" title="Store the current editor state in this snapshot">Save</button></td>' +
        '<td><button class="mini-btn snap-clear" title="Empty this snapshot"' + (st ? '' : ' disabled') + '>Clear</button></td>') +
      '<td>' + (row.fixed ? '' : '<button class="danger snap-del" title="Delete snapshot">&#x2715;</button>') + '</td>';
    tb.appendChild(tr);

    tr.querySelector('.snap-use').addEventListener('change', () => {
      if ((P().activeSnapshot || '') === (row.id || '')) return;
      selfEdit();
      TOP.activateSnapshot(row.id || null);
      renderSnapshots();
    });
    if (row.fixed) return;
    tr.querySelector('.snap-name').addEventListener('change', ev => {
      selfEdit();
      TOP.renameSnapshot(row.id, ev.target.value);
      renderSnapshots();
    });
    tr.querySelector('.snap-save').addEventListener('click', () => {
      selfEdit();
      TOP.saveSnapshot(row.id);
      renderSnapshots();
    });
    tr.querySelector('.snap-clear').addEventListener('click', () => {
      selfEdit();
      TOP.clearSnapshot(row.id);
      renderSnapshots();
    });
    tr.querySelector('.snap-del').addEventListener('click', () => {
      selfEdit();
      TOP.removeSnapshot(row.id);
      renderSnapshots();
    });
  });
}

// ---------- Pins ----------
function renderPins() {
  const tb = document.querySelector('#pinTable tbody');
  tb.innerHTML = '';
  (P().pins || []).forEach((p, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML =
      '<td><input type="text" data-i="' + i + '" class="pin-name" value="' + esc(p.Name) + '"></td>' +
      '<td><select data-i="' + i + '" class="pin-dir">' +
      ['input', 'output'].map(d => '<option' + (d === (p.Direction || 'input') ? ' selected' : '') + '>' + d + '</option>').join('') +
      '</select></td>' +
      '<td><select data-i="' + i + '" class="pin-domain">' +
      [['', '(audio)'], ['serial', 'serial']].map(o => '<option value="' + o[0] + '"' + ((p.Domain || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') +
      '</select></td>' +
      '<td><button class="danger" data-i="' + i + '" title="Delete">&#x2715;</button></td>';
    tb.appendChild(tr);
  });
  tb.querySelectorAll('.pin-name').forEach(el => el.addEventListener('input', () => {
    selfEdit(); TOP.setPinField(+el.dataset.i, 'Name', el.value);
  }));
  tb.querySelectorAll('.pin-dir').forEach(el => el.addEventListener('change', () => {
    selfEdit(); TOP.setPinField(+el.dataset.i, 'Direction', el.value);
  }));
  tb.querySelectorAll('.pin-domain').forEach(el => el.addEventListener('change', () => {
    selfEdit(); TOP.setPinField(+el.dataset.i, 'Domain', el.value);
  }));
  tb.querySelectorAll('.danger').forEach(el => el.addEventListener('click', () => {
    selfEdit(); TOP.removePin(+el.dataset.i); renderPins();
  }));
}

// ---------- events ----------
function projectChanged() {
  if (Date.now() < selfEditUntil) return; // own edit: DOM already matches the data
  renderInfo();
  renderSnapshots();
  renderPropTable();
  renderPins();
}

function selectionChanged() { /* this pane ignores the selection */ }

document.getElementById('btnExport').addEventListener('click', () => {
  TOP.ipcRenderer.send('exportPlug');
});
document.getElementById('btnExportEncrypted').addEventListener('click', () => {
  TOP.ipcRenderer.send('exportPlugEncrypted');
});

window.addEventListener('DOMContentLoaded', () => {
  bindInfo();
  bindPropDetail();
  document.getElementById('btnAddPin').addEventListener('click', () => {
    selfEdit(); TOP.addPin(); renderPins();
    const rows = document.querySelectorAll('#pinTable tbody tr');
    const last = rows[rows.length - 1];
    if (last) { const inp = last.querySelector('.pin-name'); if (inp) { inp.focus(); inp.select(); } }
  });
  document.getElementById('btnAddProp').addEventListener('click', () => {
    selfEdit();
    TOP.addProperty(document.getElementById('newPropType').value);
    renderPropTable();
    const rows = document.querySelectorAll('#propTable tbody tr');
    const last = rows[rows.length - 1];
    if (last) { const inp = last.querySelector('.p-name'); if (inp) { inp.focus(); inp.select(); } }
  });
  document.getElementById('i-Rectify') && document.getElementById('i-Rectify').addEventListener('input', () => {
    selfEdit();
    TOP.setPluginField('rectifyCode', document.getElementById('i-Rectify').value);
  });
  document.getElementById('btnAddSnapshot').addEventListener('click', () => {
    selfEdit();
    TOP.addSnapshot();
    renderSnapshots();
    const rows = document.querySelectorAll('#snapTable tbody tr');
    const last = rows[rows.length - 1];
    if (last) { const inp = last.querySelector('.snap-name'); if (inp) { inp.focus(); inp.select(); } }
  });
  document.getElementById('btnSnapHelp').addEventListener('click', () => {
    TOP.openDocsAt('snapshots');
  });
  document.getElementById('btnOpenSnapTab').addEventListener('click', () => {
    TOP.openPropertyCtrlTab();
  });
  renderInfo();
  renderSnapshots();
  renderPropTable();
  renderPins();
});
