// Minimal DSH module-loader shim: client.js ends with window.__ModuleLoader__.load({...}).
window.__ModuleLoader__ = {
  load(mod) {
    window.__catPetModule = mod
  },
}
