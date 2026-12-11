const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('seakrDesktop', Object.freeze({
  getInfo: () => ipcRenderer.invoke('seakr-desktop:info'),
  setAppIcon: (iconId) => ipcRenderer.invoke('seakr-app:set-icon', String(iconId)),
  reconstructScan: () => ipcRenderer.invoke('seakr-scan:reconstruct'),
  onScanProgress: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('seakr-scan:progress', listener);
    return () => ipcRenderer.removeListener('seakr-scan:progress', listener);
  },
  requestPermission: () => ipcRenderer.invoke('seakr-desktop:permission'),
  move: (x, y) => ipcRenderer.send('seakr-desktop:move', { x, y }),
  button: (down) => ipcRenderer.send('seakr-desktop:button', !!down),
  scroll: (delta) => ipcRenderer.send('seakr-desktop:scroll', Number(delta)),
  key: (key) => ipcRenderer.invoke('seakr-desktop:key', String(key)),
  chooseApp: () => ipcRenderer.invoke('seakr-desktop:choose-app'),
  installLanguageServer: (language) => ipcRenderer.invoke('seakr-lsp:install', String(language)),
  syncLanguageWorkspace: (payload) => ipcRenderer.invoke('seakr-lsp:sync-files', payload),
  startLanguageServer: (payload) => ipcRenderer.invoke('seakr-lsp:start', payload),
  stopLanguageServer: (sessionId) => ipcRenderer.invoke('seakr-lsp:stop', String(sessionId || '')),
  runTerminalCommand: (payload) => ipcRenderer.invoke('seakr-terminal:run', payload),
  runGitAction: (payload) => ipcRenderer.invoke('seakr-git:run', payload),
  runtimeCatalog: () => ipcRenderer.invoke('seakr-runtime:catalog'),
  runtimeStatus: () => ipcRenderer.invoke('seakr-runtime:status'),
  installRuntime: (id, version) => ipcRenderer.invoke('seakr-runtime:install', { id:String(id), version:version == null ? '' : String(version) }),
  runLocalCode: (payload) => ipcRenderer.invoke('seakr-runtime:run', payload),
  stopLocalCode: (runId) => ipcRenderer.invoke('seakr-runtime:stop', String(runId || '')),
  onRuntimeEvent: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('seakr-runtime:event', listener);
    return () => ipcRenderer.removeListener('seakr-runtime:event', listener);
  }
}));
