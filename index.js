// index.js – Electron main process (same role/name as Crestron_Panel_Designer/index.js)
const { app, BrowserWindow, ipcMain, dialog, Menu, screen, session, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');
const http = require('http');
const crypto = require('crypto');

// Keep the settings folder identical in development and in the packaged app:
// without this Electron would use the productName ("QPlug Designer") as folder name.
try { app.setPath('userData', path.join(app.getPath('appData'), 'qplug-designer')); } catch (e) { }

const appCfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'))).config;
var isDevMode = appCfg.devMode || false;

var mainWindow;
var isClosing = false;
var hasSaved = true;
var savedFilePath = null;
var fileName = 'Unsaved Project';
var fileExtension = 'qproj';

const boundsFile = () => path.join(app.getPath('userData'), 'windowBounds.json');
function readBounds() {
  try { return JSON.parse(fs.readFileSync(boundsFile(), 'utf8')); } catch (e) { return null; }
}
function writeBounds(b) {
  try { fs.writeFileSync(boundsFile(), JSON.stringify(b)); } catch (e) { }
}
// normal (un-maximised) bounds + the maximised flag -> restored on the next start
function saveWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const b = mainWindow.getNormalBounds ? mainWindow.getNormalBounds() : mainWindow.getBounds();
  writeBounds({ x: b.x, y: b.y, width: b.width, height: b.height, maximized: mainWindow.isMaximized() });
}

function execJS(expr) {
  return mainWindow.webContents.executeJavaScript(expr);
}

const createWindow = async () => {
  const saved = readBounds();
  const firstStart = !saved || !saved.width;      // no saved state yet -> very first start: maximised
  const bounds = saved || { width: 1500, height: 1000 };
  mainWindow = new BrowserWindow({
    width: bounds.width || 1500,
    height: bounds.height || 1000,
    x: firstStart ? undefined : bounds.x,
    y: firstStart ? undefined : bounds.y,
    icon: path.join(__dirname, 'IMG/Icon/icon.ico'),
    backgroundColor: '#131313',
    resizable: true,
    minWidth: 1000,
    minHeight: 600,
    sandbox: false,
    devTools: true,
    show: false,
    frame: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#111111',
      symbolColor: '#bdbdbd',
      height: 30
    },
    webPreferences: {
      devTools: true,
      nodeIntegration: true,
      contextIsolation: false,
      backgroundThrottling: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  // F1 opens / closes the documentation window
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F1') {
      event.preventDefault();
      toggleDocs();
    }
  });

  mainWindow.webContents.on('did-finish-load', () => {
  });

  if (isDevMode) {
    mainWindow.webContents.openDevTools();
  }

  // show the window the way it was used last time (very first start: maximised)
  let shown = false;
  const showWindow = () => {
    if (shown || !mainWindow || mainWindow.isDestroyed()) return;
    shown = true;
    if (firstStart || (saved && saved.maximized)) mainWindow.maximize();
    mainWindow.show();
    if (!firstStart && !saved.maximized && (bounds.x == null || bounds.y == null)) mainWindow.center();
  };
  mainWindow.once('ready-to-show', showWindow);
  setTimeout(showWindow, 1200);

  // remember window size + maximised state
  let boundsTimer = null;
  const scheduleBoundsSave = () => {
    if (boundsTimer) clearTimeout(boundsTimer);
    boundsTimer = setTimeout(saveWindowState, 250);
  };
  mainWindow.on('resize', scheduleBoundsSave);
  mainWindow.on('move', scheduleBoundsSave);
  mainWindow.on('maximize', scheduleBoundsSave);
  mainWindow.on('unmaximize', scheduleBoundsSave);
  mainWindow.on('close', () => {
    if (boundsTimer) clearTimeout(boundsTimer);
    saveWindowState();
  });
};

// ---------- dirty flag ----------
ipcMain.on('DOMChanges', () => {
  hasSaved = false;
});

ipcMain.on('saveWindowSize', () => {
  saveWindowState();
});

// ---------- close process (ask to save) ----------
async function closeProcess() {
  showLoading('The program will be closed...');
  hasSaved = true;
  isClosing = true;
  mainWindow.close();
  setTimeout(() => { app.quit(); }, 800);
  setTimeout(() => { process.exit(0); }, 900);
}

mainWindow_close_guard();
function mainWindow_close_guard() {
  ipcMain.once('app-ready', () => {
    mainWindow.on('close', async (event) => {
      if (isClosing) return;
      if (!hasSaved) {
        const choice = dialog.showMessageBoxSync(mainWindow, {
          type: 'question',
          buttons: ['Cancel', 'No', 'Yes'],
          noLink: true,
          title: 'Close program?',
          message: 'The program will be closed. Do you want to save?',
          cancelId: 0,
          defaultId: 0
        });
        if (choice === 0) {
          event.preventDefault();
        } else if (choice === 1) {
          event.preventDefault();
          closeProcess();
        } else if (choice === 2) {
          event.preventDefault();
          if (savedFilePath) await updateSavedFile();
          else await saveArrayToFile();
          closeProcess();
        }
      } else {
        closeProcess();
      }
    });
  });
}

ipcMain.on('closeApp', () => { app.quit(); });

// ---------- new project ----------
ipcMain.on('newLoad', () => { newLoad(); });

const newLoad = async () => {
  let choice = 2; // default: yes (nothing to save when already saved)
  if (!hasSaved) {
    choice = dialog.showMessageBoxSync(mainWindow, {
      type: 'question',
      buttons: ['Cancel', 'Yes', 'No'],
      title: 'New project?',
      message: 'Would you like to save first?',
      cancelId: 0,
      defaultId: 0
    });
  }
  if (choice === 0) return;
  if (choice === 1) {
    if (savedFilePath) await updateSavedFile();
    else await saveArrayToFile();
  }
  savedFilePath = null;
  fileName = 'Unsaved Project';
  await nameTitleWindow(null);
  await execJS('clearWorkspace();');
  hasSaved = true;
  await showAlert('info', 'New project created');
};

// ---------- save ----------
ipcMain.on('saveFile', () => { updateSavedFile(); });
ipcMain.on('saveFileAs', () => { saveArrayToFile(); });

const saveArrayToFile = async () => {
  try {
    const myArray = await execJS('getProject();');
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Save project',
      defaultPath: myArray && myArray.info && myArray.info.Name ? myArray.info.Name : fileName,
      filters: [{ name: 'QPlug Project', extensions: [fileExtension] }]
    });
    if (!result.canceled && result.filePath) {
      await showLoading('Project is being saved...');
      savedFilePath = result.filePath;
      fileName = path.basename(result.filePath);
      fs.writeFileSync(savedFilePath, JSON.stringify(myArray, null, 2), 'utf8');
      await nameTitleWindow(savedFilePath);
      addRecent(path.basename(result.filePath), savedFilePath);
      await showAlert('info', path.basename(result.filePath) + ' has been saved');
      hideLoading();
    }
    hasSaved = true;
  } catch (err) {
    hideLoading();
    showMessageBox('Error while saving!', 'Saving not possible!\nError: ' + err, ['OK']);
    console.error(err);
  }
};

const updateSavedFile = async () => {
  try {
    if (savedFilePath) {
      showLoading('Project is being saved...');
      const myArray = await execJS('getProject();');
      await new Promise(r => setTimeout(r, 150));
      fs.writeFileSync(savedFilePath, JSON.stringify(myArray, null, 2), 'utf8');
      fileName = path.basename(savedFilePath);
      hasSaved = true;
      await execJS(`showAlert("info", '<b>${fileName.replace(/'/g, "\\'")}</b>&nbsp; has been saved');`);
      hideLoading();
    } else {
      saveArrayToFile();
    }
  } catch (err) {
    hideLoading();
    showMessageBox('Error while saving!', 'Saving not possible!\nError: ' + err, ['OK']);
    console.error(err);
  }
};

// ---------- open ----------
ipcMain.on('openFile', async () => {
  if (hasSaved) { openFile(); return; }
  const choice = dialog.showMessageBoxSync(mainWindow, {
    type: 'question',
    buttons: ['Cancel', 'No', 'Yes'],
    noLink: true,
    title: 'Open project?',
    message: 'Do you want to save first?',
    cancelId: 0,
    defaultId: 0
  });
  if (choice === 0) return;
  if (choice === 1) openFile();
  else {
    if (savedFilePath) await updateSavedFile();
    else await saveArrayToFile();
    openFile();
  }
});

const openProjectPath = async (filePath) => {
  try {
    await showLoading('Project is being opened...');
    savedFilePath = filePath;
    const data = fs.readFileSync(savedFilePath, 'utf8');
    let project;
    try {
      project = JSON.parse(data);
    } catch (err) {
      hideLoading();
      showMessageBox('Error when opening!', 'Unable to open!\nThe selected file is corrupt!', ['OK']);
      return;
    }
    await execJS(`setProject(${JSON.stringify(JSON.stringify(project))});`);
    fileName = path.basename(savedFilePath);
    await nameTitleWindow(savedFilePath);
    hasSaved = true;
    hideLoading();
    addRecent(fileName, savedFilePath);
    await showAlert('info', fileName + ' opened');
  } catch (err) {
    hideLoading();
    console.error(err);
    showMessageBox('Error when opening!', 'Unable to open!\n' + err, ['OK']);
  }
};

// a .qproj path from a command line (drag & drop on the exe / shortcut, "Open with", terminal)
function projectFileFromArgv(argv) {
  if (!Array.isArray(argv)) return null;
  for (const a of argv) {
    if (typeof a !== 'string' || !a || a.startsWith('-')) continue;
    if (/\.qproj$/i.test(a) && fs.existsSync(a)) return a;
  }
  return null;
}

// open a project that comes from outside the window (command line, second instance, dropped file);
// same "save first?" guard as opening a project from the Start Screen
async function openProjectFromOutside(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return;
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents.isLoading()) {
    mainWindow.webContents.once('did-finish-load', () => setTimeout(() => openProjectFromOutside(filePath), 350));
    return;
  }
  if (StartScreen && !StartScreen.isDestroyed()) StartScreen.hide();
  if (!hasSaved) {
    const choice = dialog.showMessageBoxSync(mainWindow, {
      type: 'question',
      buttons: ['Cancel', 'No', 'Yes'],
      noLink: true,
      title: 'Open project?',
      message: 'Do you want to save first?',
      cancelId: 0,
      defaultId: 0
    });
    if (choice === 0) return;
    if (choice === 2) {
      if (savedFilePath) await updateSavedFile();
      else await saveArrayToFile();
    }
  }
  await openProjectPath(filePath);
}

const openFile = async () => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Open project',
      filters: [{ name: 'QPlug Project', extensions: [fileExtension] }],
      properties: ['openFile']
    });
    if (!result.canceled && result.filePaths.length > 0) {
      await openProjectPath(result.filePaths[0]);
    }
  } catch (err) {
    hideLoading();
    console.error(err);
    showMessageBox('Error when opening!', 'Unable to open!\n' + err, ['OK']);
  }
};

// ---------- window title ----------
async function nameTitleWindow(filePaths) {
  let name = 'Unsaved Project';
  if (typeof filePaths === 'string') name = path.basename(filePaths);
  await execJS(`nameTitleWindow("${String(name).replace(/"/g, '\\"')}");`);
}

// ---------- export .qplug ----------
ipcMain.on('exportPlug', () => { exportPlug(); });

async function exportPlug() {
  try {
    const lua = await execJS('getExportLua();');
    if (!lua) return;
    const projectName = (await execJS('getProject().info.Name;')) || 'My Plugin';
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Q-SYS Plugin',
      defaultPath: projectName,
      buttonLabel: 'Export',
      filters: [{ name: 'Q-SYS Plugin', extensions: ['qplug'] }]
    });
    if (!result.canceled && result.filePath) {
      fs.writeFileSync(result.filePath, lua, 'utf8');
      await showAlert('info', path.basename(result.filePath) + ' exported');
    }
  } catch (err) {
    console.error(err);
    showMessageBox('Export error!', 'Export not possible!\n' + err, ['OK']);
  }
}

// ---------- export encrypted .qplugx2 ----------
// Uses the official QSC Plugin Encryption Tool (MODULES/TOOLS/PluginEncryptionTool, MIT)
// together with the portable .NET 10 runtime in MODULES/TOOLS/dotnet – both live inside
// the project folder, nothing has to be installed on the machine.
// Modes: CoreAndEmulate = V2 (Q-SYS Designer 9.10+), CoreAndEmulateV3 = V3 (10.5+)
// In the packaged app MODULES/TOOLS is unpacked next to app.asar (asarUnpack in electron-builder.yml) –
// executables cannot be started from inside an asar archive, so resolve the real path.
function unpackedPath(p) { return String(p).replace(/app\.asar([\\/])/, 'app.asar.unpacked$1'); }
const ENCRYPT_TOOL_DLL = unpackedPath(path.join(__dirname, 'MODULES', 'TOOLS', 'PluginEncryptionTool', 'plugin_tool.dll'));
const ENCRYPT_DOTNET = unpackedPath(path.join(__dirname, 'MODULES', 'TOOLS', 'dotnet', 'dotnet.exe'));

ipcMain.on('exportPlugEncrypted', () => { exportPlugEncrypted(); });

function encryptPluginLua(lua, outPath, mode) {
  return new Promise((resolve) => {
    try {
      if (!fs.existsSync(ENCRYPT_DOTNET) || !fs.existsSync(ENCRYPT_TOOL_DLL)) {
        return resolve({ ok: false, error: 'Encryption tool not found (MODULES/TOOLS/PluginEncryptionTool, MODULES/TOOLS/dotnet).' });
      }
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qplug-'));
      const tmpIn = path.join(tmpDir, 'plugin.qplug');
      fs.writeFileSync(tmpIn, lua, 'utf8');
      const args = [ENCRYPT_TOOL_DLL, 'encrypt', '-i', tmpIn, '-o', outPath, '-m', mode || 'CoreAndEmulate'];
      execFile(ENCRYPT_DOTNET, args, { cwd: tmpDir, timeout: 60000 }, (err, stdout, stderr) => {
        try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) { }
        if (err) return resolve({ ok: false, error: String((stderr || stdout || err.message || err)).trim() });
        if (!fs.existsSync(outPath)) return resolve({ ok: false, error: String(stdout || stderr || 'no output file').trim() });
        resolve({ ok: true, output: String(stdout || '').trim() });
      });
    } catch (e) {
      resolve({ ok: false, error: String(e) });
    }
  });
}

// testable core: encrypts the current project into outPath
ipcMain.handle('encryptPlugin', async (event, outPath, mode) => {
  try {
    const lua = await execJS('getExportLua();');
    if (!lua) return { ok: false, error: 'No Lua code generated.' };
    return await encryptPluginLua(lua, outPath, mode);
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

async function exportPlugEncrypted() {
  try {
    const lua = await execJS('getExportLua();');
    if (!lua) return;
    const projectName = (await execJS('getProject().info.Name;')) || 'My Plugin';
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Export encrypted Q-SYS Plugin',
      defaultPath: projectName + '.qplugx2',
      buttonLabel: 'Export',
      filters: [{ name: 'Q-SYS encrypted Plugin', extensions: ['qplugx2'] }]
    });
    if (result.canceled || !result.filePath) return;
    await showLoading('Plugin is being encrypted...');
    const res = await encryptPluginLua(lua, result.filePath, 'CoreAndEmulate');
    hideLoading();
    if (!res.ok) {
      showMessageBox('Export error!', 'Encrypted export not possible!\n' + res.error, ['OK']);
      return;
    }
    await showAlert('info', path.basename(result.filePath) + ' exported (encrypted)');
  } catch (err) {
    hideLoading();
    console.error(err);
    showMessageBox('Export error!', 'Export not possible!\n' + err, ['OK']);
  }
}

// ---------- message box ----------
ipcMain.handle('showMessageBox', (event, title, message, buttons, functions) => {
  showMessageBox(title, message, buttons, functions);
});

async function showMessageBox(title, message, buttons, functions) {
  buttons = buttons || ['OK'];
  functions = functions || [];
  buttons = buttons.slice();
  functions = functions.slice();
  buttons.unshift('Cancel');
  functions.unshift('');
  const choice = dialog.showMessageBoxSync({
    type: 'info',
    buttons: buttons,
    noLink: true,
    title: title,
    message: message,
    cancelId: 0,
    defaultId: 0
  });
  if (choice >= 0 && choice < functions.length && functions[choice]) {
    await execJS(functions[choice]);
  }
}

async function showAlert(type, message, time) {
  if (!time) time = 10000;
  try {
    await execJS(`showAlert("${type}", ${JSON.stringify(String(message))}, ${time});`);
  } catch (e) { }
}

// ---------- image chooser (renderer invokes like Crestron FileManagement.js) ----------
ipcMain.handle('chooseImageFile', async (event, title) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: title || 'Insert Image',
    filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'svg', 'gif'] }],
    properties: ['openFile']
  });
  if (!result.canceled && result.filePaths.length > 0) {
    const filePath = result.filePaths[0];
    try {
      const buf = fs.readFileSync(filePath);
      const ext = path.extname(filePath).replace('.', '').toLowerCase();
      const mime = ext === 'jpg' ? 'jpeg' : ext;
      return { dataUrl: `data:image/${mime};base64,${buf.toString('base64')}`, ext: ext };
    } catch (error) {
      console.error(error);
      return null;
    }
  }
  return null;
});

// ---------- color picker window ----------
var ColorpickerBox = null;
var cleanupAndResolve_colorpicker = null;

ipcMain.handle('showColorpicker', async (_, color) => {
  await showColorpicker(color);
  return ColorpickerBox.webContents.executeJavaScript('getColor()');
});

// comes from the ColorPicker window (OK button / Enter)
ipcMain.on('setColor', () => {
  if (cleanupAndResolve_colorpicker) cleanupAndResolve_colorpicker();
});

function showColorpicker(color) {
  return new Promise((resolve) => {
    if (!ColorpickerBox) {
      ColorpickerBox = new BrowserWindow({
        width: 255,
        height: 240,
        show: false,
        backgroundColor: '#00000000',
        transparent: true,
        resizable: false,
        alwaysOnTop: true,
        frame: false,
        skipTaskbar: true,
        hasShadow: true,
        type: 'toolbar',
        webPreferences: {
          sandbox: false,
          nodeIntegration: true,
          contextIsolation: false
        }
      });
      ColorpickerBox.loadFile(path.join(__dirname, 'MODULES/WINDOWS/ColorPicker/index.html'));
      ColorpickerBox.on('blur', () => {
        if (cleanupAndResolve_colorpicker) cleanupAndResolve_colorpicker();
      });
    }
    ColorpickerBox.show();

    const { x, y } = screen.getCursorScreenPoint();
    const windowWidth = 255;
    const windowHeight = 240;
    ColorpickerBox.setPosition(Math.round(x - windowWidth / 2), Math.round(y - windowHeight / 2));
    ColorpickerBox.focus();

    if (color) {
      ColorpickerBox.webContents.executeJavaScript(`setPickerColor("${color}")`);
    }

    cleanupAndResolve_colorpicker = () => {
      ColorpickerBox.hide();
      cleanupAndResolve_colorpicker = null;
      resolve();
    };
  });
}

// ---------- loading box ----------
ipcMain.on('showLoading', (event, loadingText) => { showLoading(loadingText); });
ipcMain.on('hideLoading', () => { hideLoading(); });

var LoadingBox = null;

async function showLoading(loadingText) {
  return new Promise((resolve) => {
    try {
      if (!LoadingBox) {
        LoadingBox = new BrowserWindow({
          width: 300,
          height: 70,
          show: false,
          transparent: true,
          resizable: false,
          alwaysOnTop: true,
          frame: false,
          skipTaskbar: true,
          sandbox: false
        });
        LoadingBox.loadFile(path.join(__dirname, 'MODULES/WINDOWS/Loading/index.html'));
      }
      LoadingBox.show();
      LoadingBox.webContents.executeJavaScript(`setLoadingText(${JSON.stringify(String(loadingText || 'Loading...'))})`).then(() => {
        LoadingBox.center();
        resolve();
      }).catch(() => resolve());
    } catch (e) { resolve(); }
  });
}

function hideLoading() {
  try {
    LoadingBox.hide();
    if (mainWindow) mainWindow.setProgressBar(-1);
  } catch (e) { }
}

// ---------- shortcuts ----------
// (no globalShortcut: shortcuts must only fire while the app window has focus.
//  File/Edit accelerators live in the application menu below; Ctrl+Z / Ctrl+Y
//  are handled in the renderer — UndoRedo.js + FrameBridge.js.)

// ---------- application menu (Add is ONLY available here, like the in-app Add tab) ----------
function sendAdd(kind, type) {
  execJS(`menuAdd(${JSON.stringify(kind)}, ${JSON.stringify(type)});`);
}
function sendWindowToggle(title, componentName) {
  execJS(`toggleWindow(${JSON.stringify(componentName)}, ${JSON.stringify(title)});`);
}
function sendResetLayout() {
  execJS('resetLayout();');
}
function sendCenterView() {
  execJS('centerView();');
}

function buildMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'New Project', accelerator: 'CmdOrCtrl+N', click: () => newLoad() },
        { label: 'Open Project…', accelerator: 'CmdOrCtrl+O', click: () => openFile() },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => updateSavedFile() },
        { label: 'Save As…', accelerator: 'CmdOrCtrl+Shift+S', click: () => saveArrayToFile() },
        { type: 'separator' },
        { label: 'Export Plugin…', accelerator: 'CmdOrCtrl+E', click: () => exportPlug() },
        { label: 'Export Encrypted Plugin (.qplugx2)…', accelerator: 'CmdOrCtrl+Shift+E', click: () => exportPlugEncrypted() }
      ]
    },
    {
      label: 'Add',
      submenu: [
        {
          label: 'Control',
          submenu: [
            { label: 'Button', click: () => sendAdd('control', 'Button') },
            { label: 'Text', click: () => sendAdd('control', 'Text') },
            { label: 'Indicator', click: () => sendAdd('control', 'Indicator') },
            { label: 'Knob', click: () => sendAdd('control', 'Knob') },
            { label: 'Fader', click: () => sendAdd('control', 'Fader') }
          ]
        },
        {
          label: 'Graphic',
          submenu: [
            { label: 'Group Box', click: () => sendAdd('graphic', 'GroupBox') },
            { label: 'Label', click: () => sendAdd('graphic', 'Label') },
            { label: 'Text', click: () => sendAdd('graphic', 'Text') },
            { label: 'Header', click: () => sendAdd('graphic', 'Header') },
            { label: 'Rectangle', click: () => sendAdd('graphic', 'Rectangle') },
            { label: 'Image…', click: () => sendAdd('graphic', 'Image') },
            { label: 'SVG…', click: () => sendAdd('graphic', 'Svg') }
          ]
        },
        {
          label: 'Plugin Property',
          submenu: [
            { label: 'Integer', click: () => sendAdd('property', 'integer') },
            { label: 'Double', click: () => sendAdd('property', 'double') },
            { label: 'String', click: () => sendAdd('property', 'string') },
            { label: 'Boolean', click: () => sendAdd('property', 'boolean') },
            { label: 'Enum', click: () => sendAdd('property', 'enum') }
          ]
        },
        {
          label: 'Page',
          submenu: [
            { label: 'New Page', click: () => sendAdd('page', 'new') },
            { label: 'Duplicate Page', click: () => sendAdd('page', 'duplicate') },
            { label: 'Remove Page', click: () => sendAdd('page', 'remove') }
          ]
        },
        { label: 'New Script', click: () => sendAdd('script', null) }
      ]
    },
    {
      label: 'Layout',
      submenu: [
        { label: 'Reset Window Layout', click: () => sendResetLayout() },
        { label: 'Center View', accelerator: 'CmdOrCtrl+0', click: () => sendCenterView() }
      ]
    },
    {
      label: 'Help',
      submenu: [
        { label: 'Documentation (F1)', click: () => toggleDocs() },
        { label: 'Licenses', click: () => openLicensesWindow() }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Layers', click: () => sendWindowToggle('Layers', 'Window2') },
        { label: 'Pages', click: () => sendWindowToggle('Pages', 'Window6') },
        { label: 'Plugin Properties', click: () => sendWindowToggle('Plugin Setup', 'Window3') },
        { label: 'Control Properties', click: () => sendWindowToggle('Properties', 'Window4') },
        { label: 'Script Editor', click: () => sendWindowToggle('Script Editor', 'Window5') },
        { label: 'Process Editor', click: () => sendWindowToggle('Schematic', 'Window7') }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ---------- documentation window (F1) ----------
var DocsWindow = null;

function openDocs(anchor) {
  anchor = anchor ? String(anchor) : '';
  if (DocsWindow && !DocsWindow.isDestroyed()) {
    if (!DocsWindow.isVisible()) DocsWindow.show();
    DocsWindow.focus();
    if (anchor) {
      DocsWindow.webContents.executeJavaScript('window.docsShow && window.docsShow(' + JSON.stringify(anchor) + ')').catch(() => { });
    }
    return;
  }
  DocsWindow = new BrowserWindow({
    width: 1120,
    height: 800,
    minWidth: 760,
    minHeight: 500,
    backgroundColor: '#1f1f1f',
    show: false,
    resizable: true,
    frame: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#111111',
      symbolColor: '#bdbdbd',
      height: 30
    },
    webPreferences: {
      devTools: true,
      nodeIntegration: true,
      contextIsolation: false
    }
  });
  DocsWindow.loadFile(path.join(__dirname, 'MODULES/WINDOWS/Docs/index.html'), anchor ? { hash: anchor } : undefined);
  DocsWindow.once('ready-to-show', () => DocsWindow.show());
  DocsWindow.on('closed', () => { DocsWindow = null; });
  // F1 closes the documentation again
  DocsWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F1') {
      event.preventDefault();
      if (DocsWindow && !DocsWindow.isDestroyed()) DocsWindow.close();
    }
  });
}

function toggleDocs() {
  if (DocsWindow && !DocsWindow.isDestroyed() && DocsWindow.isVisible()) {
    DocsWindow.close();
    return;
  }
  openDocs();
}

ipcMain.on('openDocs', (event, anchor) => { openDocs(anchor || null); });

// ---------- licenses window ----------
var LicensesWindow = null;
function openLicensesWindow() {
  if (LicensesWindow && !LicensesWindow.isDestroyed()) {
    LicensesWindow.focus();
    return;
  }
  LicensesWindow = new BrowserWindow({
    width: 900,
    height: 800,
    minWidth: 700,
    minHeight: 500,
    backgroundColor: '#1f1f1f',
    show: false,
    resizable: true,
    frame: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#111111',
      symbolColor: '#bdbdbd',
      height: 30
    },
    webPreferences: {
      devTools: true,
      nodeIntegration: true,
      contextIsolation: false
    }
  });
  LicensesWindow.loadFile(path.join(__dirname, 'MODULES/WINDOWS/Licenses/index.html'));
  LicensesWindow.once('ready-to-show', () => LicensesWindow.show());
  LicensesWindow.on('closed', () => { LicensesWindow = null; });
}
ipcMain.on('openLicenses', () => { openLicensesWindow(); });

// ---------- custom window workspaces (saved GoldenLayout arrangements) ----------
const workspacesFile = () => path.join(app.getPath('userData'), 'workspaces.json');
function readWorkspaces() {
  try { const a = JSON.parse(fs.readFileSync(workspacesFile(), 'utf8')); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function writeWorkspaces(list) {
  try { fs.writeFileSync(workspacesFile(), JSON.stringify(list)); } catch (e) { }
}
ipcMain.handle('getWorkspaces', () => readWorkspaces());
ipcMain.handle('saveWorkspace', (event, name, layout) => {
  const n = String(name || '').trim();
  if (!n || !layout) return readWorkspaces();
  const list = readWorkspaces().filter(w => w && w.name !== n);
  list.push({ name: n, layout: layout });
  list.sort((a, b) => a.name.localeCompare(b.name));
  writeWorkspaces(list);
  return list;
});
ipcMain.handle('deleteWorkspace', (event, name) => {
  const list = readWorkspaces().filter(w => w && w.name !== name);
  writeWorkspaces(list);
  return list;
});

// ---------- start screen ----------
var StartScreen = null;
var allowStartScreen = true;

const startSettingsFile = () => path.join(app.getPath('userData'), 'startScreen.json');
const recentFile = () => path.join(app.getPath('userData'), 'recentProjects.json');

function readStartSettings() {
  try { return JSON.parse(fs.readFileSync(startSettingsFile(), 'utf8')) || {}; } catch (e) { return {}; }
}
function writeStartSettings(o) {
  try { fs.writeFileSync(startSettingsFile(), JSON.stringify(o)); } catch (e) { }
}
function readRecent() {
  try { const a = JSON.parse(fs.readFileSync(recentFile(), 'utf8')); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function writeRecent(list) {
  try { fs.writeFileSync(recentFile(), JSON.stringify(list)); } catch (e) { }
}
function addRecent(name, filePath) {
  if (!filePath) return;
  let list = readRecent().filter(p => p && p.path !== filePath);
  list.unshift({ name: name || path.basename(filePath), path: filePath });
  list = list.slice(0, 20);
  writeRecent(list);
  if (StartScreen && !StartScreen.isDestroyed()) StartScreen.webContents.send('recentProjects', list);
}

function createStartScreen() {
  const st = readStartSettings();
  allowStartScreen = st.allow !== false;

  StartScreen = new BrowserWindow({
    width: 850,
    height: 600,
    minWidth: 600,
    minHeight: 400,
    maxWidth: 900,
    maxHeight: 700,
    icon: path.join(__dirname, 'IMG/Icon/icon.ico'),
    backgroundColor: '#1f1f1f',
    frame: false,
    show: false,
    resizable: true,
    skipTaskbar: true,
    sandbox: false,
    webPreferences: {
      devTools: true,
      nodeIntegration: true,
      contextIsolation: false
    }
  });
  StartScreen.loadFile(path.join(__dirname, 'MODULES/WINDOWS/StartScreen/index.html'));
  StartScreen.on('close', (event) => {
    event.preventDefault();
    StartScreen.hide();
  });
  if (allowStartScreen) {
    StartScreen.once('ready-to-show', () => { StartScreen.show(); StartScreen.center(); });
  }
}

ipcMain.on('startScreen', () => {
  if (!StartScreen || StartScreen.isDestroyed()) return;
  StartScreen.show();
  StartScreen.center();
  StartScreen.focus();
});
ipcMain.on('hideStartScreen', () => {
  if (StartScreen && !StartScreen.isDestroyed()) StartScreen.hide();
});
ipcMain.on('allowStartScreen', (event, allow) => {
  allowStartScreen = !!allow;
  writeStartSettings({ allow: allowStartScreen });
});
ipcMain.handle('getStartScreenSettings', () => ({ allow: allowStartScreen }));
ipcMain.handle('getRecentProjects', () => readRecent());
ipcMain.handle('clearRecentProjects', () => { writeRecent([]); return []; });
ipcMain.on('startScreenNew', () => {
  if (StartScreen && !StartScreen.isDestroyed()) StartScreen.hide();
  newLoad();
});
ipcMain.on('startScreenOpen', () => {
  if (StartScreen && !StartScreen.isDestroyed()) StartScreen.hide();
  openFile();
});
ipcMain.on('openRecentFolder', (event, filePath) => {
  if (!filePath) return;
  if (fs.existsSync(filePath)) shell.showItemInFolder(filePath);
  else shell.openPath(path.dirname(filePath));
});
ipcMain.on('openRecentProject', async (event, filePath) => {
  await openProjectFromOutside(filePath);
});

// a .qproj dropped onto the app window (renderer: MODULES/_NodeJs/FileDrop.js)
ipcMain.on('openDroppedProject', (event, filePath) => {
  openProjectFromOutside(filePath);
});

// ---------- MCP endpoint (local HTTP JSON-RPC for MODULES/mcp/qplug-mcp.js) ----------
const mcpState = { server: null, port: 0, token: '' };
const mcpInfoFile = () => path.join(app.getPath('userData'), 'mcp.json');

function mcpWriteInfo() {
  try {
    fs.writeFileSync(mcpInfoFile(), JSON.stringify({
      app: 'QPlug Designer', port: mcpState.port, token: mcpState.token, pid: process.pid
    }, null, 2));
  } catch (e) { console.error('MCP info:', e); }
}

function mcpRemoveInfo() {
  try { fs.unlinkSync(mcpInfoFile()); } catch (e) { }
}

async function mcpEval(expr) {
  const raw = await execJS('JSON.stringify(' + expr + ')');
  return raw ? JSON.parse(raw) : null;
}

let luaparse = null;
try { luaparse = require('luaparse'); } catch (e) { console.warn('luaparse not available:', e.message); }

function mcpCheckLua(lua) {
  if (!luaparse) return { ok: true, skipped: 'luaparse not installed' };
  try {
    luaparse.parse(lua, { luaVersion: '5.3' });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e.message || e), line: e.line || null, column: e.column || null };
  }
}

async function mcpExport(params) {
  const outPath = params.path;
  if (!outPath) throw new Error('path required');
  const lua = await execJS('getExportLua()');
  if (!lua) throw new Error('no Lua code generated');
  if (params.encrypted) {
    const res = await encryptPluginLua(lua, outPath, params.mode || 'CoreAndEmulate');
    if (!res.ok) throw new Error(res.error || 'encryption failed');
    return { ok: true, path: outPath, encrypted: true, bytes: fs.statSync(outPath).size };
  }
  fs.writeFileSync(outPath, lua, 'utf8');
  return { ok: true, path: outPath, encrypted: false, bytes: Buffer.byteLength(lua, 'utf8') };
}

async function mcpScreenshot(params) {
  let rect;
  if (!params.full) {
    const raw = await execJS(`(() => {
      const mw = document.getElementById('MainWindow');
      const off = mw.getBoundingClientRect();
      const f = mw.contentDocument.getElementById('GraficEditor');
      const r = f.getBoundingClientRect();
      return JSON.stringify({ x: Math.round(off.x + r.x), y: Math.round(off.y + r.y), width: Math.round(r.width), height: Math.round(r.height) });
    })()`);
    const r = JSON.parse(raw);
    if (r.width > 0 && r.height > 0) rect = r;
  }
  const img = await mainWindow.webContents.capturePage(rect);
  const size = img.getSize();
  return { mime: 'image/png', base64: img.toPNG().toString('base64'), width: size.width, height: size.height };
}

async function mcpOpen(params) {
  const p = params.path;
  if (!p) throw new Error('path required');
  if (!fs.existsSync(p)) throw new Error('file not found: ' + p);
  const data = fs.readFileSync(p, 'utf8');
  let project;
  try { project = JSON.parse(data); } catch (e) { throw new Error('invalid project file: ' + e.message); }
  await execJS('setProject(' + JSON.stringify(JSON.stringify(project)) + ')');
  savedFilePath = p;
  fileName = path.basename(p);
  hasSaved = true;
  await nameTitleWindow(p);
  addRecent(fileName, savedFilePath);
  return { ok: true, path: p, name: fileName };
}

async function mcpSave(params) {
  const p = params.path || savedFilePath;
  if (!p) throw new Error('path required');
  const json = await execJS('JSON.stringify(getProject())');
  fs.writeFileSync(p, json, 'utf8');
  savedFilePath = p;
  fileName = path.basename(p);
  hasSaved = true;
  await nameTitleWindow(p);
  addRecent(fileName, savedFilePath);
  return { ok: true, path: p, bytes: Buffer.byteLength(json, 'utf8') };
}

async function mcpDispatch(method, params) {
  switch (method) {
    case 'ping':
      return { app: 'QPlug Designer', port: mcpState.port, project: await mcpEval('({ name: Project.info.Name, dirty: projectTouched })') };
    case 'get_state': return await mcpEval('McpApi.getState()');
    case 'apply': return await mcpEval('McpApi.apply(' + JSON.stringify(params.ops || []) + ')');
    case 'catalog': return await mcpEval('McpApi.catalog(' + JSON.stringify(params || {}) + ')');
    case 'validate': {
      const lua = await execJS('getExportLua()');
      const syntax = mcpCheckLua(lua);
      const issues = await mcpEval('McpApi.validate()');
      const hasErrors = issues.some(i => i.level === 'error');
      return { ok: syntax.ok && !hasErrors, syntax: syntax, issues: issues };
    }
    case 'export': return await mcpExport(params);
    case 'screenshot': return await mcpScreenshot(params);
    case 'open': return await mcpOpen(params);
    case 'save': return await mcpSave(params);
    default: throw new Error('unknown method: ' + method);
  }
}

function startMcpServer() {
  try {
    mcpState.token = crypto.randomBytes(24).toString('hex');
    mcpState.server = http.createServer((req, res) => {
      const send = (code, obj) => {
        res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(obj));
      };
      if (req.method !== 'POST' || req.url !== '/rpc') return send(404, { ok: false, error: 'not found' });
      if (req.headers['x-qplug-token'] !== mcpState.token) return send(401, { ok: false, error: 'unauthorized' });
      let body = '';
      req.on('data', c => { body += c; if (body.length > 32 * 1024 * 1024) req.destroy(); });
      req.on('end', async () => {
        let msg;
        try { msg = JSON.parse(body || '{}'); } catch (e) { return send(400, { ok: false, error: 'invalid json' }); }
        try {
          const result = await mcpDispatch(msg.method, msg.params || {});
          send(200, { ok: true, result: result });
        } catch (e) {
          send(200, { ok: false, error: String((e && e.message) || e) });
        }
      });
    });
    mcpState.server.on('error', (e) => console.error('MCP server error:', e));
    mcpState.server.listen(0, '127.0.0.1', () => {
      mcpState.port = mcpState.server.address().port;
      mcpWriteInfo();
      console.log('MCP endpoint listening on 127.0.0.1:' + mcpState.port);
    });
  } catch (e) {
    console.error('MCP server start failed:', e);
  }
}

// Single instance: a second launch (e.g. a .qproj dropped on the exe while QPlug Designer is
// already running) hands its command line over to the running window instead of opening a
// second app.
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', (event, argv) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
    const f = projectFileFromArgv(argv);
    if (f) openProjectFromOutside(f);
  });

  app.whenReady().then(() => {
    // no spell checker -> no red wavy underlines in any text field (all windows share this session)
    try { session.defaultSession.setSpellCheckerEnabled(false); } catch (e) { }
    buildMenu();
    createWindow();
    execJS('void 0;').catch(() => { });
    // the renderer notifies once its shell is up -> attach close guard
    ipcMain.on('renderer-ready', () => { });
    setTimeout(() => { createStartScreen(); }, 700);
    startMcpServer();

    // QPlug Designer was started with a .qproj (dropped on the exe / shortcut, "Open with", command line)
    const startupProject = projectFileFromArgv(process.argv);
    if (startupProject && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.once('did-finish-load', () => {
        setTimeout(() => { openProjectFromOutside(startupProject); }, 350);
      });
    }
  });
}

app.on('will-quit', () => { mcpRemoveInfo(); });

app.on('window-all-closed', () => {
  app.quit();
});
