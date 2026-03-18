import { IpcMain } from 'electron';

const API = 'http://localhost:8787/api/analytics';

function toQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) qs.append(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function registerAnalyticsHandlers(ipcMain: IpcMain): void {
  // 1. Overview KPIs
  ipcMain.handle('analytics:overview', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/overview${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:overview failed: ${res.status}`);
    return res.json();
  });

  // 2. Revenue Trend
  ipcMain.handle('analytics:revenueTrend', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/revenue-trend${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:revenueTrend failed: ${res.status}`);
    return res.json();
  });

  // 3. Revenue vs Cost
  ipcMain.handle('analytics:revenueVsCost', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/revenue-vs-cost${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:revenueVsCost failed: ${res.status}`);
    return res.json();
  });

  // 4. Revenue by Category
  ipcMain.handle('analytics:revenueByCategory', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/revenue-by-category${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:revenueByCategory failed: ${res.status}`);
    return res.json();
  });

  // 5. Top Clients
  ipcMain.handle('analytics:topClients', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/top-clients${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:topClients failed: ${res.status}`);
    return res.json();
  });

  // 6. Payment Methods
  ipcMain.handle('analytics:paymentMethods', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/payment-methods${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:paymentMethods failed: ${res.status}`);
    return res.json();
  });

  // 7. Invoice Aging
  ipcMain.handle('analytics:invoiceAging', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/invoice-aging${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:invoiceAging failed: ${res.status}`);
    return res.json();
  });

  // 8. Monthly P&L
  ipcMain.handle('analytics:monthlyPl', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/monthly-pl${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:monthlyPl failed: ${res.status}`);
    return res.json();
  });

  // 9. Visit Trend
  ipcMain.handle('analytics:visitTrend', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/visit-trend${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:visitTrend failed: ${res.status}`);
    return res.json();
  });

  // 10. Species Distribution
  ipcMain.handle('analytics:speciesDistribution', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/species-distribution${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:speciesDistribution failed: ${res.status}`);
    return res.json();
  });

  // 11. Breed Distribution
  ipcMain.handle('analytics:breedDistribution', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/breed-distribution${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:breedDistribution failed: ${res.status}`);
    return res.json();
  });

  // 12. Top Diagnoses
  ipcMain.handle('analytics:topDiagnoses', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/top-diagnoses${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:topDiagnoses failed: ${res.status}`);
    return res.json();
  });

  // 13. Vaccination Calendar
  ipcMain.handle('analytics:vaccinationCalendar', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/vaccination-calendar${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:vaccinationCalendar failed: ${res.status}`);
    return res.json();
  });

  // 14. Pet Age Distribution
  ipcMain.handle('analytics:petAgeDistribution', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/pet-age-distribution${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:petAgeDistribution failed: ${res.status}`);
    return res.json();
  });

  // 15. Dispensing Trend
  ipcMain.handle('analytics:dispensingTrend', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/dispensing-trend${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:dispensingTrend failed: ${res.status}`);
    return res.json();
  });

  // 16. Medicine Revenue
  ipcMain.handle('analytics:medicineRevenue', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/medicine-revenue${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:medicineRevenue failed: ${res.status}`);
    return res.json();
  });

  // 17. Medicine Profitability
  ipcMain.handle('analytics:medicineProfitability', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/medicine-profitability${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:medicineProfitability failed: ${res.status}`);
    return res.json();
  });

  // 18. Stock Depletion Forecast
  ipcMain.handle('analytics:stockDepletion', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/stock-depletion${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:stockDepletion failed: ${res.status}`);
    return res.json();
  });

  // 19. Product Revenue
  ipcMain.handle('analytics:productRevenue', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/product-revenue${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:productRevenue failed: ${res.status}`);
    return res.json();
  });

  // 20. Product Profitability
  ipcMain.handle('analytics:productProfitability', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/product-profitability${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:productProfitability failed: ${res.status}`);
    return res.json();
  });

  // 21. Expiry Calendar
  ipcMain.handle('analytics:expiryCalendar', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/expiry-calendar${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:expiryCalendar failed: ${res.status}`);
    return res.json();
  });

  // 22. Inventory Value Trend
  ipcMain.handle('analytics:inventoryValueTrend', async (_e, params: Record<string, unknown> = {}) => {
    const res = await fetch(`${API}/inventory-value-trend${toQuery(params)}`);
    if (!res.ok) throw new Error(`analytics:inventoryValueTrend failed: ${res.status}`);
    return res.json();
  });
}
