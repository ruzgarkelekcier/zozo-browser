const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('browser', {
  newTab: (url) => ipcRenderer.send('tab:new', url),
  closeTab: (id) => ipcRenderer.send('tab:close', id),
  switchTab: (id) => ipcRenderer.send('tab:switch', id),
  go: (input) => ipcRenderer.send('nav:go', input),
  back: () => ipcRenderer.send('nav:back'),
  forward: () => ipcRenderer.send('nav:forward'),
  reload: () => ipcRenderer.send('nav:reload'),
  stop: () => ipcRenderer.send('nav:stop'),
  home: () => ipcRenderer.send('nav:home'),
  zoom: (dir) => ipcRenderer.send('zoom', dir),
  findStart: (text, forward) => ipcRenderer.send('find:start', text, forward),
  findNext: (text, forward) => ipcRenderer.send('find:next', text, forward),
  findStop: () => ipcRenderer.send('find:stop'),
  onTabsUpdate: (cb) => ipcRenderer.on('tabs:update', (_e, d) => cb(d)),
  onFindResult: (cb) => ipcRenderer.on('find:result', (_e, d) => cb(d)),
});
