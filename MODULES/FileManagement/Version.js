// Version.js – fills the bottom bar version from package.json (single source of truth:
// the same version is used for the git tag, the electron-builder artifacts and the app)
var _version = '';

try {
  var _pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
  _version = 'v' + (_pkg.version || '');
  versionMainWindow(_version);
} catch (e) { console.warn('Version.js:', e.message); }

function versionMainWindow(version) {
  const el = document.getElementById('app-version');
  if (el) el.innerText = version;
}
