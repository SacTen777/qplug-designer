// StartScreen (renderer) – recent projects + new/open + "show at startup"
const { ipcRenderer } = require('electron');

let recentProjects = [];
const recentList = document.getElementById('recentList');
const checkbox = document.getElementById('showStartCheckbox');

function renderRecentProjects() {
  recentList.innerHTML = '';
  if (!recentProjects.length) {
    const li = document.createElement('li');
    li.className = 'recent-empty';
    li.style.cursor = 'default';
    li.style.outline = 'none';
    li.style.background = 'transparent';
    li.textContent = 'No recent projects yet.';
    recentList.appendChild(li);
    return;
  }
  recentProjects.forEach(project => {
    const li = document.createElement('li');
    li.title = 'Double-click: open project';

    const info = document.createElement('div');
    info.className = 'file-info';

    const nameSpan = document.createElement('span');
    nameSpan.textContent = project.name;
    nameSpan.className = 'file-name';

    const pathSpan = document.createElement('span');
    pathSpan.textContent = project.path;
    pathSpan.className = 'file-path';

    info.appendChild(nameSpan);
    info.appendChild(pathSpan);

    const folderBtn = document.createElement('button');
    folderBtn.className = 'folder-btn';
    folderBtn.title = 'Open the folder that contains this project';
    folderBtn.textContent = 'Folder';
    folderBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      ipcRenderer.send('openRecentFolder', project.path);
    });

    li.appendChild(info);
    li.appendChild(folderBtn);

    li.addEventListener('dblclick', () => {
      ipcRenderer.send('openRecentProject', project.path);
    });
    recentList.appendChild(li);
  });
}

ipcRenderer.invoke('getRecentProjects').then(list => {
  recentProjects = Array.isArray(list) ? list : [];
  renderRecentProjects();
});
ipcRenderer.on('recentProjects', (event, list) => {
  recentProjects = Array.isArray(list) ? list : [];
  renderRecentProjects();
});

document.getElementById('newButton').addEventListener('click', () => {
  ipcRenderer.send('startScreenNew');
});
document.getElementById('openButton').addEventListener('click', () => {
  ipcRenderer.send('startScreenOpen');
});
document.getElementById('clearButton').addEventListener('click', () => {
  ipcRenderer.invoke('clearRecentProjects').then(list => {
    recentProjects = Array.isArray(list) ? list : [];
    renderRecentProjects();
  });
});
document.getElementById('closeButton').addEventListener('click', () => {
  ipcRenderer.send('hideStartScreen');
});

ipcRenderer.invoke('getStartScreenSettings').then(st => {
  checkbox.checked = !st || st.allow !== false;
});

checkbox.addEventListener('change', () => {
  ipcRenderer.send('allowStartScreen', checkbox.checked);
});

renderRecentProjects();

// dropping a .qproj file onto the start screen opens it
document.addEventListener('dragover', (ev) => {
  if (ev.dataTransfer && ev.dataTransfer.types && Array.prototype.indexOf.call(ev.dataTransfer.types, 'Files') >= 0) {
    ev.preventDefault();
    ev.dataTransfer.dropEffect = 'copy';
  }
});
document.addEventListener('drop', (ev) => {
  const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
  if (!f) return;
  ev.preventDefault();
  if (/\.qproj$/i.test(f.name)) ipcRenderer.send('openDroppedProject', f.path);
});
