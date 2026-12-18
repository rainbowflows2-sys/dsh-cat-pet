// Bridge between the pet page and the Electron main process.
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('greenCatHost', {
  isStandalone: true,
  setIgnore: (value) => ipcRenderer.send('pet-set-ignore', value),
  quit: () => ipcRenderer.send('pet-quit'),
  log: (message) => ipcRenderer.send('pet-log', String(message)),
})
