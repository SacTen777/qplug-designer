// docs.js – tree navigation, search and image lightbox for the documentation window
(function () {
  'use strict';

  var TREE = [
    { id: 'intro', title: 'Introduction' },
    {
      id: 'start', title: 'Getting Started', children: [
        { id: 'start-screen', title: 'Start Screen', parent: 'start' },
        { id: 'window-layout', title: 'Window Layout', parent: 'start' },
        { id: 'workspaces', title: 'Custom Workspaces', parent: 'start' },
        { id: 'save-open', title: 'Saving & Opening', parent: 'start' }
      ]
    },
    { id: 'graphic-editor', title: 'UI Editor' },
    {
      id: 'layers-pages', title: 'Layers & Pages', children: [
        { id: 'layers', title: 'Layers', parent: 'layers-pages' },
        { id: 'pages', title: 'Pages', parent: 'layers-pages' }
      ]
    },
    {
      id: 'plugin-properties', title: 'Plugin Setup', children: [
        { id: 'snapshots', title: 'Snapshots', parent: 'plugin-properties' }
      ]
    },
    {
      id: 'control-properties', title: 'Properties', children: [
        { id: 'node-properties', title: 'Process node properties', parent: 'control-properties' }
      ]
    },
    {
      id: 'script-editor', title: 'Script Editor', children: [
        { id: 'preload', title: 'Preload() tab', parent: 'script-editor' },
        { id: 'rectify-tab', title: 'RectifyProperties tab', parent: 'script-editor' },
        { id: 'property-ctrl', title: 'Property Ctrl tab', parent: 'script-editor' },
        { id: 'syntax-check', title: 'Real-time syntax check', parent: 'script-editor' }
      ]
    },
    {
      id: 'qsys-lua', title: 'Q-SYS Lua', children: [
        { id: 'qsys-anatomy', title: 'How Q-SYS runs a plugin', parent: 'qsys-lua' },
        { id: 'qsys-plugininfo', title: 'PluginInfo', parent: 'qsys-lua' },
        { id: 'qsys-props', title: 'props (properties)', parent: 'qsys-lua' },
        { id: 'qsys-controls', title: 'Controls & EventHandler', parent: 'qsys-lua' },
        { id: 'qsys-timer', title: 'Timers', parent: 'qsys-lua' },
        { id: 'qsys-components', title: 'Components & NamedControl', parent: 'qsys-lua' },
        { id: 'qsys-scoping', title: 'Scoping & sandbox', parent: 'qsys-lua' },
        { id: 'qsys-extensions', title: 'Extension libraries', parent: 'qsys-lua' },
        { id: 'qsys-debug', title: 'Debug output', parent: 'qsys-lua' }
      ]
    },
    { id: 'process-editor', title: 'Schematic' },
    {
      id: 'menus', title: 'Menu Reference', children: [
        { id: 'menu-file', title: 'Start', parent: 'menus' },
        { id: 'menu-pages', title: 'Pages', parent: 'menus' },
        { id: 'menu-ui', title: 'UI Editor', parent: 'menus' },
        { id: 'menu-script', title: 'Script Editor', parent: 'menus' },
        { id: 'menu-schematic', title: 'Schematic', parent: 'menus' }
      ]
    },
    { id: 'export', title: 'Export & Q-SYS' },
    { id: 'shortcuts', title: 'Keyboard Shortcuts' },
    {
      id: 'troubleshooting', title: 'Troubleshooting', children: [
        { id: 'where-settings', title: 'Where settings are stored', parent: 'troubleshooting' }
      ]
    },
    {
      id: 'automation', title: 'Automation (MCP)', children: [
        { id: 'mcp-steps', title: 'Connecting (4 steps)', parent: 'automation' },
        { id: 'mcp-direct', title: 'Direct HTTP', parent: 'automation' },
        { id: 'mcp-issues', title: 'If it does not work', parent: 'automation' }
      ]
    }
  ];

  var treeEl = document.getElementById('tree');
  var contentEl = document.getElementById('content');
  var searchEl = document.getElementById('search');
  var items = {};      // id -> { el, data }
  var currentId = null;

  // ---------- helpers ----------
  function sectionOf(id) {
    var it = items[id];
    if (!it) return null;
    return it.data.parent || it.data.id;
  }

  function sectionText(id) {
    var sec = document.getElementById(sectionOf(id));
    return sec ? sec.textContent.toLowerCase() : '';
  }

  // ---------- tree ----------
  function makeItem(data, isChild) {
    var el = document.createElement('div');
    el.className = 'tree-item';
    el.dataset.id = data.id;

    var arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.textContent = (data.children && data.children.length) ? '\u25B8' : '';
    el.appendChild(arrow);

    var label = document.createElement('span');
    label.className = 'label';
    label.textContent = data.title;
    el.appendChild(label);

    el.addEventListener('click', function () {
      if (data.children && data.children.length && currentId === data.id) {
        el.parentElement.classList.toggle('open');
        arrow.textContent = el.parentElement.classList.contains('open') ? '\u25BE' : '\u25B8';
        return;
      }
      show(data.id);
    });

    items[data.id] = { el: el, data: data };
    return el;
  }

  function renderTree() {
    treeEl.innerHTML = '';
    items = {};
    TREE.forEach(function (group) {
      var wrap = document.createElement('div');
      wrap.className = 'tree-group' + (group.children && group.children.length ? '' : ' leaf');
      wrap.appendChild(makeItem(group, false));
      if (group.children && group.children.length) {
        var kids = document.createElement('div');
        kids.className = 'tree-children';
        group.children.forEach(function (c) { kids.appendChild(makeItem(c, true)); });
        wrap.appendChild(kids);
      }
      treeEl.appendChild(wrap);
    });
  }

  function openGroup(id) {
    var it = items[id];
    if (!it) return;
    var wrap = it.el.parentElement;
    if (wrap && wrap.classList.contains('tree-group') && wrap.querySelector('.tree-children')) {
      wrap.classList.add('open');
      var arrow = it.el.querySelector('.arrow');
      if (arrow) arrow.textContent = '\u25BE';
    }
  }

  // ---------- navigation ----------
  function show(id) {
    var it = items[id];
    if (!it) return;
    var secId = sectionOf(id);
    var sec = document.getElementById(secId);
    if (!sec) return;

    Array.prototype.forEach.call(contentEl.querySelectorAll('section'), function (s) {
      s.classList.toggle('visible', s === sec);
    });

    // highlight
    Object.keys(items).forEach(function (k) { items[k].el.classList.remove('active'); });
    it.el.classList.add('active');
    if (it.data.parent) openGroup(it.data.parent);

    // scroll to the anchor (h2) or to the top of the section
    var target = (id === secId) ? sec : (document.getElementById(id) || sec);
    var top = target === sec ? 0 : Math.max(0, target.offsetTop - 16);
    contentEl.scrollTop = top;

    currentId = id;
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  }

  // ---------- search ----------
  function applySearch() {
    var q = (searchEl.value || '').trim().toLowerCase();
    var any = false;
    Object.keys(items).forEach(function (id) {
      var it = items[id];
      var hit = !q || it.data.title.toLowerCase().indexOf(q) >= 0 || sectionText(id).indexOf(q) >= 0;
      it.el.style.display = hit ? '' : 'none';
      if (hit) any = true;
    });
    // groups: show when any child is visible
    Array.prototype.forEach.call(treeEl.querySelectorAll('.tree-group'), function (wrap) {
      var kids = wrap.querySelectorAll('.tree-children .tree-item');
      if (!kids.length) return;
      var visibleKids = Array.prototype.filter.call(kids, function (k) { return k.style.display !== 'none'; }).length;
      var selfVisible = wrap.querySelector('.tree-item').style.display !== 'none';
      wrap.style.display = (selfVisible || visibleKids) ? '' : 'none';
      if (q && (selfVisible || visibleKids)) wrap.classList.add('open');
    });
    var empty = treeEl.querySelector('.tree-empty');
    if (!any) {
      if (!empty) {
        empty = document.createElement('div');
        empty.className = 'tree-empty';
        empty.textContent = 'No matches.';
        treeEl.appendChild(empty);
      }
    } else if (empty) {
      empty.remove();
    }
  }

  // ---------- lightbox ----------
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');

  contentEl.addEventListener('click', function (e) {
    var img = e.target.closest ? e.target.closest('figure img') : null;
    if (img) {
      lightboxImg.src = img.src;
      lightbox.hidden = false;
      return;
    }
    var link = e.target.closest ? e.target.closest('[data-goto]') : null;
    if (link) {
      e.preventDefault();
      show(link.dataset.goto);
    }
  });

  lightbox.addEventListener('click', function () { lightbox.hidden = true; });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !lightbox.hidden) { lightbox.hidden = true; }
  });

  // ---------- init ----------
  renderTree();
  searchEl.addEventListener('input', applySearch);

  // deep links: "#<section-or-subsection-id>" (also used by the "?" buttons in the app)
  window.docsShow = function (id) { if (items[id]) show(id); };
  window.addEventListener('hashchange', function () {
    var id = (location.hash || '').replace('#', '');
    if (items[id]) show(id);
  });

  var initial = (location.hash || '').replace('#', '');
  if (!initial || !items[initial]) initial = 'intro';
  show(initial);
})();
