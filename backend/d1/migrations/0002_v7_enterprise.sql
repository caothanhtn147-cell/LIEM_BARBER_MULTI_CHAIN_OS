-- ============================================================================
-- LIEM BARBER SHOP MULTI-CHAIN OS V7.0 ENTERPRISE — Cloudflare D1 Migration 0002
-- 1. Unifies all 21 branches under original MB Bank 0986871271 (QR deferred)
-- 2. Adds Cash Shifts, Retail Inventory + Append-Only Ledger, Announcements,
--    Feedbacks, Art Showcase, and Dynamic App Config (Module Toggles / HoF)
-- ============================================================================

UPDATE taxpayers SET
  legal_name = 'LIEM BARBER SHOP — Tài Khoản Mặc Định (Cấu hình QR/MST mở rộng sau)',
  tax_code = 'PENDING_CONFIG',
  bank_bin = '970422',
  bank_short_name = 'MB Bank',
  bank_account_number = '0986871271',
  bank_account_name = 'NGUYEN HUYNH THANH LIEM'
WHERE id = 'tp_hcm_central';

UPDATE branches SET taxpayer_id = 'tp_hcm_central';
DELETE FROM taxpayers WHERE id IN ('tp_hcm_south', 'tp_hanoi_north');

CREATE TABLE IF NOT EXISTS cash_shifts (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  business_date TEXT NOT NULL,
  opened_by_staff_id TEXT NOT NULL,
  opened_at_iso TEXT NOT NULL,
  opening_cash_vnd INTEGER NOT NULL CHECK (opening_cash_vnd >= 0),
  closed_by_staff_id TEXT NULL,
  closed_at_iso TEXT NULL,
  expected_cash_vnd INTEGER NOT NULL DEFAULT 0,
  counted_cash_vnd INTEGER NULL,
  variance_vnd INTEGER NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed'))
);
CREATE INDEX IF NOT EXISTS idx_cash_shifts_branch_status ON cash_shifts (branch_id, status);

CREATE TABLE IF NOT EXISTS inventory_stock (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  service_id TEXT NOT NULL REFERENCES services(id),
  sku_name TEXT NOT NULL,
  qty_on_hand INTEGER NOT NULL DEFAULT 0 CHECK (qty_on_hand >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (branch_id, service_id)
);

CREATE TABLE IF NOT EXISTS inventory_ledger (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL REFERENCES branches(id),
  service_id TEXT NOT NULL,
  delta_qty INTEGER NOT NULL,
  reason TEXT NOT NULL,
  ref_ticket_id TEXT NULL,
  actor_staff_id TEXT NULL,
  recorded_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TRIGGER IF NOT EXISTS trg_d1_inventory_ledger_no_update
  BEFORE UPDATE ON inventory_ledger
  BEGIN SELECT RAISE(ABORT, 'inventory_ledger is append-only'); END;

CREATE TRIGGER IF NOT EXISTS trg_d1_inventory_ledger_no_delete
  BEFORE DELETE ON inventory_ledger
  BEGIN SELECT RAISE(ABORT, 'inventory_ledger is append-only'); END;

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  author_name TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  is_important INTEGER NOT NULL DEFAULT 0 CHECK (is_important IN (0, 1)),
  created_at_iso TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS feedbacks (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  branch_id TEXT NOT NULL DEFAULT 'all',
  category TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at_iso TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS art_showcase (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('haircut', 'memory', 'branch')),
  author TEXT NOT NULL,
  date_label TEXT NOT NULL DEFAULT 'SINCE 2015',
  image_url TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  service_id TEXT NULL,
  created_at_iso TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id),
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
