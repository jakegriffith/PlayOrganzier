const { contextBridge, ipcRenderer } = require('electron')

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Play operations
  getPlays: () => ipcRenderer.invoke('db:getPlays'),
  addPlay: (play) => ipcRenderer.invoke('db:addPlay', play),
  updatePlay: (play) => ipcRenderer.invoke('db:updatePlay', play),
  deletePlay: (id) => ipcRenderer.invoke('db:deletePlay', id),
  
  // Custom tag operations
  getCustomTags: () => ipcRenderer.invoke('db:getCustomTags'),
  addCustomTag: (tag) => ipcRenderer.invoke('db:addCustomTag', tag),
  updateCustomTag: (oldName, newTag) => ipcRenderer.invoke('db:updateCustomTag', oldName, newTag),
  deleteCustomTag: (tagName) => ipcRenderer.invoke('db:deleteCustomTag', tagName),
  
  // Settings operations
  getSetting: (key) => ipcRenderer.invoke('db:getSetting', key),
  setSetting: (key, value) => ipcRenderer.invoke('db:setSetting', key, value),
  
  // Check if running in Electron
  isElectron: true
})
