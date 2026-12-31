const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('maraDesktop', {
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    node: process.versions.node
  }
});
