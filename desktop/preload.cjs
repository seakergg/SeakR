const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('seakrDesktop', Object.freeze({
  getInfo: () => ipcRenderer.invoke('seakr-desktop:info'),
  requestPermission: () => ipcRenderer.invoke('seakr-desktop:permission'),
  move: (x, y) => ipcRenderer.send('seakr-desktop:move', { x, y }),
  button: (down) => ipcRenderer.send('seakr-desktop:button', !!down),
  scroll: (delta) => ipcRenderer.send('seakr-desktop:scroll', Number(delta)),
  key: (key) => ipcRenderer.invoke('seakr-desktop:key', String(key)),
  chooseApp: () => ipcRenderer.invoke('seakr-desktop:choose-app')
}));
