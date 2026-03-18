import { IpcMain } from 'electron';

const API = 'http://localhost:8787/api/vaccinations';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function registerVaccinationHandlers(ipcMain: IpcMain): void {
  // ── Vaccinations ──────────────────────────────────────────────────

  ipcMain.handle('vaccinations:list', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/${toQuery(params)}`);
    if (!res.ok) throw new Error(`vaccinations:list failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('vaccinations:create', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`vaccinations:create failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('vaccinations:update', async (_e, id: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`vaccinations:update failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('vaccinations:delete', async (_e, id: number) => {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`vaccinations:delete failed: ${res.status}`);
    return { ok: true };
  });

  // ── Dewormings ────────────────────────────────────────────────────

  ipcMain.handle('dewormings:list', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/dewormings${toQuery(params)}`);
    if (!res.ok) throw new Error(`dewormings:list failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('dewormings:create', async (_e, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/dewormings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`dewormings:create failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('dewormings:update', async (_e, id: number, data: Record<string, unknown>) => {
    const res = await fetch(`${API}/dewormings/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`dewormings:update failed: ${res.status}`);
    return res.json();
  });

  ipcMain.handle('dewormings:delete', async (_e, id: number) => {
    const res = await fetch(`${API}/dewormings/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error(`dewormings:delete failed: ${res.status}`);
    return { ok: true };
  });
}
