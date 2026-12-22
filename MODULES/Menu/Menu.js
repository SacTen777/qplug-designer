// Menu.js – ribbon tabs, show/hide, automatic tab switching per pane
var MENU_HEAD_H = 22;
var MENU_BODY_H = 118;
var MENU_OPEN_H = MENU_HEAD_H + MENU_BODY_H;   // 140
var MENU_CLOSED_H = MENU_HEAD_H;               // 22

var MenuRegister = 'menuregister-file';
var menuOpen = true;

function bodyOf(id) {
  return document.getElementById(String(id).replace('menuregister', 'menubody'));
}

function setGrid(menuHeight) {
  var grid = window.parent.document.getElementById('mainLayout');
  var rows = '30px ' + menuHeight + 'px calc(100% - ' + (30 + menuHeight + 20) + 'px) 20px';
  if (grid.style.gridTemplateRows !== rows) grid.style.gridTemplateRows = rows;
  window.parent.document.getElementById('Menu').style.height = menuHeight + 'px';
}

// menu visible – shows the active tab
function showMenu() {
  menuOpen = true;
  setGrid(MENU_OPEN_H);
  window.parent.document.getElementById('topArea').style.zIndex = '6';
  document.getElementById('menuHide').style.opacity = 1;
  document.querySelectorAll('.menubody').forEach(e => e.classList.remove('active'));
  var b = bodyOf(MenuRegister);
  if (b) b.classList.add('active');
  document.querySelectorAll('.menuregister').forEach(e => e.classList.toggle('active', e.id === MenuRegister));
}

// menu collapsed – only the tab bar stays
function hideMenu() {
  menuOpen = false;
  setGrid(MENU_CLOSED_H);
  window.parent.document.getElementById('topArea').style.zIndex = '5';
  document.getElementById('menuHide').style.opacity = 0;
  document.querySelectorAll('.menuregister').forEach(e => e.classList.remove('active'));
  document.querySelectorAll('.menubody').forEach(e => e.classList.remove('active'));
}

function switchMenuRegister(id, open) {
  if (!document.getElementById(id)) return;
  MenuRegister = id;
  if (open === false) return;   // only remember the tab while the menu is collapsed
  showMenu();
}

// the tab that belongs to a pane (called when the user works in that pane)
var PANE_TABS = {
  pages: 'menuregister-pages',
  ui: 'menuregister-ui',
  script: 'menuregister-script',
  schematic: 'menuregister-schematic'
};

function focusPaneTab(key) {
  var id = PANE_TABS[key];
  if (!id || MenuRegister === id) return;
  MenuRegister = id;
  if (menuOpen) showMenu();
}

document.addEventListener('click', function (event) {
  if (event.target.classList && event.target.classList.contains('menuregister')) {
    switchMenuRegister(event.target.id);
  }
});

document.getElementById('menuHide').addEventListener('click', function () {
  if (menuOpen) hideMenu(); else showMenu();
});

// home button in the menu head opens the start screen
document.getElementById('menuregister-home').addEventListener('click', function () {
  if (window.parent.startScreen) window.parent.startScreen();
});

// mouse wheel scrolls the ribbon horizontally when the cards do not fit
document.querySelectorAll('.menubody').forEach(function (body) {
  body.addEventListener('wheel', function (ev) {
    if (body.scrollWidth <= body.clientWidth) return;
    ev.preventDefault();
    var d = Math.abs(ev.deltaY) > Math.abs(ev.deltaX) ? ev.deltaY : ev.deltaX;
    body.scrollLeft += d;
  }, { passive: false });
});

// initial state
showMenu();
refreshWorkspaces();
