// FileDrop.js – dropping a .qproj file onto the app window opens the project.
// Hooks the shell document and every (nested) pane iframe in the capture phase, so the
// panes' own drop handlers (sidebar elements, images) keep working for everything else.
(function () {
  function projectFile(ev) {
    var dt = ev.dataTransfer;
    if (!dt || !dt.files || !dt.files.length) return null;
    for (var i = 0; i < dt.files.length; i++) {
      if (/\.qproj$/i.test(dt.files[i].name)) return dt.files[i];
    }
    return null;
  }

  function hookDoc(doc) {
    if (!doc || doc.__qplugFileDrop) return;
    doc.__qplugFileDrop = true;
    doc.addEventListener('dragover', function (ev) {
      if (projectFile(ev)) {
        ev.preventDefault();
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
      }
    }, true);
    doc.addEventListener('drop', function (ev) {
      var f = projectFile(ev);
      if (!f) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (window.ipcRenderer) window.ipcRenderer.send('openDroppedProject', f.path);
    }, true);
  }

  function scan(win) {
    try { hookDoc(win.document); } catch (e) { return; }
    try {
      var frames = win.document.querySelectorAll('iframe');
      for (var i = 0; i < frames.length; i++) {
        try { scan(frames[i].contentWindow); } catch (e) { }
      }
    } catch (e) { }
  }

  window.addEventListener('DOMContentLoaded', function () {
    scan(window);
    // GoldenLayout creates the pane iframes after load and panes can reload -> rescan
    setInterval(function () { scan(window); }, 1000);
  });
})();
