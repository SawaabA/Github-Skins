const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('skinStudio', Object.freeze({
  platform: process.platform,
  status: () => ipcRenderer.invoke('skin:status'),
  apply: (settings, media) => ipcRenderer.invoke('skin:apply', settings, media),
  restore: () => ipcRenderer.invoke('skin:restore'),
  reopen: () => ipcRenderer.invoke('skin:reopen'),
}));
