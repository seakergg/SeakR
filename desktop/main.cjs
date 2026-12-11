const { app, BrowserWindow, shell, Menu, ipcMain, dialog, screen, nativeImage } = require('electron');
const { DesktopRuntimeManager } = require('./runtime-manager.cjs');
const { DesktopLspManager } = require('./lsp-manager.cjs');
let runtimeManager = null, lspManager = null;
const path = require('node:path');
const fs = require('node:fs');
const { fileURLToPath } = require('node:url');
const { isTrustedAppSender } = require('./security.cjs');
const vm = require('node:vm');
let desktopNative = null;
try { desktopNative = require('../build/Release/desktop_control.node'); } catch (error) { console.warn('Native desktop control unavailable:', error.message); }

function trustedDesktopSender(event) {
  return isTrustedAppSender(event, path.join(app.getAppPath(), 'site'));
}
function registerDesktopControl() {
  runtimeManager ||= new DesktopRuntimeManager(app.getPath('userData'));
  lspManager ||= new DesktopLspManager(app.getPath('userData'));
  ipcMain.handle('seakr-lsp:install', async (event, language) => {
    if (!trustedDesktopSender(event) || typeof language !== 'string') throw new Error('Invalid language server request.');
    return lspManager.install(language, BrowserWindow.fromWebContents(event.sender));
  });
  ipcMain.handle('seakr-lsp:sync-files', async (event, payload) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted language server caller.');
    return lspManager.syncWorkspace(payload?.projectId, payload?.files);
  });
  ipcMain.handle('seakr-lsp:start', async (event, payload) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted language server caller.');
    return lspManager.start(payload?.language, payload?.projectId, payload?.filePath, BrowserWindow.fromWebContents(event.sender));
  });
  ipcMain.handle('seakr-lsp:stop', (event, sessionId) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted language server caller.');
    return lspManager.stop(sessionId);
  });
  ipcMain.handle('seakr-terminal:run', async (event, payload) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted terminal caller.');
    const projectId=String(payload?.projectId||''),command=String(payload?.command||'').trim();
    if (!/^[a-z0-9_-]{1,80}$/i.test(projectId)) throw new Error('Érvénytelen projektazonosító.');
    if (!command || command.length>2000 || /[\0]/.test(command)) throw new Error('A parancs üres vagy túl hosszú.');
    const cwd=path.join(app.getPath('userData'),'seakr-workspaces',projectId);
    await fs.promises.mkdir(cwd,{recursive:true});
    const shell=process.platform==='win32'?'powershell.exe':(process.platform==='darwin'?'/bin/zsh':'/bin/bash');
    const args=process.platform==='win32'?['-NoLogo','-NoProfile','-NonInteractive','-Command',command]:['-lc',command];
    let result;
    try {
      const out=await require('node:util').promisify(require('node:child_process').execFile)(shell,args,{cwd,windowsHide:true,timeout:120000,maxBuffer:1024*1024,env:process.env});
      result={stdout:out.stdout||'',stderr:out.stderr||'',code:0};
    } catch(error) {
      result={stdout:error.stdout||'',stderr:(error.stderr||'')+'\n'+(error.killed?'Parancs időkorlát miatt leállítva.':error.message),code:Number.isInteger(error.code)?error.code:(error.killed?124:1)};
    }
    return {stdout:String(result.stdout).slice(-100000),stderr:String(result.stderr).slice(-100000),code:result.code,cwd};
  });
  ipcMain.handle('seakr-git:run', async (event, payload) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted Git caller.');
    const projectId=String(payload?.projectId||''),action=String(payload?.action||'status');
    if (!/^[a-z0-9_-]{1,80}$/i.test(projectId)) throw new Error('Érvénytelen projektazonosító.');
    const argsByAction={init:['init'],status:['status','--short','--branch','--','.',':(exclude).seakr-workspace-files.json'],diff:['diff','--no-ext-diff','--unified=3'],stagedDiff:['diff','--cached','--no-ext-diff','--unified=3'],log:['log','-5','--oneline','--decorate'],branch:['branch','--show-current'],branches:['branch','--list'],stage:['add','-A','--','.',':(exclude).seakr-workspace-files.json'],unstage:['restore','--staged','--','.']};
    let args=argsByAction[action];
    const message=String(payload?.message||'').trim(),branchName=String(payload?.branchName||'').trim();
    if(action==='commit'){if(!message||message.length>2000)throw new Error('A commitüzenet 1–2000 karakter lehet.');args=['commit','-m',message];}
    if(action==='createBranch'||action==='switchBranch'){
      if(!branchName||branchName.length>200||branchName.startsWith('-'))throw new Error('Érvénytelen ág név.');
      const check=await require('node:util').promisify(require('node:child_process').execFile)('git',['check-ref-format','--branch',branchName],{windowsHide:true,timeout:10000,maxBuffer:65536,env:process.env}).catch(()=>null);
      if(!check)throw new Error('A megadott ág neve érvénytelen.');
      args=action==='createBranch'?['switch','-c',branchName]:['switch',branchName];
    }
    if(!args)throw new Error('Nem támogatott Git-művelet.');
    const workspaceRoot=path.join(app.getPath('userData'),'seakr-workspaces');
    await fs.promises.mkdir(workspaceRoot,{recursive:true});
    const rootStat=await fs.promises.lstat(workspaceRoot);if(rootStat.isSymbolicLink()||!rootStat.isDirectory())throw new Error('A Workspace gyökérmappája nem biztonságos.');
    const cwd=path.join(workspaceRoot,projectId);await fs.promises.mkdir(cwd,{recursive:true});
    const projectStat=await fs.promises.lstat(cwd);if(projectStat.isSymbolicLink()||!projectStat.isDirectory())throw new Error('A projektmappa nem biztonságos.');
    try{const result=await require('node:util').promisify(require('node:child_process').execFile)('git',args,{cwd,windowsHide:true,timeout:30000,maxBuffer:1024*1024,env:process.env});return{available:true,stdout:String(result.stdout||'').slice(-100000),stderr:String(result.stderr||'').slice(-100000)}}
    catch(error){return{available:false,stdout:String(error.stdout||'').slice(-100000),stderr:String(error.stderr||error.message||'Git nem érhető el.').slice(-100000)}}
  });
  ipcMain.handle('seakr-runtime:catalog', (event) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted runtime caller.');
    return runtimeManager.catalog();
  });
  ipcMain.handle('seakr-runtime:status', async (event) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted runtime caller.');
    return runtimeManager.status(BrowserWindow.fromWebContents(event.sender));
  });
  ipcMain.handle('seakr-runtime:install', async (event, payload) => {
    if (!trustedDesktopSender(event) || !payload || typeof payload.id !== 'string') throw new Error('Invalid runtime install request.');
    return runtimeManager.install(payload.id, payload.version, BrowserWindow.fromWebContents(event.sender));
  });
  ipcMain.handle('seakr-runtime:run', async (event, payload) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted runtime caller.');
    return runtimeManager.run(payload, BrowserWindow.fromWebContents(event.sender));
  });
  ipcMain.handle('seakr-runtime:stop', (event, runId) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted runtime caller.');
    return runtimeManager.stop(runId);
  });
  ipcMain.handle('seakr-scan:reconstruct', async (event) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted 3D reconstruction caller.');
    const win = BrowserWindow.fromWebContents(event.sender);
    const input = await dialog.showOpenDialog(win, {
      title: 'Jarvis szkennelési ZIP kiválasztása',
      properties: ['openFile'],
      filters: [{ name: 'Jarvis szkennelés', extensions: ['zip'] }]
    });
    if (input.canceled || !input.filePaths[0]) return { canceled: true };
    const output = await dialog.showOpenDialog(win, {
      title: 'A kész 3D modell mentési mappája',
      properties: ['openDirectory', 'createDirectory']
    });
    if (output.canceled || !output.filePaths[0]) return { canceled: true };
    const script = app.isPackaged
      ? path.join(process.resourcesPath, 'app.asar.unpacked', 'desktop', 'scan-reconstructor.py')
      : path.join(__dirname, 'scan-reconstructor.py');
    if (!fs.existsSync(script)) throw new Error('A helyi 3D feldolgozó fájlja nem található.');
    const python = process.platform === 'win32' ? 'py' : 'python3';
    const args = process.platform === 'win32'
      ? ['-3', script, input.filePaths[0], output.filePaths[0]]
      : [script, input.filePaths[0], output.filePaths[0]];
    const { spawn } = require('node:child_process');
    return await new Promise((resolve, reject) => {
      const child = spawn(python, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '', stderr = '', settled = false;
      const finish = (error, value) => {
        if (settled) return;
        settled = true;
        if (error) reject(error); else resolve(value);
      };
      child.stdout.on('data', chunk => {
        stdout = (stdout + chunk.toString()).slice(-20000);
        for (const line of chunk.toString().split(/\r?\n/)) {
          const match = line.match(/^PROGRESS:(\d{1,3}):(.*)$/);
          if (match) event.sender.send('seakr-scan:progress', { percent: Math.min(100, Number(match[1])), message: match[2].slice(0, 240) });
        }
      });
      child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-12000); });
      child.on('error', error => finish(error));
      child.on('close', code => {
        if (code !== 0) return finish(new Error((stderr || stdout || 'A helyi 3D feldolgozás sikertelen.').slice(-5000)));
        let result;
        try { result = JSON.parse(stdout.trim().split(/\r?\n/).filter(Boolean).slice(-1)[0]); }
        catch { return finish(new Error('A feldolgozó nem adott vissza érvényes eredményt.')); }
        finish(null, result);
      });
    });
  });
  ipcMain.handle('seakr-app:set-icon', (event, iconId) => {
    if (!trustedDesktopSender(event) || typeof iconId !== 'string') throw new Error('Untrusted app icon request.');
    const icons = {
      brand: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f4fdff"/><stop offset=".48" stop-color="#83cfff"/><stop offset="1" stop-color="#2477c8"/></linearGradient><linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0d3d69"/><stop offset="1" stop-color="#041326"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect x="7" y="7" width="242" height="242" rx="48" fill="#061326" stroke="#1268a8" stroke-width="5"/><rect x="17" y="17" width="222" height="222" rx="40" fill="url(#glass)" stroke="#42cfff" stroke-opacity=".5" stroke-width="2"/><g filter="url(#glow)" stroke="#40d9ff" stroke-width="5" stroke-linejoin="round"><path d="M37 112 128 35l91 77-13 15-78-66-78 66Z" fill="url(#metal)"/><path d="M57 112v91h142v-91l-71-60Z" fill="url(#glass)" stroke="#238ed8" stroke-width="4"/><rect x="80" y="116" width="39" height="35" rx="6" fill="#13a9ed"/><rect x="137" y="116" width="39" height="35" rx="6" fill="#13a9ed"/><rect x="80" y="163" width="39" height="27" rx="6" fill="#087bc9"/><rect x="137" y="163" width="39" height="27" rx="6" fill="#087bc9"/><path d="M110 203v-27a18 18 0 0 1 36 0v27" fill="#061326" stroke="#8beaff"/></g><path d="M38 218h180" stroke="#42dfff" stroke-width="4" stroke-linecap="round" opacity=".8" filter="url(#glow)"/></svg>',
      neon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#10051b"/><path d="M64 15 112 64 64 113 16 64Z" fill="none" stroke="#ff4fd8" stroke-width="9"/><path d="M64 34 92 64 64 94 36 64Z" fill="#ff4fd8"/></svg>',
      minimal: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#102a43"/><circle cx="64" cy="64" r="37" fill="none" stroke="#72e5ff" stroke-width="9"/><circle cx="64" cy="64" r="10" fill="#eaf7ff"/></svg>',
      matrix: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#020b07"/><path d="M27 29h74v70H27z" fill="none" stroke="#39ff88" stroke-width="7"/><path d="M42 49h44M42 64h44M42 79h27" stroke="#39ff88" stroke-width="7" stroke-linecap="round"/></svg>'
    };
    const svg = icons[iconId];
    if (!svg) throw new Error('Unsupported app icon.');
    const image = nativeImage.createFromDataURL('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
    if (image.isEmpty()) throw new Error('Could not render app icon.');
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win && process.platform === 'win32') win.setIcon(image);
    if (process.platform === 'darwin' && app.dock) app.dock.setIcon(image);
    return true;
  });
  ipcMain.handle('seakr-desktop:info', (event) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted desktop-control caller.');
    const display = screen.getPrimaryDisplay();
    return { available: !!desktopNative, platform: process.platform, width: display.size.width, height: display.size.height, scaleFactor: display.scaleFactor, permissionHint: process.platform === 'darwin' ? 'macOS: engedélyezd a SeakR számára a Kisegítő lehetőségeket a Rendszerbeállításokban.' : '', permission: desktopNative?.accessibility?.() ?? false };
  });
  ipcMain.on('seakr-desktop:move', (event, point) => {
    if (!trustedDesktopSender(event) || !desktopNative || !point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    const d = screen.getPrimaryDisplay(), s = process.platform === 'win32' ? d.scaleFactor : 1;
    const x = Math.max(0, Math.min(d.size.width - 1, point.x)) + d.bounds.x;
    const y = Math.max(0, Math.min(d.size.height - 1, point.y)) + d.bounds.y;
    desktopNative.move(Math.round(x * s), Math.round(y * s));
  });
  ipcMain.on('seakr-desktop:button', (event, down) => { if (trustedDesktopSender(event) && desktopNative && typeof down === 'boolean') desktopNative.button(down); });
  ipcMain.on('seakr-desktop:scroll', (event, delta) => { if (trustedDesktopSender(event) && desktopNative && Number.isFinite(delta)) desktopNative.scroll(Math.max(-8, Math.min(8, Math.round(delta)))); });
  ipcMain.handle('seakr-desktop:permission', (event) => { if (!trustedDesktopSender(event) || !desktopNative) return false; return desktopNative.requestAccessibility?.() ?? true; });
  ipcMain.handle('seakr-desktop:key', (event, key) => {
    if (!trustedDesktopSender(event) || !desktopNative || typeof key !== 'string' || !/^(?:[A-Z]|[0-9]|ENTER|TAB|ESC|SPACE|BACKSPACE|LEFT|RIGHT|UP|DOWN)$/.test(key)) return false;
    return desktopNative.key(key);
  });
  ipcMain.handle('seakr-desktop:choose-app', async (event) => {
    if (!trustedDesktopSender(event)) throw new Error('Untrusted desktop-control caller.');
    const win = BrowserWindow.fromWebContents(event.sender);
    const filters = process.platform === 'win32' ? [{ name: 'Alkalmazások', extensions: ['exe'] }] : process.platform === 'darwin' ? [{ name: 'Alkalmazások', extensions: ['app'] }] : [];
    const result = await dialog.showOpenDialog(win, { title: 'Asztali alkalmazás kiválasztása', properties: ['openFile'], filters });
    if (result.canceled || !result.filePaths[0]) return { canceled: true };
    const error = await shell.openPath(result.filePaths[0]);
    return { canceled: false, path: result.filePaths[0], error };
  });
}


// Menu targets are relative to the site root, never to the current page.
const SITE_BASE_URL = require('url').pathToFileURL(path.join(app.getAppPath(), 'site') + path.sep).href;

const registrySandbox = { window: {} };
const registryPath = path.join(app.getAppPath(), 'site', 'modules', 'registry.js');
vm.runInNewContext(fs.readFileSync(registryPath, 'utf8'), registrySandbox, { timeout: 1000 });
const moduleManifest = Array.isArray(registrySandbox.window.SEAKR_MODULES) ? registrySandbox.window.SEAKR_MODULES : [];
const modules = moduleManifest
  .filter(module => module && module.showInDesktop !== false)
  .map(module => ({
    id: module.id,
    label: module.name,
    target: module.route || (module.path + (module.hash || '')),
    path: module.path,
    hash: module.hash || '',
    accelerator: module.accelerator || null,
    fullscreen: module.fullscreen === true
  }));

function showQuickSwitcher(win) {
  const entries = modules.map(({ label, target }) => ({ label, target }));
  const payload = JSON.stringify(entries);
  const siteBase = JSON.stringify(SITE_BASE_URL);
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
        b.onclick = () => { location.href = new URL(x.target, ${siteBase}).href; };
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
    'location.href = new URL(' + JSON.stringify(target) + ', ' + JSON.stringify(SITE_BASE_URL) + ').href'
  );
  const template = [
    { label: 'SeakR', submenu: [
      { role: 'about' },
      { role: 'quit' }
    ]},
    { label: 'Gyors modulváltó', accelerator: 'CommandOrControl+K', click: () => showQuickSwitcher(win) },
    { label: 'Modulok', submenu: modules.map(({ label, target, accelerator }) => ({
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
    icon: process.platform === 'darwin' ? undefined : path.join(__dirname, '..', 'site', 'assets', 'seakr-app-icon.png'),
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
      const css = fs.readFileSync(path.join(__dirname, '..', 'site', 'assets', 'desktop-parity.css'), 'utf8');
      await win.webContents.insertCSS(css);
    } catch (error) {
      console.error('Desktop stylesheet could not be loaded:', error);
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, rawUrl) => {
    let target;
    try { target = new URL(rawUrl); } catch { event.preventDefault(); return; }

    if (target.protocol === 'file:') {
      let requestedPath;
      try { requestedPath = path.resolve(fileURLToPath(target)); }
      catch { event.preventDefault(); return; }

      // Every in-app file navigation is resolved explicitly through loadFile.
      // This avoids Chromium trying to resolve directory-style routes or stale
      // relative paths itself inside resources/app.asar.
      const siteRoot = path.resolve(app.getAppPath(), 'site');
      const relative = path.relative(siteRoot, requestedPath);
      if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
        event.preventDefault();
        return;
      }

      let stat;
      try { stat = fs.statSync(requestedPath); } catch { stat = null; }
      let targetPath = requestedPath;
      if (stat?.isDirectory()) targetPath = path.join(requestedPath, 'index.html');
      else if (!stat?.isFile()) {
        event.preventDefault();
        console.warn('Blocked missing local SeakR route:', requestedPath);
        return;
      }

      if (!fs.existsSync(targetPath)) {
        event.preventDefault();
        console.warn('Blocked missing local SeakR page:', targetPath);
        return;
      }

      event.preventDefault();
      const modulePath = path.relative(siteRoot, targetPath).split(path.sep).join('/').toLowerCase();
      const activeModule = modules.find(module =>
        module.path.toLowerCase() === modulePath &&
        (module.hash ? module.hash.toLowerCase() === target.hash.toLowerCase() : !target.hash)
      );
      const immersiveModule = activeModule?.fullscreen === true;
      if (win.isFullScreen() !== immersiveModule) win.setFullScreen(immersiveModule);
      const query = Object.fromEntries(target.searchParams.entries());
      win.loadFile(targetPath, { query, hash: target.hash.replace(/^#/, '') });
      return;
    }

    if (target.protocol === 'https:' && target.hostname === 'seakergg.github.io' && target.pathname.startsWith('/SeakR/')) return;
    event.preventDefault();
    if (target.protocol === 'https:' || target.protocol === 'http:') shell.openExternal(target.href);
  });;
  createMenu(win);
  return win;
}

app.setAppUserModelId('hu.seak.seakr.desktop');
app.whenReady().then(() => {
  registerDesktopControl();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('before-quit', () => { try { lspManager?.stopAll(); } catch {} });
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
