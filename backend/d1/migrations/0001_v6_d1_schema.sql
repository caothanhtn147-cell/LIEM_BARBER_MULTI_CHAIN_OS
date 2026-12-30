-- ============================================================================
-- LIEM BARBER SHOP MULTI-CHAIN OS V6.0 TITANIUM — Cloudflare D1 (SQLite)
-- Authoritative Edge Cloud Database Schema (16 Tables + Append-Only Triggers)
-- Compliance: Vietnam Law 91/2025/QH15 (PDPL) & Decree 254/2026/ND-CP (HĐĐT MTT)
-- ============================================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS taxpayers (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  legal_name TEXT NOT NULL,
  tax_code TEXT NOT NULL,
  einvoice_provider TEXT NOT NULL CHECK (einvoice_provider IN ('misa_meinvoice', 'viettel_sinvoice', 'vnpt_einvoice', 'sandbox')),
  einvoice_serial TEXT NOT NULL,
  bank_bin TEXT NOT NULL CHECK (length(bank_bin) = 6),
  bank_short_name TEXT NOT NULL,
  bank_account_number TEXT NOT NULL,
  bank_account_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending_kyc')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (org_id, tax_code)
);

CREATE TABLE IF NOT EXISTS branches (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  taxpayer_id TEXT NOT NULL REFERENCES taxpayers(id),
  code TEXT NOT NULL,
  city TEXT NOT NULL CHECK (city IN ('hcm', 'hanoi', 'bienhoa')),
  city_name TEXT NOT NULL,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  google_map_url TEXT NOT NULL,
  chairs_count INTEGER NOT NULL CHECK (chairs_count BETWEEN 1 AND 30),
  target_daily_revenue INTEGER NOT NULL DEFAULT 0 CHECK (target_daily_revenue >= 0),
  opening_hours TEXT NOT NULL DEFAULT '08:30 - 20:30',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'maintenance')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (org_id, code)
);

CREATE TABLE IF NOT EXISTS staff_accounts (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  title_vi TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'boss', 'store_manager', 'stylist', 'color_perm_master', 'cashier', 'security')),
  pin_salt TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  base_salary INTEGER NOT NULL DEFAULT 0 CHECK (base_salary >= 0),
  commission_cut_pct REAL NOT NULL DEFAULT 0 CHECK (commission_cut_pct BETWEEN 0 AND 100),
  commission_chemical_pct REAL NOT NULL DEFAULT 0 CHECK (commission_chemical_pct BETWEEN 0 AND 100),
  commission_product_pct REAL NOT NULL DEFAULT 0 CHECK (commission_product_pct BETWEEN 0 AND 100),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  name_vi TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_vi TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('haircut', 'chemical', 'spa', 'retail', 'warranty')),
  price_vnd INTEGER NOT NULL CHECK (price_vnd >= 0),
  duration_min INTEGER NOT NULL CHECK (duration_min BETWEEN 5 AND 300),
  popular INTEGER NOT NULL DEFAULT 0 CHECK (popular IN (0, 1)),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS pos_chairs (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  chair_number INTEGER NOT NULL CHECK (chair_number >= 1),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'serving', 'chemical_processing')),
  stylist_id TEXT NULL,
  client_name TEXT NULL,
  client_phone TEXT NULL,
  booking_id TEXT NULL,
  started_at_iso TEXT NULL,
  chemical_ends_at_iso TEXT NULL,
  is_vip INTEGER NOT NULL DEFAULT 0 CHECK (is_vip IN (0, 1)),
  is_warranty INTEGER NOT NULL DEFAULT 0 CHECK (is_warranty IN (0, 1)),
  crm_note TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL DEFAULT '[]',
  tip_vnd INTEGER NOT NULL DEFAULT 0 CHECK (tip_vnd >= 0),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (branch_id, chair_number)
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  booking_code TEXT NOT NULL UNIQUE,
  business_date TEXT NOT NULL,
  slot_time TEXT NOT NULL,
  service_id TEXT NOT NULL REFERENCES services(id),
  service_name_vi TEXT NOT NULL,
  service_price_vnd INTEGER NOT NULL CHECK (service_price_vnd >= 0),
  preferred_stylist_id TEXT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  voucher_code TEXT NULL,
  discount_vnd INTEGER NOT NULL DEFAULT 0 CHECK (discount_vnd >= 0 AND discount_vnd <= service_price_vnd),
  consent_service_profile INTEGER NOT NULL CHECK (consent_service_profile IN (0, 1)),
  consent_public_gallery INTEGER NOT NULL DEFAULT 0 CHECK (consent_public_gallery IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'checked_in', 'in_service', 'completed', 'cancelled', 'no_show')),
  source TEXT NOT NULL DEFAULT 'web_booking' CHECK (source IN ('web_booking', 'walk_in', 'zalo_oa')),
  revision INTEGER NOT NULL DEFAULT 1,
  created_at_iso TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_appointments_branch_date_slot
  ON appointments (branch_id, business_date, slot_time, status);

CREATE UNIQUE INDEX IF NOT EXISTS uq_d1_appointments_stylist_slot
  ON appointments (branch_id, business_date, slot_time, preferred_stylist_id)
  WHERE preferred_stylist_id IS NOT NULL AND status NOT IN ('cancelled', 'no_show');

CREATE TABLE IF NOT EXISTS consent_records (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  customer_phone TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('service_profile_warranty', 'public_gallery_marketing')),
  granted INTEGER NOT NULL CHECK (granted IN (0, 1)),
  policy_version TEXT NOT NULL DEFAULT 'PDPL-VN-2026-v1',
  captured_at TEXT NOT NULL DEFAULT (datetime('now')),
  revoked_at TEXT NULL
);

CREATE TABLE IF NOT EXISTS pos_tickets (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  taxpayer_id TEXT NOT NULL REFERENCES taxpayers(id),
  receipt_code TEXT NOT NULL UNIQUE,
  business_date TEXT NOT NULL,
  chair_number INTEGER NULL,
  booking_id TEXT NULL,
  primary_stylist_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL DEFAULT '[]',
  subtotal_vnd INTEGER NOT NULL CHECK (subtotal_vnd >= 0),
  discount_vnd INTEGER NOT NULL DEFAULT 0 CHECK (discount_vnd >= 0 AND discount_vnd <= subtotal_vnd),
  voucher_code TEXT NULL,
  tip_vnd INTEGER NOT NULL DEFAULT 0 CHECK (tip_vnd >= 0),
  total_vnd INTEGER NOT NULL CHECK (total_vnd = (subtotal_vnd - discount_vnd) + tip_vnd),
  status TEXT NOT NULL DEFAULT 'checkout_pending' CHECK (status IN ('checkout_pending', 'payment_pending', 'paid', 'voided', 'refunded')),
  payment_method TEXT NULL CHECK (payment_method IS NULL OR payment_method IN ('cash', 'vietqr', 'card', 'split')),
  cash_part_vnd INTEGER NOT NULL DEFAULT 0 CHECK (cash_part_vnd >= 0),
  transfer_part_vnd INTEGER NOT NULL DEFAULT 0 CHECK (transfer_part_vnd >= 0),
  card_part_vnd INTEGER NOT NULL DEFAULT 0 CHECK (card_part_vnd >= 0),
  idempotency_key TEXT NOT NULL UNIQUE,
  einvoice_status TEXT NOT NULL DEFAULT 'not_required',
  einvoice_code TEXT NULL,
  reprint_count INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at_iso TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at_iso TEXT NULL,
  paid_by_staff_id TEXT NULL
);

CREATE INDEX IF NOT EXISTS idx_pos_tickets_branch_date ON pos_tickets (branch_id, business_date, status);

CREATE TABLE IF NOT EXISTS pos_ticket_items (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  ticket_id TEXT NOT NULL REFERENCES pos_tickets(id) ON DELETE CASCADE,
  service_id TEXT NOT NULL,
  label_vi TEXT NOT NULL,
  category TEXT NOT NULL,
  unit_price_vnd INTEGER NOT NULL CHECK (unit_price_vnd >= 0),
  qty INTEGER NOT NULL CHECK (qty > 0),
  performer_staff_id TEXT NOT NULL,
  assistant_staff_id TEXT NULL
);

CREATE TABLE IF NOT EXISTS payment_ledger (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  taxpayer_id TEXT NOT NULL REFERENCES taxpayers(id),
  ticket_id TEXT NOT NULL REFERENCES pos_tickets(id),
  event_type TEXT NOT NULL CHECK (event_type IN ('settlement', 'refund')),
  method TEXT NOT NULL CHECK (method IN ('cash', 'vietqr', 'card', 'split')),
  amount_vnd INTEGER NOT NULL,
  gateway_ref TEXT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  actor_staff_id TEXT NULL,
  recorded_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS commission_ledger (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  ticket_id TEXT NOT NULL REFERENCES pos_tickets(id),
  business_date TEXT NOT NULL,
  staff_id TEXT NOT NULL,
  category TEXT NOT NULL,
  gross_vnd INTEGER NOT NULL CHECK (gross_vnd >= 0),
  rate_pct REAL NOT NULL,
  commission_vnd INTEGER NOT NULL,
  tip_share_vnd INTEGER NOT NULL DEFAULT 0,
  recorded_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS einvoice_jobs (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  taxpayer_id TEXT NOT NULL REFERENCES taxpayers(id),
  ticket_id TEXT NOT NULL UNIQUE,
  receipt_code TEXT NOT NULL,
  tax_code TEXT NOT NULL,
  einvoice_serial TEXT NOT NULL,
  total_vnd INTEGER NOT NULL CHECK (total_vnd > 0),
  buyer_name TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'sandbox',
  idempotency_key TEXT NOT NULL UNIQUE,
  actor_staff_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'submitted', 'issued', 'failed')),
  tax_authority_code TEXT NULL,
  invoice_number TEXT NULL,
  last_error TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  gateway TEXT NOT NULL CHECK (gateway IN ('vnpay', 'momo', 'sepay')),
  event_key TEXT NOT NULL UNIQUE,
  order_id TEXT NOT NULL,
  amount_vnd INTEGER NOT NULL,
  outcome TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL,
  actor_staff_id TEXT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at_iso TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pin_lockouts (
  staff_id TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  locked_until_ms INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Append-Only Ledger Immutability Triggers (DB Engine Level)
CREATE TRIGGER IF NOT EXISTS trg_d1_payment_ledger_no_update
  BEFORE UPDATE ON payment_ledger
  BEGIN SELECT RAISE(ABORT, 'payment_ledger is append-only'); END;

CREATE TRIGGER IF NOT EXISTS trg_d1_payment_ledger_no_delete
  BEFORE DELETE ON payment_ledger
  BEGIN SELECT RAISE(ABORT, 'payment_ledger is append-only'); END;

CREATE TRIGGER IF NOT EXISTS trg_d1_commission_ledger_no_update
  BEFORE UPDATE ON commission_ledger
  BEGIN SELECT RAISE(ABORT, 'commission_ledger is append-only'); END;

CREATE TRIGGER IF NOT EXISTS trg_d1_commission_ledger_no_delete
  BEFORE DELETE ON commission_ledger
  BEGIN SELECT RAISE(ABORT, 'commission_ledger is append-only'); END;

CREATE TRIGGER IF NOT EXISTS trg_d1_audit_events_no_update
  BEFORE UPDATE ON audit_events
  BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;

CREATE TRIGGER IF NOT EXISTS trg_d1_audit_events_no_delete
  BEFORE DELETE ON audit_events
  BEGIN SELECT RAISE(ABORT, 'audit_events is append-only'); END;

CREATE TRIGGER IF NOT EXISTS trg_d1_webhook_events_no_update
  BEFORE UPDATE ON webhook_events
  BEGIN SELECT RAISE(ABORT, 'webhook_events is append-only'); END;

CREATE TRIGGER IF NOT EXISTS trg_d1_webhook_events_no_delete
  BEFORE DELETE ON webhook_events
  BEGIN SELECT RAISE(ABORT, 'webhook_events is append-only'); END;
