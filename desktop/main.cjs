const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const modules = [
  ['FoodSeak', 'index.html', 'CommandOrControl+1'],
  ['Seakk', 'seakk/index.html', 'CommandOrControl+2'],
  ['Chat', 'chat/index.html', 'CommandOrControl+3'],
  ['Social', 'social/index.html', 'CommandOrControl+4'],
  ['Communities', 'communities/index.html', 'CommandOrControl+5'],
  ['Workspace', 'workspace/index.html', 'CommandOrControl+6'],
  ['Receptek', 'recipes/index.html', 'CommandOrControl+7'],
  ['Gaming', 'gaming/index.html', 'CommandOrControl+8'],
  ['SeakR AI', 'ai/index.html', 'CommandOrControl+9'],
  ['Pulse', 'pulse/index.html', null],
  ['Jarvis', 'jarvis/index.html', null],
  ['Modulközpont', 'modules/index.html', null]
];

function createMenu(win) {
  const navigate = (target) => win.webContents.executeJavaScript(
    'location.href = new URL(' + JSON.stringify(target) + ', location.href).href'
  );
  const template = [
    { label: 'SeakR', submenu: [
      { label: 'Modulközpont', click: () => navigate('modules/index.html') },
      { type: 'separator' },
      { role: 'about' },
      { role: 'quit' }
    ]},
    { label: 'Modulok', submenu: modules.map(([label, target, accelerator]) => ({
      label, ...(accelerator ? { accelerator } : {}), click: () => navigate(target)
    }))},
    { label: 'Nézet', submenu: [
      { role: 'reload', label: 'Újratöltés' },
      { role: 'forceReload', label: 'Kényszerített újratöltés' },
      { type: 'separator' },
      { role: 'resetZoom', label: 'Alapértelmezett nagyítás' },
      { role: 'zoomIn', label: 'Nagyítás' },
      { role: 'zoomOut', label: 'Kicsinyítés' },
      { type: 'separator' },
      { role: 'togglefullscreen', label: 'Teljes képernyő' },
      { role: 'toggleDevTools', label: 'Fejlesztői eszközök' }
    ]},
    { label: 'Ablak', submenu: [{ role: 'minimize', label: 'Kis méret' }, { role: 'close', label: 'Bezárás' }] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1500,
    height: 960,
    minWidth: 760,
    minHeight: 560,
    show: false,
    autoHideMenuBar: false,
    backgroundColor: '#050b16',
    title: 'SeakR',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: process.platform === 'darwin' ? { x: 14, y: 13 } : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true
    }
  });

  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, '..', 'site', 'index.html'));
  win.webContents.on('did-finish-load', async () => {
    try {
      const css = fs.readFileSync(path.join(__dirname, 'desktop.css'), 'utf8');
      await win.webContents.insertCSS(css);
    } catch (error) {
      console.error('Desktop stylesheet could not be loaded:', error);
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://') && !url.startsWith('https://seakergg.github.io/SeakR/')) {
      event.preventDefault();
      if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url);
    }
  });
  createMenu(win);
  return win;
}

app.setAppUserModelId('hu.seak.seakr.desktop');
app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
