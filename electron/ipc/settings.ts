import { IpcMain, dialog, BrowserWindow } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

const API = 'http://localhost:8787/api/settings';

export function registerSettingsHandlers(ipcMain: IpcMain): void {
  // Get settings
  ipcMain.handle('settings:get', async () => {
    const res = await fetch(API);
    if (!res.ok) throw new Error(`settings:get failed: ${res.status}`);
    return res.json();
  });

  // Update settings
  ipcMain.handle('settings:update', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(API, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`settings:update failed: ${res.status}`);
    return res.json();
  });

  // Upload logo
  ipcMain.handle('settings:uploadLogo', async (_e, filePath: string) => {
    const fileBuffer = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    const blob = new Blob([fileBuffer]);

    const formData = new FormData();
    formData.append('file', blob, fileName);

    const res = await fetch(`${API}/logo`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error(`settings:uploadLogo failed: ${res.status}`);
    return res.json();
  });

  // Backup database — downloads the DB file and saves via dialog
  ipcMain.handle('settings:backup', async () => {
    const res = await fetch(`${API}/backup`, { method: 'POST' });
    if (!res.ok) throw new Error(`settings:backup failed: ${res.status}`);

    const win = BrowserWindow.getFocusedWindow();
    if (!win) throw new Error('No focused window');

    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      defaultPath: 'vetclinic_backup.db',
      filters: [
        { name: 'Database Files', extensions: ['db'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });

    if (canceled || !filePath) return { saved: false };

    const buffer = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(filePath, buffer);
    return { saved: true, path: filePath };
  });

  // Restore database — uploads a DB file from the local filesystem
  ipcMain.handle('settings:restore', async (_e, filePath: string) => {
    const fileBuffer = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    const blob = new Blob([fileBuffer]);

    const formData = new FormData();
    formData.append('file', blob, fileName);

    const res = await fetch(`${API}/restore`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error(`settings:restore failed: ${res.status}`);
    return res.json();
  });
}
