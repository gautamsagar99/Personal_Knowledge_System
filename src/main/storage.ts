import { ipcMain, dialog, BrowserWindow, app } from 'electron';
import fs from 'fs/promises';
import path from 'path';

export function setupStorageHandlers() {
  ipcMain.handle('select-vault-folder', async (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return null;
    
    const { canceled, filePaths } = await dialog.showOpenDialog(window, {
      properties: ['openDirectory', 'createDirectory']
    });
    
    if (canceled || filePaths.length === 0) {
      return null;
    }
    
    return filePaths[0];
  });

  ipcMain.handle('initialize-vault', async (_, folderPath) => {
    try {
      const directories = ['notes', 'tasks', 'reminders', 'attachments', 'trash', 'metadata'];
      for (const dir of directories) {
        await fs.mkdir(path.join(folderPath, dir), { recursive: true });
      }
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('write-file', async (_, { folderPath, subDir, fileName, content }) => {
    try {
      const dirPath = path.join(folderPath, subDir);
      await fs.mkdir(dirPath, { recursive: true });
      const fullPath = path.join(dirPath, fileName);
      await fs.writeFile(fullPath, JSON.stringify(content, null, 2), 'utf-8');
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('read-dir', async (_, { folderPath, subDir }) => {
    try {
      const fullPath = path.join(folderPath, subDir);
      const files = await fs.readdir(fullPath);
      
      const jsonFiles = files.filter(f => f.endsWith('.json'));
      const items = await Promise.all(jsonFiles.map(async (f) => {
        const content = await fs.readFile(path.join(fullPath, f), 'utf-8');
        return JSON.parse(content);
      }));
      
      return { success: true, data: items };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('delete-file', async (_, { folderPath, subDir, fileName }) => {
    try {
      const fullPath = path.join(folderPath, subDir, fileName);
      await fs.unlink(fullPath);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('get-config', async () => {
    try {
      const configPath = path.join(app.getPath('userData'), 'pks-config.json');
      const data = await fs.readFile(configPath, 'utf-8');
      return JSON.parse(data);
    } catch (e) {
      return {};
    }
  });

  ipcMain.handle('set-config', async (_, configData) => {
    try {
      const configPath = path.join(app.getPath('userData'), 'pks-config.json');
      let existing = {};
      try {
        const data = await fs.readFile(configPath, 'utf-8');
        existing = JSON.parse(data);
      } catch (e) {
        // file doesn't exist yet
      }
      const newConfig = { ...existing, ...configData };
      await fs.writeFile(configPath, JSON.stringify(newConfig), 'utf-8');
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });

  ipcMain.handle('pick-attachment', async (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) return null;
    
    const { canceled, filePaths } = await dialog.showOpenDialog(window, {
      properties: ['openFile'],
      title: 'Select Attachment'
    });
    
    if (canceled || filePaths.length === 0) {
      return null;
    }
    
    return filePaths[0];
  });

  ipcMain.handle('copy-attachment', async (_, { sourcePath, vaultPath }) => {
    try {
      const fileName = path.basename(sourcePath);
      const uniqueName = `${Date.now()}-${fileName}`;
      const destPath = path.join(vaultPath, 'attachments', uniqueName);
      
      await fs.copyFile(sourcePath, destPath);
      return { success: true, fileName: uniqueName };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  });
}
