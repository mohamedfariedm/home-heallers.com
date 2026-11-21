export type CenterEntityType =
  | 'medical_center'
  | 'charity'
  | 'insurance'
  | 'partner';

export type InvoiceGrouping = 'consolidated' | 'per_patient';

export type BillingType = 'b2c' | 'b2b';

export type SessionBillingStatus = 'unbilled' | 'invoiced' | 'credited';

export interface CenterB2bFields {
  code?: string | null;
  entity_type?: CenterEntityType | null;
  legal_name?: string | null;
  vat_number?: string | null;
  cr_number?: string | null;
  building_number?: string | null;
  street?: string | null;
  district?: string | null;
  city?: string | null;
  postal_code?: string | null;
  additional_number?: string | null;
  short_address?: string | null;
  payment_terms_days?: number | null;
  invoice_grouping?: InvoiceGrouping | null;
  billing_email?: string | null;
  finance_contact_name?: string | null;
  finance_contact_mobile?: string | null;
  is_b2b_ready?: boolean;
  b2b_missing_fields?: string[];
  has_b2b_reservations?: boolean;
}

export interface CenterServicePrice {
  id: number;
  center_id: number;
  service_id: number;
  service?: { id: number; name: string | { en?: string; ar?: string } };
  unit_price: string;
  price_includes_vat: boolean;
  discount_pct: string;
  is_active: boolean;
  updated_at?: string;
}

export interface CenterServicePriceInput {
  service_id: number;
  unit_price: string | number;
  price_includes_vat: boolean;
  discount_pct?: string | number;
  is_active?: boolean;
}

export interface B2bContextPrice {
  unit_price: string;
  price_includes_vat: boolean;
  discount_pct: string;
}

export interface B2bSessionUnit {
  excl_vat: string;
  discount: string;
  vat: string;
  total: string;
}

export interface B2bContextData {
  center: {
    id: number;
    code: string;
    name: string | { en?: string; ar?: string };
    legal_name: string;
    payment_terms_days: number;
    invoice_grouping: InvoiceGrouping;
    is_b2b_ready: boolean;
    b2b_missing_fields: string[];
  };
  price: B2bContextPrice | null;
  vat_rate: string;
  session_unit: B2bSessionUnit | null;
}

export interface B2bReservationPatient {
  name: string;
  national_id: string;
  mobile: string;
}

export interface B2bReservationDate {
  date: string;
  time: string;
}

export interface B2bReservationAddress {
  city_id?: number;
  state_id?: number;
  address?: string;
  lat?: number;
  lng?: number;
}

export interface CreateB2bReservationInput {
  center_id: number;
  service_id: number;
  doctor_id?: number;
  patient: B2bReservationPatient;
  dates: B2bReservationDate[];
  address?: B2bReservationAddress;
  notes?: string;
}

export interface B2bSessionRow {
  id: number;
  reservation_id: number;
  referral_id: string | null;
  date: string;
  status: string;
  center: { id: number; name: string | { en?: string; ar?: string }; code: string };
  client: { id: number; name: string; national_id?: string };
  service: { id: number; name: string | { en?: string; ar?: string } };
  doctor: { id: number; name: string | { en?: string; ar?: string } } | null;
  verified_at: string | null;
  verified_by: { id: number; name: string } | null;
  billing_status: SessionBillingStatus | null;
  contract_unit_price: string | null;
  contract_discount_pct: string | null;
  contract_price_includes_vat: boolean | null;
}

export interface B2bBulkVerifyResult {
  verified: number[];
  skipped: { id: number; code: string }[];
}

export interface B2bSessionsFilters {
  center_id?: string | number;
  client_id?: string | number;
  from?: string;
  to?: string;
  verified?: '0' | '1' | '';
  billing_status?: SessionBillingStatus | '';
  status?: string;
  page?: number;
  limit?: number;
}

export type B2bDocumentType = 'INVOICE' | 'CREDIT_NOTE' | 'DEBIT_NOTE';

export type B2bZatcaStatus =
  | 'PENDING'
  | 'QUEUED'
  | 'SUBMITTING'
  | 'CLEARED'
  | 'REJECTED'
  | 'FAILED'
  | 'NOT_SUBMITTED'
  | string;

export interface B2bInvoiceLine {
  id?: number;
  service: { id: number; name: string | { en?: string; ar?: string } };
  quantity: number | string;
  unit_price_excl_vat: string;
  discount_amount: string;
  taxable_amount: string;
  vat_rate: string;
  vat_amount: string;
  total: string;
}

export interface B2bInvoiceTotals {
  subtotal_excl_vat: string;
  discount_total: string;
  taxable_amount: string;
  vat_amount: string;
  total: string;
}

export interface B2bInvoiceSubmission {
  id: number;
  status: string;
  created_at: string;
  errors?: unknown[];
  warnings?: unknown[];
}

export interface B2bInvoice {
  id: number;
  invoice_number: string;
  channel: 'b2b';
  document_type: B2bDocumentType;
  center: { id: number; name: string | { en?: string; ar?: string }; code: string };
  beneficiary_client: { id: number; name: string } | null;
  issue_date: string;
  due_date: string | null;
  period_from: string | null;
  period_to: string | null;
  subtotal_excl_vat: string;
  discount_total: string;
  taxable_amount: string;
  vat_amount: string;
  total: string;
  amount_paid: string;
  outstanding: string;
  zatca_status: B2bZatcaStatus;
  zatca_errors: unknown[];
  zatca_warnings: unknown[];
  whatsapp_sent_at: string | null;
  whatsapp_sent_to: string | null;
  original_invoice: { id: number; invoice_number: string } | null;
  lines?: B2bInvoiceLine[];
  sessions?: B2bSessionRow[];
  submissions?: B2bInvoiceSubmission[];
}

export interface B2bPreviewGroup {
  beneficiary_client: { id: number; name: string } | null;
  sessions: B2bSessionRow[];
  lines: B2bInvoiceLine[];
  totals: B2bInvoiceTotals;
}

export interface B2bInvoicePreview {
  grouping: InvoiceGrouping;
  groups: B2bPreviewGroup[];
}

export interface B2bInvoicePreviewInput {
  center_id: number;
  from: string;
  to: string;
  client_id?: number;
  grouping?: InvoiceGrouping;
}

export interface B2bIssueInvoiceInput {
  center_id: number;
  session_ids: number[];
  grouping?: InvoiceGrouping;
  period_from?: string;
  period_to?: string;
}

export interface B2bCreditNoteInput {
  reason: string;
  session_ids?: number[];
  session_action?: 'cancel' | 'rebill';
  lines?: {
    invoice_detail_id: number;
    quantity?: number;
    amount?: number | string;
  }[];
}

export interface B2bDebitNoteInput {
  reason: string;
  lines: {
    description: string;
    service_id?: number;
    quantity: number;
    unit_price_excl_vat: number | string;
  }[];
}

export interface B2bSendPreview {
  to: string;
  to_source: 'finance_contact' | 'center_phone';
  message: string;
  pdf_url: string;
}

export interface B2bInvoicesFilters {
  center_id?: string | number;
  client_id?: string | number;
  zatca_status?: string;
  document_type?: B2bDocumentType | '';
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}
