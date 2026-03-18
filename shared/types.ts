// ─── Base ────────────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
}

// ─── Client ──────────────────────────────────────────────────────────────────

export interface Client {
  id: number;
  full_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  client_since: string;
  created_at: string;
  updated_at: string;
  pets?: Pet[];
  lifetime_spend?: number;
}

// ─── Pet ─────────────────────────────────────────────────────────────────────

export interface Pet {
  id: number;
  name: string;
  species: string;
  breed: string | null;
  color: string | null;
  date_of_birth: string | null;
  gender: string | null;
  weight: number | null;
  photo_path: string | null;
  microchip_number: string | null;
  notes: string | null;
  owner_id: number;
  created_at: string;
  updated_at: string;
  owner?: Client | null;
  weight_records?: WeightRecord[];
  vaccination_history?: Vaccination[];
  visit_history?: VisitRecord[];
}

// ─── Weight Record ───────────────────────────────────────────────────────────

export interface WeightRecord {
  id: number;
  pet_id: number;
  weight: number;
  recorded_date: string;
  visit_id: number | null;
  created_at: string;
}

// ─── Visit Record ────────────────────────────────────────────────────────────

export interface VisitRecord {
  id: number;
  pet_id: number;
  visit_date: string;
  chief_complaint: string | null;
  examination_findings: string | null;
  diagnosis: string | null;
  treatment_plan: string | null;
  doctor_notes: string | null;
  follow_up_instructions: string | null;
  weight_at_visit: number | null;
  created_at: string;
  updated_at: string;
  attachments?: Attachment[];
  prescriptions?: Prescription[];
}

// ─── Attachment ──────────────────────────────────────────────────────────────

export interface Attachment {
  id: number;
  file_name: string;
  file_path: string;
  file_type: string | null;
  label: string | null;
  result_summary: string | null;
  visit_record_id: number | null;
  insurance_claim_id: number | null;
  created_at: string;
}

// ─── Vaccination ─────────────────────────────────────────────────────────────

export interface Vaccination {
  id: number;
  pet_id: number;
  vaccine_name: string;
  date_given: string;
  dose: string | null;
  batch_number: string | null;
  next_due_date: string | null;
  notes: string | null;
  created_at: string;
}

// ─── Deworming ───────────────────────────────────────────────────────────────

export interface Deworming {
  id: number;
  pet_id: number;
  product_name: string;
  date_given: string;
  dose: string | null;
  next_due_date: string | null;
  notes: string | null;
  created_at: string;
}

// ─── Prescription ────────────────────────────────────────────────────────────

export interface PrescriptionItem {
  id: number;
  prescription_id: number;
  medicine_id: number | null;
  medicine_name: string;
  dosage: string | null;
  frequency: string | null;
  duration: string | null;
  instructions: string | null;
  quantity_dispensed: number;
  created_at: string;
}

export interface Prescription {
  id: number;
  visit_record_id: number;
  prescription_date: string;
  notes: string | null;
  created_at: string;
  items: PrescriptionItem[];
}

// ─── Medicine ────────────────────────────────────────────────────────────────

export interface Medicine {
  id: number;
  name: string;
  generic_name: string | null;
  category: string | null;
  form: string | null;
  unit: string | null;
  current_stock: number;
  min_stock_threshold: number;
  selling_price: number;
  cost_price: number;
  supplier_id: number | null;
  storage_instructions: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  batches?: MedicineBatch[];
  stock_adjustments?: StockAdjustment[];
}

export interface MedicineBatch {
  id: number;
  medicine_id: number;
  batch_number: string | null;
  quantity: number;
  purchase_date: string | null;
  expiry_date: string | null;
  created_at: string;
}

export interface StockAdjustment {
  id: number;
  medicine_id: number;
  adjustment_type: string;
  quantity: number;
  reason: string | null;
  adjustment_date: string;
  created_at: string;
}

// ─── Product ─────────────────────────────────────────────────────────────────

export interface Product {
  id: number;
  name: string;
  category: string | null;
  brand: string | null;
  sku: string | null;
  current_stock: number;
  min_stock_threshold: number;
  selling_price: number;
  cost_price: number;
  supplier_id: number | null;
  photo_path: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  batches?: ProductBatch[];
}

export interface ProductBatch {
  id: number;
  product_id: number;
  batch_number: string | null;
  quantity: number;
  purchase_date: string | null;
  expiry_date: string | null;
  created_at: string;
}

// ─── Supplier ────────────────────────────────────────────────────────────────

export interface Supplier {
  id: number;
  company_name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  category: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  medicine_purchases?: MedicinePurchase[];
  product_purchases?: ProductPurchase[];
}

// ─── Purchases ───────────────────────────────────────────────────────────────

export interface MedicinePurchaseItem {
  id: number;
  purchase_id: number;
  medicine_id: number;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  batch_number: string | null;
  expiry_date: string | null;
  created_at: string;
}

export interface MedicinePurchase {
  id: number;
  supplier_id: number;
  purchase_date: string;
  total_cost: number;
  notes: string | null;
  created_at: string;
  items?: MedicinePurchaseItem[];
}

export interface ProductPurchaseItem {
  id: number;
  purchase_id: number;
  product_id: number;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  created_at: string;
}

export interface ProductPurchase {
  id: number;
  supplier_id: number;
  purchase_date: string;
  total_cost: number;
  notes: string | null;
  created_at: string;
  items?: ProductPurchaseItem[];
}

// ─── Invoice ─────────────────────────────────────────────────────────────────

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  item_type: string;
  item_name: string;
  medicine_id: number | null;
  product_id: number | null;
  quantity: number;
  unit_price: number;
  discount: number;
  subtotal: number;
  created_at: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  invoice_date: string;
  client_id: number;
  pet_id: number | null;
  subtotal: number;
  discount: number;
  tax_rate: number;
  tax_amount: number;
  grand_total: number;
  status: string;
  notes: string | null;
  payment_terms: string | null;
  created_at: string;
  updated_at: string;
  client?: Client;
  items?: InvoiceItem[];
  payments?: Payment[];
}

// ─── Payment ─────────────────────────────────────────────────────────────────

export interface Payment {
  id: number;
  invoice_id: number;
  amount: number;
  payment_method: string;
  payment_date: string;
  notes: string | null;
  created_at: string;
}

// ─── Insurance Claim ─────────────────────────────────────────────────────────

export interface InsuranceClaim {
  id: number;
  claim_number: string | null;
  invoice_id: number;
  client_id: number;
  pet_id: number | null;
  insurance_company: string;
  policy_number: string | null;
  date_submitted: string | null;
  date_resolved: string | null;
  claimed_amount: number;
  approved_amount: number | null;
  rejection_reason: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  attachments?: Attachment[];
}

// ─── Settings ────────────────────────────────────────────────────────────────

export interface Settings {
  id: number;
  clinic_name: string;
  clinic_address: string | null;
  clinic_phone: string | null;
  clinic_email: string | null;
  logo_path: string | null;
  tax_rate: number;
  currency_symbol: string;
  default_low_stock_threshold: number;
  updated_at: string;
}

// ─── Analytics ───────────────────────────────────────────────────────────────

export interface AnalyticsParams {
  start_date: string;
  end_date: string;
  granularity?: string;
}

export interface KpiData {
  value: number;
  change: number;
}

export interface RevenueByPeriod {
  period: string;
  revenue: number;
  invoice_count: number;
}

export interface RevenueByCategory {
  category: string;
  revenue: number;
  percentage: number;
}

export interface TopClient {
  client_id: number;
  full_name: string;
  total_spent: number;
  visit_count: number;
}

export interface TopMedicine {
  medicine_id: number;
  name: string;
  total_dispensed: number;
  revenue: number;
}

export interface TopProduct {
  product_id: number;
  name: string;
  total_sold: number;
  revenue: number;
}

export interface SpeciesDistribution {
  species: string;
  count: number;
  percentage: number;
}

export interface VisitsByPeriod {
  period: string;
  count: number;
}

export interface VaccinationStats {
  total: number;
  overdue: number;
  upcoming: number;
  by_vaccine: { vaccine_name: string; count: number }[];
}

export interface InsuranceSummary {
  total_claims: number;
  pending: number;
  approved: number;
  rejected: number;
  total_claimed: number;
  total_approved: number;
}

export interface PaymentMethodBreakdown {
  method: string;
  total: number;
  count: number;
  percentage: number;
}

export interface OutstandingBalance {
  invoice_id: number;
  invoice_number: string;
  client_name: string;
  grand_total: number;
  paid: number;
  balance: number;
}

export interface MedicineStockAlert {
  medicine_id: number;
  name: string;
  current_stock: number;
  min_stock_threshold: number;
}

export interface ExpiryAlert {
  id: number;
  item_name: string;
  batch_number: string | null;
  expiry_date: string;
  days_until_expiry: number;
  quantity: number;
  type: string;
}

export interface DashboardKpis {
  total_clients: KpiData;
  total_pets: KpiData;
  total_visits: KpiData;
  revenue: KpiData;
  outstanding_balance: KpiData;
  low_stock_count: KpiData;
}

export interface DailySummary {
  date: string;
  visits: number;
  new_clients: number;
  revenue: number;
  invoices_created: number;
}

export interface BreedPopularity {
  breed: string;
  species: string;
  count: number;
}

export interface AgeDistribution {
  range: string;
  count: number;
}

export interface MonthlyComparison {
  month: string;
  current_year: number;
  previous_year: number;
}

export interface SupplierSpend {
  supplier_id: number;
  company_name: string;
  total_medicine_spend: number;
  total_product_spend: number;
  total_spend: number;
}

export interface ProfitMargin {
  category: string;
  revenue: number;
  cost: number;
  profit: number;
  margin_percentage: number;
}

export interface ClientRetention {
  period: string;
  new_clients: number;
  returning_clients: number;
  retention_rate: number;
}

// ─── Report params ───────────────────────────────────────────────────────────

export interface ReportParams {
  start_date?: string;
  end_date?: string;
  [key: string]: unknown;
}

// ─── IPC channel helpers ─────────────────────────────────────────────────────

export type ListParams = {
  search?: string;
  skip?: number;
  limit?: number;
  [key: string]: unknown;
};
