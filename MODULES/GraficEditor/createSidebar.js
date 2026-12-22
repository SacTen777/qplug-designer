// createSidebar.js – element sidebar of the UI Editor (controls + graphics)
// Click adds the element (cascade position), dragging it onto the canvas drops it at the cursor.
var EL_ITEMS = [
  {
    cat: 'Controls', items: [
      { kind: 'control', type: 'Button', name: 'Button', icon: '../../IMG/Menu/monitor.png' },
      { kind: 'control', type: 'Text', name: 'Text', icon: '../../IMG/Menu/textFeld.png' },
      { kind: 'control', type: 'Indicator', name: 'Indicator', icon: '../../IMG/Menu/monitoring.png' },
      { kind: 'control', type: 'Knob', name: 'Knob', icon: '../../IMG/Menu/clock.png' },
      { kind: 'control', type: 'Fader', name: 'Fader', icon: '../../IMG/Menu/stop.png' }
    ]
  },
  {
    cat: 'Graphics', items: [
      { kind: 'graphic', type: 'GroupBox', name: 'Group Box', icon: '../../IMG/Menu/rectangle.png' },
      { kind: 'graphic', type: 'Label', name: 'Label', icon: '../../IMG/Menu/textFeld.png' },
      { kind: 'graphic', type: 'Text', name: 'Text', icon: '../../IMG/Menu/textFeld.png' },
      { kind: 'graphic', type: 'Header', name: 'Header', icon: '../../IMG/Menu/textFeld.png' },
      { kind: 'graphic', type: 'Rectangle', name: 'Rectangle', icon: '../../IMG/Menu/rectangle.png' },
      { kind: 'graphic', type: 'Image', name: 'Image\u2026', icon: '../../IMG/Menu/offnen.png', dialog: true },
      { kind: 'graphic', type: 'Svg', name: 'SVG\u2026', icon: '../../IMG/Menu/offnen.png', dialog: true }
    ]
  }
];

function renderElList(filter) {
  var host = document.getElementById('elList');
  if (!host) return;
  host.innerHTML = '';
  var f = String(filter || '').trim().toLowerCase();
  var total = 0;
  EL_ITEMS.forEach(function (group) {
    var items = group.items.filter(function (x) {
      if (!f) return true;
      return x.name.toLowerCase().indexOf(f) >= 0 || x.type.toLowerCase().indexOf(f) >= 0;
    });
    if (!items.length) return;
    var h = document.createElement('div');
    h.className = 'el-cat';
    h.textContent = group.cat;
    host.appendChild(h);
    items.forEach(function (x) {
      var it = document.createElement('div');
      it.className = 'el-item';
      it.title = x.dialog ? 'Click to choose a file' : (x.name + '  \u2014  click to add, or drag onto the canvas');
      var img = document.createElement('img');
      img.src = x.icon;
      img.alt = '';
      it.appendChild(img);
      var span = document.createElement('span');
      span.textContent = x.name;
      it.appendChild(span);
      it.addEventListener('click', function () {
        if (TOP && TOP.menuAdd) TOP.menuAdd(x.kind, x.type);
      });
      if (!x.dialog) {
        it.draggable = true;
        it.addEventListener('dragstart', function (e) {
          e.dataTransfer.setData('application/x-qplug-el', x.kind + ':' + x.type);
          e.dataTransfer.setData('text/plain', x.type);
          e.dataTransfer.effectAllowed = 'copy';
        });
      }
      host.appendChild(it);
      total++;
    });
  });
  if (!total) {
    var e = document.createElement('div');
    e.className = 'el-empty';
    e.textContent = 'No element matches.';
    host.appendChild(e);
  }
}

document.addEventListener('DOMContentLoaded', function () {
  renderElList('');
  var s = document.getElementById('elSearch');
  if (s) s.addEventListener('input', function () { renderElList(s.value); });
});

// ribbon: switch to this pane's tab while working here
document.addEventListener('mousedown', function () {
  if (TOP && TOP.menuPaneFocus) TOP.menuPaneFocus('ui');
}, true);
