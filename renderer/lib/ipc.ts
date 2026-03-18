const API_BASE = 'http://localhost:8787/api';

// In dev mode, call API directly. In production Electron, use IPC.
const isElectron = typeof window !== 'undefined' && (window as any).electronAPI;

// ── Low-level fetch helpers ─────────────────────────────────────────────────

async function fetchApi(endpoint: string, params?: Record<string, any>): Promise<any> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) searchParams.set(k, String(v));
    });
  }
  const qs = searchParams.toString();
  const url = `${API_BASE}${endpoint}${qs ? `?${qs}` : ''}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function postApi(endpoint: string, data: any): Promise<any> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function putApi(endpoint: string, data: any): Promise<any> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function deleteApi(endpoint: string): Promise<any> {
  const res = await fetch(`${API_BASE}${endpoint}`, { method: 'DELETE' });
  if (!res.ok && res.status !== 204) throw new Error(`HTTP ${res.status}`);
  return { ok: true };
}

async function postBinaryApi(endpoint: string, params?: Record<string, any>): Promise<Blob> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) searchParams.set(k, String(v));
    });
  }
  const qs = searchParams.toString();
  const url = `${API_BASE}${endpoint}${qs ? `?${qs}` : ''}`;
  const res = await fetch(url, { method: 'POST' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.blob();
}

async function uploadFormData(endpoint: string, file: File, fields?: Record<string, string>): Promise<any> {
  const formData = new FormData();
  formData.append('file', file);
  if (fields) {
    Object.entries(fields).forEach(([k, v]) => {
      if (v !== undefined && v !== null) formData.append(k, v);
    });
  }
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// ── Typed API wrapper ───────────────────────────────────────────────────────

export const api = {
  // ── Clients ──────────────────────────────────────────────────────
  clients: {
    list: (params?: any) => isElectron
      ? (window as any).electronAPI.clients.list(params)
      : fetchApi('/clients', params),
    get: (id: number) => isElectron
      ? (window as any).electronAPI.clients.get(id)
      : fetchApi(`/clients/${id}`),
    create: (data: any) => isElectron
      ? (window as any).electronAPI.clients.create(data)
      : postApi('/clients', data),
    update: (id: number, data: any) => isElectron
      ? (window as any).electronAPI.clients.update(id, data)
      : putApi(`/clients/${id}`, data),
    delete: (id: number) => isElectron
      ? (window as any).electronAPI.clients.delete(id)
      : deleteApi(`/clients/${id}`),
  },

  // ── Pets ─────────────────────────────────────────────────────────
  pets: {
    list: (params?: any) => isElectron
      ? (window as any).electronAPI.pets.list(params)
      : fetchApi('/pets', params),
    get: (id: number) => isElectron
      ? (window as any).electronAPI.pets.get(id)
      : fetchApi(`/pets/${id}`),
    create: (data: any) => isElectron
      ? (window as any).electronAPI.pets.create(data)
      : postApi('/pets', data),
    update: (id: number, data: any) => isElectron
      ? (window as any).electronAPI.pets.update(id, data)
      : putApi(`/pets/${id}`, data),
    delete: (id: number) => isElectron
      ? (window as any).electronAPI.pets.delete(id)
      : deleteApi(`/pets/${id}`),
    uploadPhoto: (petId: number, file: File | string) => isElectron
      ? (window as any).electronAPI.pets.uploadPhoto(petId, file)
      : uploadFormData(`/pets/${petId}/photo`, file as File),
    getWeightHistory: (petId: number) => isElectron
      ? (window as any).electronAPI.pets.getWeightHistory(petId)
      : fetchApi(`/pets/${petId}/weight-history`),
  },

  // ── Visits ───────────────────────────────────────────────────────
  visits: {
    list: (params?: any) => isElectron
      ? (window as any).electronAPI.visits.list(params)
      : fetchApi('/visits', params),
    get: (id: number) => isElectron
      ? (window as any).electronAPI.visits.get(id)
      : fetchApi(`/visits/${id}`),
    create: (data: any) => isElectron
      ? (window as any).electronAPI.visits.create(data)
      : postApi('/visits', data),
    update: (id: number, data: any) => isElectron
      ? (window as any).electronAPI.visits.update(id, data)
      : putApi(`/visits/${id}`, data),
    delete: (id: number) => isElectron
      ? (window as any).electronAPI.visits.delete(id)
      : deleteApi(`/visits/${id}`),
  },

  // ── Vaccinations ─────────────────────────────────────────────────
  vaccinations: {
    list: (params?: any) => isElectron
      ? (window as any).electronAPI.vaccinations.list(params)
      : fetchApi('/vaccinations', params),
    create: (data: any) => isElectron
      ? (window as any).electronAPI.vaccinations.create(data)
      : postApi('/vaccinations', data),
    update: (id: number, data: any) => isElectron
      ? (window as any).electronAPI.vaccinations.update(id, data)
      : putApi(`/vaccinations/${id}`, data),
    delete: (id: number) => isElectron
      ? (window as any).electronAPI.vaccinations.delete(id)
      : deleteApi(`/vaccinations/${id}`),
  },

  // ── Dewormings ───────────────────────────────────────────────────
  dewormings: {
    list: (params?: any) => isElectron
      ? (window as any).electronAPI.dewormings.list(params)
      : fetchApi('/vaccinations/dewormings', params),
    create: (data: any) => isElectron
      ? (window as any).electronAPI.dewormings.create(data)
      : postApi('/vaccinations/dewormings', data),
    update: (id: number, data: any) => isElectron
      ? (window as any).electronAPI.dewormings.update(id, data)
      : putApi(`/vaccinations/dewormings/${id}`, data),
    delete: (id: number) => isElectron
      ? (window as any).electronAPI.dewormings.delete(id)
      : deleteApi(`/vaccinations/dewormings/${id}`),
  },

  // ── Medicines ────────────────────────────────────────────────────
  medicines: {
    list: (params?: any) => isElectron
      ? (window as any).electronAPI.medicines.list(params)
      : fetchApi('/medicines', params),
    get: (id: number) => isElectron
      ? (window as any).electronAPI.medicines.get(id)
      : fetchApi(`/medicines/${id}`),
    create: (data: any) => isElectron
      ? (window as any).electronAPI.medicines.create(data)
      : postApi('/medicines', data),
    update: (id: number, data: any) => isElectron
      ? (window as any).electronAPI.medicines.update(id, data)
      : putApi(`/medicines/${id}`, data),
    delete: (id: number) => isElectron
      ? (window as any).electronAPI.medicines.delete(id)
      : deleteApi(`/medicines/${id}`),
    addBatch: (medicineId: number, data: any) => isElectron
      ? (window as any).electronAPI.medicines.addBatch(medicineId, data)
      : postApi(`/medicines/${medicineId}/batches`, data),
    adjustStock: (medicineId: number, data: any) => isElectron
      ? (window as any).electronAPI.medicines.adjustStock(medicineId, data)
      : postApi(`/medicines/${medicineId}/adjust-stock`, data),
    getLowStock: () => isElectron
      ? (window as any).electronAPI.medicines.getLowStock()
      : fetchApi('/medicines/low-stock'),
    getExpiringSoon: (days?: number) => isElectron
      ? (window as any).electronAPI.medicines.getExpiringSoon(days)
      : fetchApi('/medicines/expiring-soon', days !== undefined ? { days } : undefined),
  },

  // ── Products ─────────────────────────────────────────────────────
  products: {
    list: (params?: any) => isElectron
      ? (window as any).electronAPI.products.list(params)
      : fetchApi('/products', params),
    get: (id: number) => isElectron
      ? (window as any).electronAPI.products.get(id)
      : fetchApi(`/products/${id}`),
    create: (data: any) => isElectron
      ? (window as any).electronAPI.products.create(data)
      : postApi('/products', data),
    update: (id: number, data: any) => isElectron
      ? (window as any).electronAPI.products.update(id, data)
      : putApi(`/products/${id}`, data),
    delete: (id: number) => isElectron
      ? (window as any).electronAPI.products.delete(id)
      : deleteApi(`/products/${id}`),
    addBatch: (productId: number, data: any) => isElectron
      ? (window as any).electronAPI.products.addBatch(productId, data)
      : postApi(`/products/${productId}/batches`, data),
    adjustStock: (productId: number, data: any) => isElectron
      ? (window as any).electronAPI.products.adjustStock(productId, data)
      : postApi(`/products/${productId}/adjust-stock`, data),
    getLowStock: () => isElectron
      ? (window as any).electronAPI.products.getLowStock()
      : fetchApi('/products/low-stock'),
    getExpiringSoon: (days?: number) => isElectron
      ? (window as any).electronAPI.products.getExpiringSoon(days)
      : fetchApi('/products/expiring-soon', days !== undefined ? { days } : undefined),
  },

  // ── Suppliers ────────────────────────────────────────────────────
  suppliers: {
    list: (params?: any) => isElectron
      ? (window as any).electronAPI.suppliers.list(params)
      : fetchApi('/suppliers', params),
    get: (id: number) => isElectron
      ? (window as any).electronAPI.suppliers.get(id)
      : fetchApi(`/suppliers/${id}`),
    create: (data: any) => isElectron
      ? (window as any).electronAPI.suppliers.create(data)
      : postApi('/suppliers', data),
    update: (id: number, data: any) => isElectron
      ? (window as any).electronAPI.suppliers.update(id, data)
      : putApi(`/suppliers/${id}`, data),
    delete: (id: number) => isElectron
      ? (window as any).electronAPI.suppliers.delete(id)
      : deleteApi(`/suppliers/${id}`),
  },

  // ── Invoices ─────────────────────────────────────────────────────
  invoices: {
    list: (params?: any) => isElectron
      ? (window as any).electronAPI.invoices.list(params)
      : fetchApi('/invoices', params),
    get: (id: number) => isElectron
      ? (window as any).electronAPI.invoices.get(id)
      : fetchApi(`/invoices/${id}`),
    create: (data: any) => isElectron
      ? (window as any).electronAPI.invoices.create(data)
      : postApi('/invoices', data),
    update: (id: number, data: any) => isElectron
      ? (window as any).electronAPI.invoices.update(id, data)
      : putApi(`/invoices/${id}`, data),
    delete: (id: number) => isElectron
      ? (window as any).electronAPI.invoices.delete(id)
      : deleteApi(`/invoices/${id}`),
    addPayment: (invoiceId: number, data: any) => isElectron
      ? (window as any).electronAPI.invoices.addPayment(invoiceId, data)
      : postApi(`/invoices/${invoiceId}/payments`, data),
    getNextNumber: () => isElectron
      ? (window as any).electronAPI.invoices.getNextNumber()
      : fetchApi('/invoices/next-number'),
  },

  // ── Analytics ────────────────────────────────────────────────────
  analytics: {
    overview: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.overview(params)
      : fetchApi('/analytics/overview', params),
    revenueTrend: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.revenueTrend(params)
      : fetchApi('/analytics/revenue-trend', params),
    revenueVsCost: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.revenueVsCost(params)
      : fetchApi('/analytics/revenue-vs-cost', params),
    revenueByCategory: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.revenueByCategory(params)
      : fetchApi('/analytics/revenue-by-category', params),
    topClients: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.topClients(params)
      : fetchApi('/analytics/top-clients', params),
    paymentMethods: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.paymentMethods(params)
      : fetchApi('/analytics/payment-methods', params),
    invoiceAging: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.invoiceAging(params)
      : fetchApi('/analytics/invoice-aging', params),
    monthlyPl: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.monthlyPl(params)
      : fetchApi('/analytics/monthly-pl', params),
    visitTrend: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.visitTrend(params)
      : fetchApi('/analytics/visit-trend', params),
    speciesDistribution: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.speciesDistribution(params)
      : fetchApi('/analytics/species-distribution', params),
    breedDistribution: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.breedDistribution(params)
      : fetchApi('/analytics/breed-distribution', params),
    topDiagnoses: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.topDiagnoses(params)
      : fetchApi('/analytics/top-diagnoses', params),
    vaccinationCalendar: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.vaccinationCalendar(params)
      : fetchApi('/analytics/vaccination-calendar', params),
    petAgeDistribution: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.petAgeDistribution(params)
      : fetchApi('/analytics/pet-age-distribution', params),
    dispensingTrend: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.dispensingTrend(params)
      : fetchApi('/analytics/dispensing-trend', params),
    medicineRevenue: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.medicineRevenue(params)
      : fetchApi('/analytics/medicine-revenue', params),
    medicineProfitability: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.medicineProfitability(params)
      : fetchApi('/analytics/medicine-profitability', params),
    stockDepletion: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.stockDepletion(params)
      : fetchApi('/analytics/stock-depletion', params),
    productRevenue: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.productRevenue(params)
      : fetchApi('/analytics/product-revenue', params),
    productProfitability: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.productProfitability(params)
      : fetchApi('/analytics/product-profitability', params),
    expiryCalendar: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.expiryCalendar(params)
      : fetchApi('/analytics/expiry-calendar', params),
    inventoryValueTrend: (params: any) => isElectron
      ? (window as any).electronAPI.analytics.inventoryValueTrend(params)
      : fetchApi('/analytics/inventory-value-trend', params),
  },

  // ── Reports ──────────────────────────────────────────────────────
  reports: {
    invoicePdf: (invoiceId: number) => isElectron
      ? (window as any).electronAPI.reports.invoicePdf(invoiceId)
      : postBinaryApi(`/reports/invoice/${invoiceId}/pdf`),
    prescriptionPdf: (prescriptionId: number) => isElectron
      ? (window as any).electronAPI.reports.prescriptionPdf(prescriptionId)
      : postBinaryApi(`/reports/prescription/${prescriptionId}/pdf`),
    revenuePdf: (params: any) => isElectron
      ? (window as any).electronAPI.reports.revenuePdf(params)
      : postBinaryApi('/reports/revenue', params),
    medicineStockPdf: () => isElectron
      ? (window as any).electronAPI.reports.medicineStockPdf()
      : postBinaryApi('/reports/medicine-stock'),
    visitsPdf: (params: any) => isElectron
      ? (window as any).electronAPI.reports.visitsPdf(params)
      : postBinaryApi('/reports/visits', params),
    insuranceClaimsPdf: (params: any) => isElectron
      ? (window as any).electronAPI.reports.insuranceClaimsPdf(params)
      : postBinaryApi('/reports/insurance-claims', params),
    productSalesPdf: (params: any) => isElectron
      ? (window as any).electronAPI.reports.productSalesPdf(params)
      : postBinaryApi('/reports/product-sales', params),
    exportCsv: (reportType: string, params?: any) => isElectron
      ? (window as any).electronAPI.reports.exportCsv(reportType, params)
      : fetchApi(`/reports/export/csv/${reportType}`, params),
  },

  // ── Settings ─────────────────────────────────────────────────────
  settings: {
    get: () => isElectron
      ? (window as any).electronAPI.settings.get()
      : fetchApi('/settings'),
    update: (data: any) => isElectron
      ? (window as any).electronAPI.settings.update(data)
      : putApi('/settings', data),
    uploadLogo: (file: File | string) => isElectron
      ? (window as any).electronAPI.settings.uploadLogo(file)
      : uploadFormData('/settings/logo', file as File),
    backup: () => isElectron
      ? (window as any).electronAPI.settings.backup()
      : postBinaryApi('/settings/backup'),
    restore: (file: File | string) => isElectron
      ? (window as any).electronAPI.settings.restore(file)
      : uploadFormData('/settings/restore', file as File),
  },

  // ── Attachments ──────────────────────────────────────────────────
  attachments: {
    upload: (file: File | string, meta?: Record<string, string>) => isElectron
      ? (window as any).electronAPI.attachments.upload(file, meta)
      : uploadFormData('/attachments/upload', file as File, meta),
    download: (attachmentId: number) => isElectron
      ? (window as any).electronAPI.attachments.download(attachmentId)
      : fetchApi(`/attachments/${attachmentId}/download`),
    delete: (attachmentId: number) => isElectron
      ? (window as any).electronAPI.attachments.delete(attachmentId)
      : deleteApi(`/attachments/${attachmentId}`),
  },

  // ── Insurance Claims ─────────────────────────────────────────────
  insurance: {
    summary: () => isElectron
      ? (window as any).electronAPI.insurance.summary()
      : fetchApi('/insurance-claims/summary'),
    list: (params?: any) => isElectron
      ? (window as any).electronAPI.insurance.list(params)
      : fetchApi('/insurance-claims', params),
    get: (id: number) => isElectron
      ? (window as any).electronAPI.insurance.get(id)
      : fetchApi(`/insurance-claims/${id}`),
    create: (data: any) => isElectron
      ? (window as any).electronAPI.insurance.create(data)
      : postApi('/insurance-claims', data),
    update: (id: number, data: any) => isElectron
      ? (window as any).electronAPI.insurance.update(id, data)
      : putApi(`/insurance-claims/${id}`, data),
    delete: (id: number) => isElectron
      ? (window as any).electronAPI.insurance.delete(id)
      : deleteApi(`/insurance-claims/${id}`),
  },

  // ── Purchases ────────────────────────────────────────────────────
  purchases: {
    listMedicine: (params?: any) => isElectron
      ? (window as any).electronAPI.purchases.listMedicine(params)
      : fetchApi('/purchases/medicine-purchases', params),
    createMedicine: (data: any) => isElectron
      ? (window as any).electronAPI.purchases.createMedicine(data)
      : postApi('/purchases/medicine-purchases', data),
    listProduct: (params?: any) => isElectron
      ? (window as any).electronAPI.purchases.listProduct(params)
      : fetchApi('/purchases/product-purchases', params),
    createProduct: (data: any) => isElectron
      ? (window as any).electronAPI.purchases.createProduct(data)
      : postApi('/purchases/product-purchases', data),
  },
};
