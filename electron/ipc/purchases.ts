import { IpcMain } from 'electron';

const API = 'http://localhost:8787/api/purchases';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function registerPurchaseHandlers(ipcMain: IpcMain): void {
  // ── Medicine Purchases ──────────────────────────────────────────

  // List medicine purchases
  ipcMain.handle('purchases:listMedicine', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/medicine-purchases${toQuery(params)}`);
    if (!res.ok) throw new Error(`purchases:listMedicine failed: ${res.status}`);
    return res.json();
  });

  // Create medicine purchase
  ipcMain.handle('purchases:createMedicine', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/medicine-purchases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`purchases:createMedicine failed: ${res.status}`);
    return res.json();
  });

  // ── Product Purchases ───────────────────────────────────────────

  // List product purchases
  ipcMain.handle('purchases:listProduct', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/product-purchases${toQuery(params)}`);
    if (!res.ok) throw new Error(`purchases:listProduct failed: ${res.status}`);
    return res.json();
  });

  // Create product purchase
  ipcMain.handle('purchases:createProduct', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/product-purchases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`purchases:createProduct failed: ${res.status}`);
    return res.json();
  });
}
