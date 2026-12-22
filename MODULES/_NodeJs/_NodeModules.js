// _NodeModules.js – makes node/electron available in the shell window
// (iframes inherit nodeIntegration; helpers below expose the globals for the iframes)
const electron = require('electron');
const fs = require('fs');
const path = require('path');

var ipcRenderer = electron.ipcRenderer;
window.ipcRenderer = ipcRenderer;
window.node_fs = fs;
window.node_path = path;
