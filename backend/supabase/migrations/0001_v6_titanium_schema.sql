-- ============================================================================
-- LIEM BARBER SHOP MULTI-CHAIN OS V6.0 TITANIUM
-- Authoritative PostgreSQL Schema + Complete Multi-Tenant RLS (13/13 Tables)
-- Compliance: Vietnam Law 91/2025/QH15 (PDPL) & Decree 254/2026/ND-CP (HĐĐT MTT)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Organization & Multi-Entity Taxpayer Hierarchy (Org -> Taxpayer/MST -> Branch)
CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS taxpayers (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  legal_name TEXT NOT NULL,
  tax_code TEXT NOT NULL,
  einvoice_provider TEXT NOT NULL CHECK (einvoice_provider IN ('misa_meinvoice', 'viettel_sinvoice', 'vnpt_einvoice', 'sandbox')),
  einvoice_serial TEXT NOT NULL,
  bank_bin CHAR(6) NOT NULL,
  bank_short_name TEXT NOT NULL,
  bank_account_number TEXT NOT NULL,
  bank_account_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending_kyc')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, tax_code)
);

CREATE TABLE IF NOT EXISTS branches (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  taxpayer_id TEXT NOT NULL REFERENCES taxpayers(id) ON DELETE RESTRICT,
  code TEXT NOT NULL,
  city TEXT NOT NULL CHECK (city IN ('hcm', 'hanoi', 'bienhoa')),
  city_name TEXT NOT NULL,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  google_map_url TEXT NOT NULL,
  chairs_count INTEGER NOT NULL CHECK (chairs_count BETWEEN 1 AND 30),
  target_daily_revenue BIGINT NOT NULL DEFAULT 0 CHECK (target_daily_revenue >= 0),
  opening_hours TEXT NOT NULL DEFAULT '08:30 - 20:30',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'maintenance')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, code)
);

CREATE TABLE IF NOT EXISTS staff_accounts (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  branch_id TEXT NULL REFERENCES branches(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'boss', 'store_manager', 'stylist', 'color_perm_master', 'cashier', 'security')),
  pin_salt TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  base_salary BIGINT NOT NULL DEFAULT 0 CHECK (base_salary >= 0),
  commission_cut_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (commission_cut_pct BETWEEN 0 AND 100),
  commission_chemical_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (commission_chemical_pct BETWEEN 0 AND 100),
  commission_product_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (commission_product_pct BETWEEN 0 AND 100),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  name_vi TEXT NOT NULL,
  name_en TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('haircut', 'chemical', 'spa', 'retail', 'warranty')),
  price_vnd BIGINT NOT NULL CHECK (price_vnd >= 0),
  duration_min INTEGER NOT NULL CHECK (duration_min BETWEEN 5 AND 300),
  active BOOLEAN NOT NULL DEFAULT true
);

-- 2. Appointments & Concurrency-Safe Slot Locking (Asia/Ho_Chi_Minh business_date)
CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  booking_code TEXT NOT NULL UNIQUE,
  business_date DATE NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE),
  slot_time CHAR(5) NOT NULL,
  service_id TEXT NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  service_price_vnd BIGINT NOT NULL CHECK (service_price_vnd >= 0),
  preferred_stylist_id TEXT NULL REFERENCES staff_accounts(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  voucher_code TEXT NULL,
  discount_vnd BIGINT NOT NULL DEFAULT 0 CHECK (discount_vnd >= 0 AND discount_vnd <= service_price_vnd),
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'checked_in', 'in_service', 'completed', 'cancelled', 'no_show')),
  source TEXT NOT NULL DEFAULT 'web_booking' CHECK (source IN ('web_booking', 'walk_in', 'zalo_oa')),
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_appointments_stylist_slot
  ON appointments (branch_id, business_date, slot_time, preferred_stylist_id)
  WHERE preferred_stylist_id IS NOT NULL AND status NOT IN ('cancelled', 'no_show');

-- 3. PDPL Law 91/2025/QH15 Separate Consent Ledger
CREATE TABLE IF NOT EXISTS consent_records (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  customer_phone TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('service_profile_warranty', 'public_gallery_marketing')),
  granted BOOLEAN NOT NULL,
  policy_version TEXT NOT NULL DEFAULT 'PDPL-VN-2026-v1',
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ NULL
);

-- 4. Authoritative POS Tickets, Immutable Payment Ledger & Staff Commissions
CREATE TABLE IF NOT EXISTS pos_tickets (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  taxpayer_id TEXT NOT NULL REFERENCES taxpayers(id) ON DELETE RESTRICT,
  receipt_code TEXT NOT NULL UNIQUE,
  business_date DATE NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE),
  chair_number INTEGER NULL,
  appointment_id TEXT NULL REFERENCES appointments(id) ON DELETE SET NULL,
  primary_stylist_id TEXT NOT NULL REFERENCES staff_accounts(id) ON DELETE RESTRICT,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  subtotal_vnd BIGINT NOT NULL CHECK (subtotal_vnd >= 0),
  discount_vnd BIGINT NOT NULL DEFAULT 0 CHECK (discount_vnd >= 0 AND discount_vnd <= subtotal_vnd),
  tip_vnd BIGINT NOT NULL DEFAULT 0 CHECK (tip_vnd >= 0),
  total_vnd BIGINT NOT NULL CHECK (total_vnd = (subtotal_vnd - discount_vnd) + tip_vnd),
  status TEXT NOT NULL DEFAULT 'checkout_pending' CHECK (status IN ('checkout_pending', 'payment_pending', 'paid', 'voided', 'refunded')),
  idempotency_key TEXT NOT NULL UNIQUE,
  reprint_count INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS pos_ticket_items (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  ticket_id TEXT NOT NULL REFERENCES pos_tickets(id) ON DELETE CASCADE,
  service_id TEXT NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  label_vi TEXT NOT NULL,
  category TEXT NOT NULL,
  unit_price_vnd BIGINT NOT NULL CHECK (unit_price_vnd >= 0),
  qty INTEGER NOT NULL CHECK (qty > 0),
  performer_staff_id TEXT NOT NULL REFERENCES staff_accounts(id) ON DELETE RESTRICT,
  assistant_staff_id TEXT NULL REFERENCES staff_accounts(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS payment_ledger (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  taxpayer_id TEXT NOT NULL REFERENCES taxpayers(id) ON DELETE RESTRICT,
  ticket_id TEXT NOT NULL REFERENCES pos_tickets(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('settlement', 'refund')),
  method TEXT NOT NULL CHECK (method IN ('cash', 'vietqr', 'card', 'split')),
  amount_vnd BIGINT NOT NULL,
  gateway_ref TEXT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  actor_staff_id TEXT NULL REFERENCES staff_accounts(id) ON DELETE SET NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS commission_ledger (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  ticket_id TEXT NOT NULL REFERENCES pos_tickets(id) ON DELETE RESTRICT,
  business_date DATE NOT NULL,
  staff_id TEXT NOT NULL REFERENCES staff_accounts(id) ON DELETE RESTRICT,
  category TEXT NOT NULL,
  gross_vnd BIGINT NOT NULL CHECK (gross_vnd >= 0),
  rate_pct NUMERIC(5,2) NOT NULL,
  commission_vnd BIGINT NOT NULL,
  tip_share_vnd BIGINT NOT NULL DEFAULT 0,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS einvoice_jobs (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  taxpayer_id TEXT NOT NULL REFERENCES taxpayers(id) ON DELETE RESTRICT,
  ticket_id TEXT NOT NULL UNIQUE REFERENCES pos_tickets(id) ON DELETE RESTRICT,
  provider TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'submitted', 'issued', 'failed')),
  tax_authority_code TEXT NULL,
  invoice_number TEXT NULL,
  last_error TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pos_chairs (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  branch_id TEXT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  chair_number INTEGER NOT NULL CHECK (chair_number >= 1),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'serving', 'chemical_processing')),
  stylist_id TEXT NULL REFERENCES staff_accounts(id) ON DELETE SET NULL,
  client_name TEXT NULL,
  booking_id TEXT NULL REFERENCES appointments(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (branch_id, chair_number)
);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  gateway TEXT NOT NULL CHECK (gateway IN ('vnpay', 'momo', 'sepay')),
  event_key TEXT NOT NULL UNIQUE,
  order_id TEXT NOT NULL,
  amount_vnd BIGINT NOT NULL CHECK (amount_vnd >= 0),
  outcome TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  branch_id TEXT NULL,
  actor_staff_id TEXT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. APPEND-ONLY LEDGER IMMUTABILITY TRIGGERS (Block UPDATE/DELETE on Ledgers)
-- ============================================================================
CREATE OR REPLACE FUNCTION prevent_ledger_mutation() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Ledger table % is append-only; use reversal entries instead of %', TG_TABLE_NAME, TG_OP;
END;
$$;

DROP TRIGGER IF EXISTS trg_payment_ledger_immutable ON payment_ledger;
CREATE TRIGGER trg_payment_ledger_immutable
  BEFORE UPDATE OR DELETE ON payment_ledger
  FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();

DROP TRIGGER IF EXISTS trg_commission_ledger_immutable ON commission_ledger;
CREATE TRIGGER trg_commission_ledger_immutable
  BEFORE UPDATE OR DELETE ON commission_ledger
  FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();

DROP TRIGGER IF EXISTS trg_audit_events_immutable ON audit_events;
CREATE TRIGGER trg_audit_events_immutable
  BEFORE UPDATE OR DELETE ON audit_events
  FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();

DROP TRIGGER IF EXISTS trg_webhook_events_immutable ON webhook_events;
CREATE TRIGGER trg_webhook_events_immutable
  BEFORE UPDATE OR DELETE ON webhook_events
  FOR EACH ROW EXECUTE FUNCTION prevent_ledger_mutation();

-- Column-level protection: hide sensitive staff credentials & salary from direct client SELECT
REVOKE SELECT (pin_salt, pin_hash, base_salary) ON staff_accounts FROM anon, authenticated;

CREATE OR REPLACE VIEW staff_directory_safe
  WITH (security_invoker = true) AS
  SELECT id, org_id, branch_id, full_name, role, commission_cut_pct, commission_chemical_pct, commission_product_pct, active
  FROM staff_accounts
  WHERE org_id = app_jwt_org_id();

-- ============================================================================
-- 6. COMPLETE MULTI-TENANT & BRANCH ROW-LEVEL SECURITY (ALL 15/15 TABLES)
-- Uses app_metadata.app_role to avoid colliding with Supabase built-in 'role'
-- ============================================================================
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxpayers ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE pos_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE pos_ticket_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE commission_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE einvoice_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE pos_chairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION app_jwt_sub() RETURNS TEXT LANGUAGE SQL STABLE AS $$
  SELECT COALESCE(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '');
$$;

CREATE OR REPLACE FUNCTION app_jwt_org_id() RETURNS TEXT LANGUAGE SQL STABLE AS $$
  SELECT COALESCE(
    current_setting('request.jwt.claims', true)::jsonb -> 'app_metadata' ->> 'org_id',
    current_setting('request.jwt.claims', true)::jsonb ->> 'org_id',
    ''
  );
$$;

CREATE OR REPLACE FUNCTION app_jwt_app_role() RETURNS TEXT LANGUAGE SQL STABLE AS $$
  SELECT COALESCE(
    current_setting('request.jwt.claims', true)::jsonb -> 'app_metadata' ->> 'app_role',
    current_setting('request.jwt.claims', true)::jsonb ->> 'app_role',
    'guest'
  );
$$;

CREATE OR REPLACE FUNCTION app_jwt_branch_id() RETURNS TEXT LANGUAGE SQL STABLE AS $$
  SELECT COALESCE(
    current_setting('request.jwt.claims', true)::jsonb -> 'app_metadata' ->> 'branch_id',
    current_setting('request.jwt.claims', true)::jsonb ->> 'branch_id',
    ''
  );
$$;

-- Org-scoped read/admin policies
DROP POLICY IF EXISTS organizations_select_policy ON organizations;
CREATE POLICY organizations_select_policy ON organizations
  FOR SELECT USING (id = app_jwt_org_id());

DROP POLICY IF EXISTS taxpayers_select_policy ON taxpayers;
CREATE POLICY taxpayers_select_policy ON taxpayers
  FOR SELECT USING (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager', 'cashier'));

DROP POLICY IF EXISTS taxpayers_admin_write_policy ON taxpayers;
CREATE POLICY taxpayers_admin_write_policy ON taxpayers
  FOR ALL USING (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss'))
  WITH CHECK (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss'));

DROP POLICY IF EXISTS branches_select_policy ON branches;
CREATE POLICY branches_select_policy ON branches
  FOR SELECT USING (org_id = app_jwt_org_id());

DROP POLICY IF EXISTS branches_admin_write_policy ON branches;
CREATE POLICY branches_admin_write_policy ON branches
  FOR ALL USING (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss'))
  WITH CHECK (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss'));

DROP POLICY IF EXISTS services_select_policy ON services;
CREATE POLICY services_select_policy ON services
  FOR SELECT USING (org_id = app_jwt_org_id());

DROP POLICY IF EXISTS services_admin_write_policy ON services;
CREATE POLICY services_admin_write_policy ON services
  FOR ALL USING (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss'))
  WITH CHECK (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss'));

DROP POLICY IF EXISTS staff_accounts_select_policy ON staff_accounts;
CREATE POLICY staff_accounts_select_policy ON staff_accounts
  FOR SELECT USING (
    org_id = app_jwt_org_id()
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS staff_accounts_admin_write_policy ON staff_accounts;
CREATE POLICY staff_accounts_admin_write_policy ON staff_accounts
  FOR ALL USING (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss'))
  WITH CHECK (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss'));

-- Branch-isolated operational tables
DROP POLICY IF EXISTS appointments_branch_select ON appointments;
CREATE POLICY appointments_branch_select ON appointments
  FOR SELECT USING (
    org_id = app_jwt_org_id()
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS appointments_branch_write ON appointments;
CREATE POLICY appointments_branch_write ON appointments
  FOR INSERT WITH CHECK (
    org_id = app_jwt_org_id()
    AND (
      app_jwt_app_role() IN ('super_admin', 'boss')
      OR branch_id = app_jwt_branch_id()
    )
  );

DROP POLICY IF EXISTS appointments_branch_update ON appointments;
CREATE POLICY appointments_branch_update ON appointments
  FOR UPDATE USING (
    org_id = app_jwt_org_id()
    AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager', 'cashier', 'stylist', 'color_perm_master')
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS consent_records_policy ON consent_records;
CREATE POLICY consent_records_policy ON consent_records
  FOR SELECT USING (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager'));

DROP POLICY IF EXISTS consent_records_insert ON consent_records;
CREATE POLICY consent_records_insert ON consent_records
  FOR INSERT WITH CHECK (
    org_id = app_jwt_org_id()
    AND (
      app_jwt_app_role() IN ('super_admin', 'boss')
      OR branch_id = app_jwt_branch_id()
    )
  );

DROP POLICY IF EXISTS pos_tickets_select_policy ON pos_tickets;
CREATE POLICY pos_tickets_select_policy ON pos_tickets
  FOR SELECT USING (
    org_id = app_jwt_org_id()
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS pos_tickets_write_policy ON pos_tickets;
CREATE POLICY pos_tickets_write_policy ON pos_tickets
  FOR INSERT WITH CHECK (
    org_id = app_jwt_org_id()
    AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager', 'cashier', 'stylist', 'color_perm_master')
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS pos_tickets_update_policy ON pos_tickets;
CREATE POLICY pos_tickets_update_policy ON pos_tickets
  FOR UPDATE USING (
    org_id = app_jwt_org_id()
    AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager', 'cashier')
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS pos_ticket_items_select_policy ON pos_ticket_items;
CREATE POLICY pos_ticket_items_select_policy ON pos_ticket_items
  FOR SELECT USING (
    org_id = app_jwt_org_id()
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS pos_ticket_items_insert_policy ON pos_ticket_items;
CREATE POLICY pos_ticket_items_insert_policy ON pos_ticket_items
  FOR INSERT WITH CHECK (
    org_id = app_jwt_org_id()
    AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager', 'cashier', 'stylist', 'color_perm_master')
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

-- Append-only ledger policies (SELECT + INSERT only; UPDATE/DELETE forbidden by policy AND trigger)
DROP POLICY IF EXISTS payment_ledger_select_policy ON payment_ledger;
CREATE POLICY payment_ledger_select_policy ON payment_ledger
  FOR SELECT USING (
    org_id = app_jwt_org_id()
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS payment_ledger_insert_policy ON payment_ledger;
CREATE POLICY payment_ledger_insert_policy ON payment_ledger
  FOR INSERT WITH CHECK (
    org_id = app_jwt_org_id()
    AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager', 'cashier')
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS commissions_select_policy ON commission_ledger;
CREATE POLICY commissions_select_policy ON commission_ledger
  FOR SELECT USING (
    org_id = app_jwt_org_id()
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS commissions_insert_policy ON commission_ledger;
CREATE POLICY commissions_insert_policy ON commission_ledger
  FOR INSERT WITH CHECK (
    org_id = app_jwt_org_id()
    AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager', 'cashier')
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS einvoice_jobs_policy ON einvoice_jobs;
CREATE POLICY einvoice_jobs_policy ON einvoice_jobs
  FOR SELECT USING (
    org_id = app_jwt_org_id()
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS einvoice_jobs_insert_policy ON einvoice_jobs;
CREATE POLICY einvoice_jobs_insert_policy ON einvoice_jobs
  FOR INSERT WITH CHECK (
    org_id = app_jwt_org_id()
    AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager', 'cashier')
    AND (
      app_jwt_app_role() IN ('super_admin', 'boss')
      OR branch_id = app_jwt_branch_id()
    )
  );

DROP POLICY IF EXISTS pos_chairs_select_policy ON pos_chairs;
CREATE POLICY pos_chairs_select_policy ON pos_chairs
  FOR SELECT USING (
    org_id = app_jwt_org_id()
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS pos_chairs_write_policy ON pos_chairs;
CREATE POLICY pos_chairs_write_policy ON pos_chairs
  FOR ALL USING (
    org_id = app_jwt_org_id()
    AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager', 'cashier', 'stylist', 'color_perm_master')
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  )
  WITH CHECK (
    org_id = app_jwt_org_id()
    AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager', 'cashier', 'stylist', 'color_perm_master')
    AND (app_jwt_app_role() IN ('super_admin', 'boss') OR branch_id = app_jwt_branch_id())
  );

DROP POLICY IF EXISTS webhook_events_admin_select ON webhook_events;
CREATE POLICY webhook_events_admin_select ON webhook_events
  FOR SELECT USING (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss'));

DROP POLICY IF EXISTS audit_events_select_policy ON audit_events;
CREATE POLICY audit_events_select_policy ON audit_events
  FOR SELECT USING (org_id = app_jwt_org_id() AND app_jwt_app_role() IN ('super_admin', 'boss'));

DROP POLICY IF EXISTS audit_events_insert_policy ON audit_events;
CREATE POLICY audit_events_insert_policy ON audit_events
  FOR INSERT WITH CHECK (
    org_id = app_jwt_org_id()
    AND actor_staff_id = app_jwt_sub()
    AND actor_role = app_jwt_app_role()
    AND app_jwt_app_role() IN ('super_admin', 'boss', 'store_manager', 'cashier', 'stylist', 'color_perm_master', 'security')
    AND (
      app_jwt_app_role() IN ('super_admin', 'boss')
      OR branch_id = app_jwt_branch_id()
    )
  );
