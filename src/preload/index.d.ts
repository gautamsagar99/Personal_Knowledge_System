import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      selectVaultFolder: () => Promise<string | null>
      initializeVault: (folderPath: string) => Promise<{ success: boolean; error?: string }>
      writeFile: (args: { folderPath: string; subDir: string; fileName: string; content: any }) => Promise<{ success: boolean; error?: string }>
      readDir: (args: { folderPath: string; subDir: string }) => Promise<{ success: boolean; data?: any[]; error?: string }>
      deleteFile: (args: { folderPath: string; subDir: string; fileName: string }) => Promise<{ success: boolean; error?: string }>
      pickAttachment: () => Promise<string | null>
      copyAttachment: (args: { sourcePath: string; vaultPath: string }) => Promise<{ success: boolean; fileName?: string; error?: string }>
      getConfig: () => Promise<any>
      setConfig: (args: any) => Promise<{ success: boolean; error?: string }>
    }
  }
}
