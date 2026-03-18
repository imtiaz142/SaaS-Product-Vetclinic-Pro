import { IpcMain } from 'electron';

const API = 'http://localhost:8787/api/products';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function registerProductHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('products:list', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}${toQuery(params)}`);
    if (!res.ok) throw new Error(`products:list failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('products:get', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`);
    if (!res.ok) throw new Error(`products:get failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('products:create', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`products:create failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('products:update', async (_e, id: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`products:update failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('products:delete', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`products:delete failed: ${res.status}`);
    return { ok: true };
  });

  ipcMain.handle('products:addBatch', async (_e, productId: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${productId}/batches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`products:addBatch failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('products:adjustStock', async (_e, productId: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${productId}/adjust-stock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`products:adjustStock failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('products:getLowStock', async () => {
    const res = await fetch(`${API}/low-stock`);
    if (!res.ok) throw new Error(`products:getLowStock failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('products:getExpiringSoon', async (_e, days: number = 30) => {
    const res = await fetch(`${API}/expiring-soon?days=${days}`);
    if (!res.ok) throw new Error(`products:getExpiringSoon failed: ${res.status}`);
    return res.json();
  });
}
