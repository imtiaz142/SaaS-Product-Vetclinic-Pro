import { ipcMain } from 'electron';

import { registerClientHandlers } from './clients';
import { registerPetHandlers } from './pets';
import { registerVisitHandlers } from './visits';
import { registerVaccinationHandlers } from './vaccinations';
import { registerMedicineHandlers } from './medicines';
import { registerProductHandlers } from './products';
import { registerSupplierHandlers } from './suppliers';
import { registerInvoiceHandlers } from './invoices';
import { registerAnalyticsHandlers } from './analytics';
import { registerReportHandlers } from './reports';
import { registerSettingsHandlers } from './settings';
import { registerAttachmentHandlers } from './attachments';
import { registerInsuranceHandlers } from './insurance';
import { registerPurchaseHandlers } from './purchases';

export function registerAllHandlers(): void {
  registerClientHandlers(ipcMain);
  registerPetHandlers(ipcMain);
  registerVisitHandlers(ipcMain);
  registerVaccinationHandlers(ipcMain);
  registerMedicineHandlers(ipcMain);
  registerProductHandlers(ipcMain);
  registerSupplierHandlers(ipcMain);
  registerInvoiceHandlers(ipcMain);
  registerAnalyticsHandlers(ipcMain);
  registerReportHandlers(ipcMain);
  registerSettingsHandlers(ipcMain);
  registerAttachmentHandlers(ipcMain);
  registerInsuranceHandlers(ipcMain);
  registerPurchaseHandlers(ipcMain);
}
