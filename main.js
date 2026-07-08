const {
  app,
  BrowserWindow,
  WebContentsView,
  ipcMain,
  Menu,
} = require('electron');
const path = require('path');

// Chrome (arayüz) ölçüleri
const TOP_HEIGHT = 84;   // sekme şeridi (38) + araç çubuğu (46)
const SIDEBAR = 56;      // sol GX kenar çubuğu
const START_PAGE = 'file://' + path.join(__dirname, 'ui', 'start.html').replace(/\\/g, '/');

let win = null;
const tabs = new Map(); // id -> tab
let activeTabId = null;
let nextTabId = 1;

function createWindow() {
  win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 760,
    minHeight: 480,
    frame: true,
    backgroundColor: '#14060b',
    title: 'Zozo Browser',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'ui', 'chrome.html'));

  const relayout = () => layoutActiveView();
  win.on('resize', relayout);
  win.on('maximize', () => setTimeout(relayout, 40));
  win.on('unmaximize', () => setTimeout(relayout, 40));

  win.webContents.on('did-finish-load', () => createTab(START_PAGE));
}

function contentBounds() {
  const [w, h] = win.getContentSize();
  return {
    x: SIDEBAR,
    y: TOP_HEIGHT,
    width: Math.max(0, w - SIDEBAR),
    height: Math.max(0, h - TOP_HEIGHT),
  };
}

function layoutActiveView() {
  const tab = activeTabId && tabs.get(activeTabId);
  if (tab) tab.view.setBounds(contentBounds());
}

function sendState() {
  if (!win || win.isDestroyed()) return;
  const list = [];
  for (const [id, t] of tabs) {
    list.push({ id, title: t.title || 'Yeni sekme', url: displayUrl(t.url), isLoading: t.isLoading });
  }
  const a = activeTabId ? tabs.get(activeTabId) : null;
  win.webContents.send('tabs:update', {
    tabs: list,
    activeTabId,
    active: a ? {
      url: displayUrl(a.url),
      title: a.title,
      canGoBack: a.canGoBack,
      canGoForward: a.canGoForward,
      isLoading: a.isLoading,
      zoom: a.zoom,
      isStart: isStartPage(a.url),
    } : null,
  });
}

function isStartPage(u) { return (u || '').startsWith('file://') && u.includes('start.html'); }
function displayUrl(u) { return isStartPage(u) ? '' : (u || ''); }

function normalizeInput(input) {
  const text = (input || '').trim();
  if (!text) return START_PAGE;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(text)) return text;
  if (/^(about:|file:|chrome:|data:)/.test(text)) return text;
  const looksLikeDomain =
    /^localhost(:\d+)?(\/.*)?$/.test(text) ||
    /^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/.*)?$/.test(text) ||
    (/^[^\s]+\.[^\s]{2,}([\/?#].*)?$/.test(text) && !text.includes(' '));
  if (looksLikeDomain) return 'https://' + text;
  return 'https://www.google.com/search?q=' + encodeURIComponent(text);
}

function createTab(url) {
  const id = nextTabId++;
  const view = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'ui', 'tab-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const tab = {
    view, url: url || START_PAGE, title: 'Yeni sekme',
    canGoBack: false, canGoForward: false, isLoading: true, zoom: 1,
  };
  tabs.set(id, tab);

  const wc = view.webContents;
  const nav = wc.navigationHistory;
  const canBack = () => nav ? nav.canGoBack() : wc.canGoBack();
  const canForward = () => nav ? nav.canGoForward() : wc.canGoForward();

  const refresh = () => {
    tab.url = wc.getURL();
    tab.title = wc.getTitle();
    tab.canGoBack = canBack();
    tab.canGoForward = canForward();
    sendState();
  };

  wc.on('did-start-loading', () => { tab.isLoading = true; sendState(); });
  wc.on('did-stop-loading', () => { tab.isLoading = false; refresh(); });
  wc.on('page-title-updated', (_e, t) => { tab.title = t; sendState(); });
  wc.on('did-navigate', refresh);
  wc.on('did-navigate-in-page', refresh);
  wc.on('found-in-page', (_e, res) => {
    win.webContents.send('find:result', { active: res.activeMatchOrdinal, total: res.matches });
  });
  wc.setWindowOpenHandler(({ url }) => { createTab(url); return { action: 'deny' }; });

  win.contentView.addChildView(view);
  switchTab(id);
  wc.loadURL(tab.url);
  sendState();
  return id;
}

function switchTab(id) {
  if (!tabs.has(id)) return;
  for (const [tid, t] of tabs) {
    if (tid !== id) t.view.setBounds({ x: 0, y: 0, width: 0, height: 0 });
  }
  activeTabId = id;
  const tab = tabs.get(id);
  win.contentView.removeChildView(tab.view);
  win.contentView.addChildView(tab.view);
  layoutActiveView();
  sendState();
}

function closeTab(id) {
  const tab = tabs.get(id);
  if (!tab) return;
  win.contentView.removeChildView(tab.view);
  try { tab.view.webContents.close(); } catch (e) {}
  tabs.delete(id);
  if (activeTabId === id) {
    const rest = [...tabs.keys()];
    if (rest.length) switchTab(rest[rest.length - 1]);
    else { activeTabId = null; createTab(START_PAGE); }
  }
  sendState();
}

function activeWC() {
  const t = activeTabId && tabs.get(activeTabId);
  return t ? t.view.webContents : null;
}

// ---- IPC ----
ipcMain.on('tab:new', (_e, url) => createTab(url ? normalizeInput(url) : START_PAGE));
ipcMain.on('tab:close', (_e, id) => closeTab(id));
ipcMain.on('tab:switch', (_e, id) => switchTab(id));

ipcMain.on('nav:go', (_e, input) => { const wc = activeWC(); if (wc) wc.loadURL(normalizeInput(input)); });
ipcMain.on('nav:back', () => {
  const t = activeTabId && tabs.get(activeTabId); if (!t) return;
  const wc = t.view.webContents, nh = wc.navigationHistory;
  if (nh) { if (nh.canGoBack()) nh.goBack(); } else if (wc.canGoBack()) wc.goBack();
});
ipcMain.on('nav:forward', () => {
  const t = activeTabId && tabs.get(activeTabId); if (!t) return;
  const wc = t.view.webContents, nh = wc.navigationHistory;
  if (nh) { if (nh.canGoForward()) nh.goForward(); } else if (wc.canGoForward()) wc.goForward();
});
ipcMain.on('nav:reload', () => { const wc = activeWC(); if (wc) wc.reload(); });
ipcMain.on('nav:stop', () => { const wc = activeWC(); if (wc) wc.stop(); });
ipcMain.on('nav:home', () => { const wc = activeWC(); if (wc) wc.loadURL(START_PAGE); });

// Yakınlaştırma
ipcMain.on('zoom', (_e, dir) => {
  const t = activeTabId && tabs.get(activeTabId); if (!t) return;
  if (dir === 'in') t.zoom = Math.min(3, t.zoom + 0.1);
  else if (dir === 'out') t.zoom = Math.max(0.4, t.zoom - 0.1);
  else t.zoom = 1;
  t.view.webContents.setZoomFactor(t.zoom);
  sendState();
});

// Sayfada bul
ipcMain.on('find:start', (_e, text, forward) => {
  const wc = activeWC(); if (!wc) return;
  if (!text) { wc.stopFindInPage('clearSelection'); return; }
  wc.findInPage(text, { forward: forward !== false, findNext: false });
});
ipcMain.on('find:next', (_e, text, forward) => {
  const wc = activeWC(); if (wc && text) wc.findInPage(text, { forward, findNext: true });
});
ipcMain.on('find:stop', () => { const wc = activeWC(); if (wc) wc.stopFindInPage('clearSelection'); });

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
