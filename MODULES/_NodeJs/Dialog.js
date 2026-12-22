// Dialog.js – in-app prompt / confirm dialogs.
// window.prompt() is not supported in Electron (it returns null immediately),
// so every "ask for a name" / "really delete?" uses these Promise-based dialogs
// in the shell window instead.
(function () {
  function overlay(html) {
    var old = document.getElementById('qplugDialog');
    if (old) old.remove();
    var ov = document.createElement('div');
    ov.id = 'qplugDialog';
    ov.innerHTML = html;
    document.body.appendChild(ov);
    return ov;
  }

  // promptDialog(title, value, okLabel) -> Promise<string|null>
  window.promptDialog = function (title, value, okLabel) {
    return new Promise(function (resolve) {
      var ov = overlay(
        '<div class="qd-box">' +
        '<div class="qd-title"></div>' +
        '<input class="qd-input" type="text" spellcheck="false" autocomplete="off">' +
        '<div class="qd-buttons">' +
        '<button class="qd-btn qd-cancel">Cancel</button>' +
        '<button class="qd-btn qd-ok primary"></button>' +
        '</div></div>');
      ov.querySelector('.qd-title').textContent = title || '';
      var input = ov.querySelector('.qd-input');
      input.value = value == null ? '' : String(value);
      ov.querySelector('.qd-ok').textContent = okLabel || 'OK';

      var done = false;
      function finish(v) {
        if (done) return;
        done = true;
        document.removeEventListener('keydown', onKey, true);
        ov.remove();
        resolve(v);
      }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(null); }
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); finish(input.value); }
      }
      document.addEventListener('keydown', onKey, true);
      ov.querySelector('.qd-ok').addEventListener('click', function () { finish(input.value); });
      ov.querySelector('.qd-cancel').addEventListener('click', function () { finish(null); });
      ov.addEventListener('mousedown', function (e) { if (e.target === ov) finish(null); });
      setTimeout(function () { input.focus(); input.select(); }, 0);
    });
  };

  // confirmDialog(title, okLabel) -> Promise<boolean>
  window.confirmDialog = function (title, okLabel) {
    return new Promise(function (resolve) {
      var ov = overlay(
        '<div class="qd-box">' +
        '<div class="qd-title"></div>' +
        '<div class="qd-buttons">' +
        '<button class="qd-btn qd-cancel">Cancel</button>' +
        '<button class="qd-btn qd-ok danger"></button>' +
        '</div></div>');
      ov.querySelector('.qd-title').textContent = title || '';
      ov.querySelector('.qd-ok').textContent = okLabel || 'OK';

      var done = false;
      function finish(v) {
        if (done) return;
        done = true;
        document.removeEventListener('keydown', onKey, true);
        ov.remove();
        resolve(v);
      }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); }
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); finish(true); }
      }
      document.addEventListener('keydown', onKey, true);
      ov.querySelector('.qd-ok').addEventListener('click', function () { finish(true); });
      ov.querySelector('.qd-cancel').addEventListener('click', function () { finish(false); });
      ov.addEventListener('mousedown', function (e) { if (e.target === ov) finish(false); });
      setTimeout(function () { ov.querySelector('.qd-ok').focus(); }, 0);
    });
  };
})();
