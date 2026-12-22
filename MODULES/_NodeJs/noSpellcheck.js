// noSpellcheck.js – switches off the browser spell checker (red wavy underline)
// for every text field, including fields created later (property rows, layer
// items, control property inputs …). The main process also disables the
// session spell checker (session.setSpellCheckerEnabled(false)).
(function () {
  function fix(el) {
    if (!el || el.nodeType !== 1) return;
    var tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable) {
      if (el.getAttribute('spellcheck') !== 'false') el.setAttribute('spellcheck', 'false');
      if (el.getAttribute('autocorrect') === null) el.setAttribute('autocorrect', 'off');
      if (el.getAttribute('autocapitalize') === null) el.setAttribute('autocapitalize', 'off');
    }
  }
  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    fix(root);
    if (root.querySelectorAll) {
      var list = root.querySelectorAll('input, textarea, [contenteditable]');
      for (var i = 0; i < list.length; i++) fix(list[i]);
    }
  }
  function start() {
    scan(document.body);
    // fields created dynamically (tables, lists, dialogs …)
    new MutationObserver(function (muts) {
      for (var m = 0; m < muts.length; m++) {
        var added = muts[m].addedNodes;
        for (var i = 0; i < added.length; i++) scan(added[i]);
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
    // last line of defence: whatever receives focus gets the attribute
    document.addEventListener('focusin', function (ev) { fix(ev.target); }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
