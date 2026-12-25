'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('forjaNative', {
  saveJar: (name, bytes) => ipcRenderer.invoke('guardar-jar', name, bytes),
  installJar: (name, bytes) => ipcRenderer.invoke('instalar-jar', name, bytes),
  openMods: () => ipcRenderer.invoke('abrir-mods')
});
