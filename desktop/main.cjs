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

function showQuickSwitcher(win) {
  const entries = modules.map(([label, target, accelerator]) => ({ label, target }));
  const payload = JSON.stringify(entries);
  return win.webContents.executeJavaScript(`(() => {
    const old = document.getElementById('seakr-quick-switcher');
    if (old) { old.remove(); return; }
    const items = ${payload};
    const overlay = document.createElement('div');
    overlay.id = 'seakr-quick-switcher';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#020812b8;backdrop-filter:blur(8px);display:grid;place-items:start center;padding:12vh 18px 18px';
    const panel = document.createElement('section');
    panel.style.cssText = 'width:min(620px,96vw);max-height:70vh;overflow:hidden;background:#08182b;border:1px solid #3676a7;border-radius:16px;box-shadow:0 24px 80px #000b;padding:12px;color:#eaf6ff;font:14px system-ui';
    const input = document.createElement('input');
    input.placeholder = 'Modul keresése…';
    input.setAttribute('aria-label','Modul keresése');
    input.style.cssText = 'width:100%;padding:13px;border-radius:10px;border:1px solid #3676a7;background:#020b16;color:white;font:inherit;outline:none';
    const list = document.createElement('div');
    list.style.cssText = 'display:grid;gap:5px;overflow:auto;max-height:54vh;margin-top:9px';
    function render() {
      list.replaceChildren();
      const q = input.value.toLocaleLowerCase('hu');
      const found = items.filter(x => x.label.toLocaleLowerCase('hu').includes(q));
      found.forEach(x => {
        const b = document.createElement('button');
        b.textContent = x.label;
        b.style.cssText = 'padding:11px;text-align:left;border:1px solid #244c70;border-radius:9px;background:#0b223b;color:#eaf6ff;cursor:pointer;font:inherit';
        b.onclick = () => { location.href = new URL(x.target, location.href).href; };
        list.append(b);
      });
      if (!found.length) { const empty=document.createElement('p');empty.textContent='Nincs találat';empty.style.color='#9bb6d1';list.append(empty); }
    }
    input.addEventListener('input',render);
    overlay.addEventListener('pointerdown',e=>{if(e.target===overlay)overlay.remove()});
    overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){overlay.remove();return}if(e.key==='Enter'){const first=list.querySelector('button');if(first)first.click()}});
    panel.append(input,list);overlay.append(panel);document.body.append(overlay);render();input.focus();
  })()`);
}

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
    { label: 'Gyors modulváltó', accelerator: 'CommandOrControl+K', click: () => showQuickSwitcher(win) },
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
