import { IpcMain } from 'electron';

const API = 'http://localhost:8787/api/visits';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function registerVisitHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('visits:list', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/${toQuery(params)}`);
    if (!res.ok) throw new Error(`visits:list failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('visits:get', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`);
    if (!res.ok) throw new Error(`visits:get failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('visits:create', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`visits:create failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('visits:update', async (_e, id: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`visits:update failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('visits:delete', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`visits:delete failed: ${res.status}`);
    return { ok: true };
  });
}
