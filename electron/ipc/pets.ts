import { IpcMain } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

const API = 'http://localhost:8787/api/pets';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function registerPetHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('pets:list', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/${toQuery(params)}`);
    if (!res.ok) throw new Error(`pets:list failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('pets:get', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`);
    if (!res.ok) throw new Error(`pets:get failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('pets:create', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`pets:create failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('pets:update', async (_e, id: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`pets:update failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('pets:delete', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`pets:delete failed: ${res.status}`);
    return { ok: true };
  });

  ipcMain.handle('pets:uploadPhoto', async (_e, petId: number, filePath: string) => {
    const fileBuffer = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    const blob = new Blob([fileBuffer]);

    const formData = new FormData();
    formData.append('file', blob, fileName);

    const res = await fetch(`${API}/${petId}/photo`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error(`pets:uploadPhoto failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('pets:getWeightHistory', async (_e, petId: number) => {
    const res = await fetch(`${API}/${petId}/weight-history`);
    if (!res.ok) throw new Error(`pets:getWeightHistory failed: ${res.status}`);
    return res.json();
  });
}
