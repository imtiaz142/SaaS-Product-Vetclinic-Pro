import { IpcMain, dialog, BrowserWindow } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

const API = 'http://localhost:8787/api/attachments';

export function registerAttachmentHandlers(ipcMain: IpcMain): void {
  // Upload attachment
  ipcMain.handle('attachments:upload', async (_e, filePath: string, meta: Record<string, unknown> = {}) => {
    const fileBuffer = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    const blob = new Blob([fileBuffer]);

    const formData = new FormData();
    formData.append('file', blob, fileName);

    if (meta.label !== undefined && meta.label !== null) {
      formData.append('label', String(meta.label));
    }
    if (meta.result_summary !== undefined && meta.result_summary !== null) {
      formData.append('result_summary', String(meta.result_summary));
    }
    if (meta.visit_record_id !== undefined && meta.visit_record_id !== null) {
      formData.append('visit_record_id', String(meta.visit_record_id));
    }
    if (meta.insurance_claim_id !== undefined && meta.insurance_claim_id !== null) {
      formData.append('insurance_claim_id', String(meta.insurance_claim_id));
    }

    const res = await fetch(`${API}/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error(`attachments:upload failed: ${res.status}`);
    return res.json();
  });

  // Download attachment — fetches from API and saves via dialog
  ipcMain.handle('attachments:download', async (_e, attachmentId: number) => {
    const res = await fetch(`${API}/${attachmentId}/download`);
    if (!res.ok) throw new Error(`attachments:download failed: ${res.status}`);

    // Extract filename from Content-Disposition header if available
    const disposition = res.headers.get('Content-Disposition');
    let defaultName = `attachment_${attachmentId}`;
    if (disposition) {
      const match = disposition.match(/filename="?(.+?)"?$/);
      if (match) defaultName = match[1];
    }

    const win = BrowserWindow.getFocusedWindow();
    if (!win) throw new Error('No focused window');

    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      defaultPath: defaultName,
      filters: [{ name: 'All Files', extensions: ['*'] }],
    });

    if (canceled || !filePath) return { saved: false };

    const buffer = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(filePath, buffer);
    return { saved: true, path: filePath };
  });

  // Delete attachment
  ipcMain.handle('attachments:delete', async (_e, attachmentId: number) => {
    const res = await fetch(`${API}/${attachmentId}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`attachments:delete failed: ${res.status}`);
    return { ok: true };
  });
}
