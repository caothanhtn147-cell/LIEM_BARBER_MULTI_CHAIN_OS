-- ============================================================================
-- LIEM BARBER SHOP MULTI-CHAIN OS V7.5 TITANIUM — Cloudflare D1 Migration 0003
-- 1. Customer CRM & Loyalty Profiles keyed by (org_id, phone)
-- 2. Atomic Voucher Redemptions keyed by (org_id, voucher_code, customer_phone, business_date)
-- 3. Public Lookup Rate Limits (anti-bruteforce on booking code lookup/cancel/reschedule)
-- 4. Preserve Client DNA & Before/After Photos on pos_tickets + Soft-delete tombstone on art_showcase
-- ============================================================================

CREATE TABLE IF NOT EXISTS customer_profiles (
  org_id TEXT NOT NULL REFERENCES organizations(id),
  phone TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  last_branch_id TEXT NULL,
  crm_note TEXT NOT NULL DEFAULT '',
  last_before_photo_url TEXT NULL,
  last_after_photo_url TEXT NULL,
  visits_count INTEGER NOT NULL DEFAULT 0 CHECK (visits_count >= 0),
  total_spent_vnd INTEGER NOT NULL DEFAULT 0 CHECK (total_spent_vnd >= 0),
  updated_at_iso TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (org_id, phone)
);
CREATE INDEX IF NOT EXISTS idx_customer_profiles_org_branch ON customer_profiles (org_id, last_branch_id);

CREATE TABLE IF NOT EXISTS voucher_redemptions (
  org_id TEXT NOT NULL REFERENCES organizations(id),
  voucher_code TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  business_date TEXT NOT NULL,
  booking_id TEXT NOT NULL,
  redeemed_at_iso TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (org_id, voucher_code, customer_phone, business_date)
);

CREATE TABLE IF NOT EXISTS public_rate_limits (
  rate_key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  window_until_ms INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

ALTER TABLE pos_tickets ADD COLUMN crm_note TEXT NOT NULL DEFAULT '';
ALTER TABLE pos_tickets ADD COLUMN before_photo_url TEXT NULL;
ALTER TABLE pos_tickets ADD COLUMN after_photo_url TEXT NULL;
ALTER TABLE art_showcase ADD COLUMN deleted_at TEXT NULL;
