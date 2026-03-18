import { IpcMain } from 'electron';

const API = 'http://localhost:8787/api/invoices';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function registerInvoiceHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('invoices:list', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}${toQuery(params)}`);
    if (!res.ok) throw new Error(`invoices:list failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('invoices:get', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`);
    if (!res.ok) throw new Error(`invoices:get failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('invoices:create', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`invoices:create failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('invoices:update', async (_e, id: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`invoices:update failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('invoices:delete', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`invoices:delete failed: ${res.status}`);
    return { ok: true };
  });

  ipcMain.handle('invoices:addPayment', async (_e, invoiceId: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${invoiceId}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`invoices:addPayment failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('invoices:getNextNumber', async () => {
    const res = await fetch(`${API}/next-number`);
    if (!res.ok) throw new Error(`invoices:getNextNumber failed: ${res.status}`);
    return res.json();
  });
}
