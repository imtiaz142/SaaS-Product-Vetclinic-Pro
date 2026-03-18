import { IpcMain } from 'electron';

const API = 'http://localhost:8787/api/clients';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function registerClientHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('clients:list', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/${toQuery(params)}`);
    if (!res.ok) throw new Error(`clients:list failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('clients:get', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`);
    if (!res.ok) throw new Error(`clients:get failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('clients:create', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`clients:create failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('clients:update', async (_e, id: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`clients:update failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('clients:delete', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`clients:delete failed: ${res.status}`);
    return { ok: true };
  });
}
