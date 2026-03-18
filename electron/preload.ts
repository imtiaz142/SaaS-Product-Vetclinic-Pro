import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // ── Clients ──────────────────────────────────────────────────────
  clients: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('clients:list', params),
    get: (id: number) => ipcRenderer.invoke('clients:get', id),
    create: (data: Record<string, unknown>) => ipcRenderer.invoke('clients:create', data),
    update: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('clients:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('clients:delete', id),
  },

  // ── Pets ─────────────────────────────────────────────────────────
  pets: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('pets:list', params),
    get: (id: number) => ipcRenderer.invoke('pets:get', id),
    create: (data: Record<string, unknown>) => ipcRenderer.invoke('pets:create', data),
    update: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('pets:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('pets:delete', id),
    uploadPhoto: (petId: number, filePath: string) => ipcRenderer.invoke('pets:uploadPhoto', petId, filePath),
    getWeightHistory: (petId: number) => ipcRenderer.invoke('pets:getWeightHistory', petId),
  },

  // ── Visits ───────────────────────────────────────────────────────
  visits: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('visits:list', params),
    get: (id: number) => ipcRenderer.invoke('visits:get', id),
    create: (data: Record<string, unknown>) => ipcRenderer.invoke('visits:create', data),
    update: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('visits:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('visits:delete', id),
  },

  // ── Vaccinations & Dewormings ────────────────────────────────────
  vaccinations: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('vaccinations:list', params),
    create: (data: Record<string, unknown>) => ipcRenderer.invoke('vaccinations:create', data),
    update: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('vaccinations:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('vaccinations:delete', id),
  },
  dewormings: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('dewormings:list', params),
    create: (data: Record<string, unknown>) => ipcRenderer.invoke('dewormings:create', data),
    update: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('dewormings:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('dewormings:delete', id),
  },

  // ── Medicines ────────────────────────────────────────────────────
  medicines: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('medicines:list', params),
    get: (id: number) => ipcRenderer.invoke('medicines:get', id),
    create: (data: Record<string, unknown>) => ipcRenderer.invoke('medicines:create', data),
    update: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('medicines:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('medicines:delete', id),
    addBatch: (medicineId: number, data: Record<string, unknown>) => ipcRenderer.invoke('medicines:addBatch', medicineId, data),
    adjustStock: (medicineId: number, data: Record<string, unknown>) => ipcRenderer.invoke('medicines:adjustStock', medicineId, data),
    getLowStock: () => ipcRenderer.invoke('medicines:getLowStock'),
    getExpiringSoon: (days?: number) => ipcRenderer.invoke('medicines:getExpiringSoon', days),
  },

  // ── Products ─────────────────────────────────────────────────────
  products: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('products:list', params),
    get: (id: number) => ipcRenderer.invoke('products:get', id),
    create: (data: Record<string, unknown>) => ipcRenderer.invoke('products:create', data),
    update: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('products:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('products:delete', id),
    addBatch: (productId: number, data: Record<string, unknown>) => ipcRenderer.invoke('products:addBatch', productId, data),
    adjustStock: (productId: number, data: Record<string, unknown>) => ipcRenderer.invoke('products:adjustStock', productId, data),
    getLowStock: () => ipcRenderer.invoke('products:getLowStock'),
    getExpiringSoon: (days?: number) => ipcRenderer.invoke('products:getExpiringSoon', days),
  },

  // ── Suppliers ────────────────────────────────────────────────────
  suppliers: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('suppliers:list', params),
    get: (id: number) => ipcRenderer.invoke('suppliers:get', id),
    create: (data: Record<string, unknown>) => ipcRenderer.invoke('suppliers:create', data),
    update: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('suppliers:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('suppliers:delete', id),
  },

  // ── Invoices ─────────────────────────────────────────────────────
  invoices: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('invoices:list', params),
    get: (id: number) => ipcRenderer.invoke('invoices:get', id),
    create: (data: Record<string, unknown>) => ipcRenderer.invoke('invoices:create', data),
    update: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('invoices:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('invoices:delete', id),
    addPayment: (invoiceId: number, data: Record<string, unknown>) => ipcRenderer.invoke('invoices:addPayment', invoiceId, data),
    getNextNumber: () => ipcRenderer.invoke('invoices:getNextNumber'),
  },

  // ── Analytics ────────────────────────────────────────────────────
  analytics: {
    overview: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:overview', params),
    revenueTrend: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:revenueTrend', params),
    revenueVsCost: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:revenueVsCost', params),
    revenueByCategory: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:revenueByCategory', params),
    topClients: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:topClients', params),
    paymentMethods: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:paymentMethods', params),
    invoiceAging: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:invoiceAging', params),
    monthlyPl: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:monthlyPl', params),
    visitTrend: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:visitTrend', params),
    speciesDistribution: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:speciesDistribution', params),
    breedDistribution: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:breedDistribution', params),
    topDiagnoses: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:topDiagnoses', params),
    vaccinationCalendar: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:vaccinationCalendar', params),
    petAgeDistribution: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:petAgeDistribution', params),
    dispensingTrend: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:dispensingTrend', params),
    medicineRevenue: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:medicineRevenue', params),
    medicineProfitability: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:medicineProfitability', params),
    stockDepletion: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:stockDepletion', params),
    productRevenue: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:productRevenue', params),
    productProfitability: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:productProfitability', params),
    expiryCalendar: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:expiryCalendar', params),
    inventoryValueTrend: (params: Record<string, unknown>) => ipcRenderer.invoke('analytics:inventoryValueTrend', params),
  },

  // ── Reports ──────────────────────────────────────────────────────
  reports: {
    invoicePdf: (invoiceId: number) => ipcRenderer.invoke('reports:invoicePdf', invoiceId),
    prescriptionPdf: (prescriptionId: number) => ipcRenderer.invoke('reports:prescriptionPdf', prescriptionId),
    revenuePdf: (params: Record<string, unknown>) => ipcRenderer.invoke('reports:revenuePdf', params),
    medicineStockPdf: () => ipcRenderer.invoke('reports:medicineStockPdf'),
    visitsPdf: (params: Record<string, unknown>) => ipcRenderer.invoke('reports:visitsPdf', params),
    insuranceClaimsPdf: (params: Record<string, unknown>) => ipcRenderer.invoke('reports:insuranceClaimsPdf', params),
    productSalesPdf: (params: Record<string, unknown>) => ipcRenderer.invoke('reports:productSalesPdf', params),
    exportCsv: (reportType: string, params?: Record<string, unknown>) => ipcRenderer.invoke('reports:exportCsv', reportType, params),
  },

  // ── Settings ─────────────────────────────────────────────────────
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (data: Record<string, unknown>) => ipcRenderer.invoke('settings:update', data),
    uploadLogo: (filePath: string) => ipcRenderer.invoke('settings:uploadLogo', filePath),
    backup: () => ipcRenderer.invoke('settings:backup'),
    restore: (filePath: string) => ipcRenderer.invoke('settings:restore', filePath),
  },

  // ── Attachments ──────────────────────────────────────────────────
  attachments: {
    upload: (filePath: string, meta?: Record<string, unknown>) => ipcRenderer.invoke('attachments:upload', filePath, meta),
    download: (attachmentId: number) => ipcRenderer.invoke('attachments:download', attachmentId),
    delete: (attachmentId: number) => ipcRenderer.invoke('attachments:delete', attachmentId),
  },

  // ── Insurance Claims ─────────────────────────────────────────────
  insurance: {
    summary: () => ipcRenderer.invoke('insurance:summary'),
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('insurance:list', params),
    get: (id: number) => ipcRenderer.invoke('insurance:get', id),
    create: (data: Record<string, unknown>) => ipcRenderer.invoke('insurance:create', data),
    update: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('insurance:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('insurance:delete', id),
  },

  // ── Purchases ────────────────────────────────────────────────────
  purchases: {
    listMedicine: (params?: Record<string, unknown>) => ipcRenderer.invoke('purchases:listMedicine', params),
    createMedicine: (data: Record<string, unknown>) => ipcRenderer.invoke('purchases:createMedicine', data),
    listProduct: (params?: Record<string, unknown>) => ipcRenderer.invoke('purchases:listProduct', params),
    createProduct: (data: Record<string, unknown>) => ipcRenderer.invoke('purchases:createProduct', data),
  },
});
