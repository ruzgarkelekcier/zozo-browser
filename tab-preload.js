// Sadece kendi iç sayfalarımıza (start.html) güvenli navigasyon köprüsü verir.
const { contextBridge, ipcRenderer } = require('electron');
try {
  const internal =
    location.protocol === 'file:' && /start\.html$/.test(location.pathname);
  if (internal) {
    contextBridge.exposeInMainWorld('gx', {
      go: (u) => ipcRenderer.send('nav:go', u),
      newTab: (u) => ipcRenderer.send('tab:new', u),
    });
  }
} catch (e) {}
