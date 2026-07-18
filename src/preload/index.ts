import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  selectVaultFolder: () => ipcRenderer.invoke('select-vault-folder'),
  initializeVault: (folderPath: string) => ipcRenderer.invoke('initialize-vault', folderPath),
  writeFile: (args: any) => ipcRenderer.invoke('write-file', args),
  readDir: (args: any) => ipcRenderer.invoke('read-dir', args),
  deleteFile: (args: any) => ipcRenderer.invoke('delete-file', args),
  pickAttachment: () => ipcRenderer.invoke('pick-attachment'),
  copyAttachment: (args: any) => ipcRenderer.invoke('copy-attachment', args),
  getConfig: () => ipcRenderer.invoke('get-config'),
  setConfig: (args: any) => ipcRenderer.invoke('set-config', args),
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
