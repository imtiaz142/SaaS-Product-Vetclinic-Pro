import { IpcMain, dialog, BrowserWindow } from 'electron';
import * as fs from 'fs';

const API = 'http://localhost:8787/api/reports';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

async function saveBinaryResponse(res: Response, defaultName: string): Promise<{ saved: boolean; path?: string }> {
  const win = BrowserWindow.getFocusedWindow();
  if (!win) throw new Error('No focused window');

  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: defaultName,
    filters: [
      { name: 'PDF Files', extensions: ['pdf'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });

  if (canceled || !filePath) return { saved: false };

  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(filePath, buffer);
  return { saved: true, path: filePath };
}

async function saveCsvResponse(res: Response, defaultName: string): Promise<{ saved: boolean; path?: string }> {
  const win = BrowserWindow.getFocusedWindow();
  if (!win) throw new Error('No focused window');

  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: defaultName,
    filters: [
      { name: 'CSV Files', extensions: ['csv'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });

  if (canceled || !filePath) return { saved: false };

  const text = await res.text();
  fs.writeFileSync(filePath, text, 'utf-8');
  return { saved: true, path: filePath };
}

export function registerReportHandlers(ipcMain: IpcMain): void {
  // Invoice PDF
  ipcMain.handle('reports:invoicePdf', async (_e, invoiceId: number) => {
    const res = await fetch(`${API}/invoice/${invoiceId}/pdf`, { method: 'POST' });
    if (!res.ok) throw new Error(`reports:invoicePdf failed: ${res.status}`);
    return saveBinaryResponse(res, `invoice_${invoiceId}.pdf`);
  });

  // Prescription PDF
  ipcMain.handle('reports:prescriptionPdf', async (_e, prescriptionId: number) => {
    const res = await fetch(`${API}/prescription/${prescriptionId}/pdf`, { method: 'POST' });
    if (!res.ok) throw new Error(`reports:prescriptionPdf failed: ${res.status}`);
    return saveBinaryResponse(res, `prescription_${prescriptionId}.pdf`);
  });

  // Revenue Report PDF
  ipcMain.handle('reports:revenuePdf', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/revenue${toQuery(params)}`, { method: 'POST' });
    if (!res.ok) throw new Error(`reports:revenuePdf failed: ${res.status}`);
    const start = params.start_date || 'report';
    const end = params.end_date || '';
    return saveBinaryResponse(res, `revenue_report_${start}_${end}.pdf`);
  });

  // Medicine Stock Report PDF
  ipcMain.handle('reports:medicineStockPdf', async () => {
    const res = await fetch(`${API}/medicine-stock`, { method: 'POST' });
    if (!res.ok) throw new Error(`reports:medicineStockPdf failed: ${res.status}`);
    return saveBinaryResponse(res, 'medicine_stock_report.pdf');
  });

  // Visits Report PDF
  ipcMain.handle('reports:visitsPdf', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/visits${toQuery(params)}`, { method: 'POST' });
    if (!res.ok) throw new Error(`reports:visitsPdf failed: ${res.status}`);
    const start = params.start_date || 'report';
    const end = params.end_date || '';
    return saveBinaryResponse(res, `visits_report_${start}_${end}.pdf`);
  });

  // Insurance Claims Report PDF
  ipcMain.handle('reports:insuranceClaimsPdf', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/insurance-claims${toQuery(params)}`, { method: 'POST' });
    if (!res.ok) throw new Error(`reports:insuranceClaimsPdf failed: ${res.status}`);
    const start = params.start_date || 'report';
    const end = params.end_date || '';
    return saveBinaryResponse(res, `insurance_claims_${start}_${end}.pdf`);
  });

  // Product Sales Report PDF
  ipcMain.handle('reports:productSalesPdf', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/product-sales${toQuery(params)}`, { method: 'POST' });
    if (!res.ok) throw new Error(`reports:productSalesPdf failed: ${res.status}`);
    const start = params.start_date || 'report';
    const end = params.end_date || '';
    return saveBinaryResponse(res, `product_sales_${start}_${end}.pdf`);
  });

  // CSV Export
  ipcMain.handle('reports:exportCsv', async (_e, reportType: string, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/export/csv/${reportType}${toQuery(params)}`);
    if (!res.ok) throw new Error(`reports:exportCsv failed: ${res.status}`);
    return saveCsvResponse(res, `${reportType}_export.csv`);
  });
}
