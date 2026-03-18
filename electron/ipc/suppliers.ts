import { IpcMain } from 'electron';

const API = 'http://localhost:8787/api/suppliers';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function registerSupplierHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('suppliers:list', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}${toQuery(params)}`);
    if (!res.ok) throw new Error(`suppliers:list failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('suppliers:get', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`);
    if (!res.ok) throw new Error(`suppliers:get failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('suppliers:create', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`suppliers:create failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('suppliers:update', async (_e, id: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`suppliers:update failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('suppliers:delete', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`suppliers:delete failed: ${res.status}`);
    return { ok: true };
  });
}
