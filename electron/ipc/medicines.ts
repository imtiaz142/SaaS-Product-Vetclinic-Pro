import { IpcMain } from 'electron';

const API = 'http://localhost:8787/api/medicines';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function registerMedicineHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('medicines:list', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}${toQuery(params)}`);
    if (!res.ok) throw new Error(`medicines:list failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('medicines:get', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`);
    if (!res.ok) throw new Error(`medicines:get failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('medicines:create', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`medicines:create failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('medicines:update', async (_e, id: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`medicines:update failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('medicines:delete', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`medicines:delete failed: ${res.status}`);
    return { ok: true };
  });

  ipcMain.handle('medicines:addBatch', async (_e, medicineId: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${medicineId}/batches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`medicines:addBatch failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('medicines:adjustStock', async (_e, medicineId: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${medicineId}/adjust-stock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`medicines:adjustStock failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('medicines:getLowStock', async () => {
    const res = await fetch(`${API}/low-stock`);
    if (!res.ok) throw new Error(`medicines:getLowStock failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('medicines:getExpiringSoon', async (_e, days: number = 30) => {
    const res = await fetch(`${API}/expiring-soon?days=${days}`);
    if (!res.ok) throw new Error(`medicines:getExpiringSoon failed: ${res.status}`);
    return res.json();
  });
}
