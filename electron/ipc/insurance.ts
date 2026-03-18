import { IpcMain } from 'electron';

const API = 'http://localhost:8787/api/insurance-claims';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function registerInsuranceHandlers(ipcMain: IpcMain): void {
  // Claims summary
  ipcMain.handle('insurance:summary', async () => {
    const res = await fetch(`${API}/summary`);
    if (!res.ok) throw new Error(`insurance:summary failed: ${res.status}`);
    return res.json();
  });

  // List claims
  ipcMain.handle('insurance:list', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}${toQuery(params)}`);
    if (!res.ok) throw new Error(`insurance:list failed: ${res.status}`);
    return res.json();
  });

  // Get single claim
  ipcMain.handle('insurance:get', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`);
    if (!res.ok) throw new Error(`insurance:get failed: ${res.status}`);
    return res.json();
  });

  // Create claim
  ipcMain.handle('insurance:create', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`insurance:create failed: ${res.status}`);
    return res.json();
  });

  // Update claim
  ipcMain.handle('insurance:update', async (_e, id: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`insurance:update failed: ${res.status}`);
    return res.json();
  });

  // Delete claim
  ipcMain.handle('insurance:delete', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`insurance:delete failed: ${res.status}`);
    return res.json();
  });
}
