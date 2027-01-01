import {
  CASHIER_ROLES,
  HQ_ROLES,
  JwtClaims,
  MANAGER_ROLES,
  POS_ROLES,
  WorkerEnv,
  canAccessBranch,
  runAtomicBatch,
} from '../types';
import { derivePinHash, signJwtHs256, timingSafeEqualStr, verifyJwtHs256 } from '../crypto';
import { getVnNowParts, jsonResponse, randomId } from '../http';

const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;
const SESSION_TTL_SEC = 8 * 60 * 60;

async function requireStaffJwt(request: Request, env: WorkerEnv): Promise<JwtClaims | null> {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const claims = await verifyJwtHs256(authHeader.slice(7).trim(), env.JWT_SIGNING_SECRET);
  if (!claims || !POS_ROLES.has(claims.app_role)) return null;
  if (env.DB) {
    const live = await env.DB.prepare(
      'SELECT active, role, branch_id, org_id FROM staff_accounts WHERE id = ?'
    )
      .bind(claims.sub)
      .first<{ active: number; role: string; branch_id: string; org_id: string }>();
    if (!live || Number(live.active) !== 1 || !POS_ROLES.has(live.role) || live.org_id !== claims.org_id) {
      return null;
    }
    return { ...claims, app_role: live.role, branch_id: live.branch_id };
  }
  return claims;
}

async function isBranchOwnedByOrg(db: NonNullable<WorkerEnv['DB']>, branchId: string, orgId: string): Promise<boolean> {
  const row = await db
    .prepare('SELECT id FROM branches WHERE id = ? AND org_id = ?')
    .bind(branchId, orgId)
    .first<{ id: string }>();
  return Boolean(row);
}

export async function handleStaffRoutes(
  request: Request,
  url: URL,
  env: WorkerEnv,
  allowedOrigin: string
): Promise<Response | null> {
  // 1. PBKDF2-SHA256 Staff Login + D1 Persistent Lockout + HS256 JWT
  if (url.pathname === '/api/v1/auth/login' && request.method === 'POST') {
    if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
    if (!env.JWT_SIGNING_SECRET || env.JWT_SIGNING_SECRET.length < 16) {
      return jsonResponse({ ok: false, error: 'JWT_SECRET_NOT_CONFIGURED' }, 503, allowedOrigin);
    }
    try {
      const body = (await request.json()) as { staffId?: string; pin?: string };
      const staffId = String(body.staffId || '').trim();
      const pin = String(body.pin || '').trim();
      if (!staffId || !/^\d{4,8}$/.test(pin)) return jsonResponse({ ok: false, error: 'INVALID_CREDENTIALS' }, 401, allowedOrigin);

      const nowMs = Date.now();
      const lockUntilMs = nowMs + LOCKOUT_MS;
      // Atomic pre-increment attempt reservation: prevents concurrent brute-force race conditions
      const attemptState = await env.DB.prepare(
        `INSERT INTO pin_lockouts (staff_id, attempts, locked_until_ms, updated_at)
         VALUES (?, 1, 0, datetime('now'))
         ON CONFLICT(staff_id) DO UPDATE SET
           attempts = CASE
             WHEN pin_lockouts.locked_until_ms > ? THEN pin_lockouts.attempts
             WHEN pin_lockouts.locked_until_ms > 0 AND pin_lockouts.locked_until_ms <= ? THEN 1
             ELSE pin_lockouts.attempts + 1
           END,
           locked_until_ms = CASE
             WHEN pin_lockouts.locked_until_ms > ? THEN pin_lockouts.locked_until_ms
             WHEN (CASE WHEN pin_lockouts.locked_until_ms > 0 AND pin_lockouts.locked_until_ms <= ? THEN 1 ELSE pin_lockouts.attempts + 1 END) >= ?
             THEN ?
             ELSE 0
           END,
           updated_at = datetime('now')
         RETURNING attempts, locked_until_ms`
      )
        .bind(staffId, nowMs, nowMs, nowMs, nowMs, MAX_PIN_ATTEMPTS, lockUntilMs)
        .first<{ attempts: number; locked_until_ms: number }>();

      if (attemptState && Number(attemptState.locked_until_ms) > nowMs && Number(attemptState.attempts) >= MAX_PIN_ATTEMPTS) {
        return jsonResponse(
          { ok: false, error: 'ACCOUNT_LOCKED', retryAfterSec: Math.ceil((Number(attemptState.locked_until_ms) - nowMs) / 1000) },
          429,
          allowedOrigin
        );
      }

      const staff = await env.DB.prepare(
        'SELECT id, org_id, branch_id, full_name, role, pin_salt, pin_hash, active FROM staff_accounts WHERE id = ?'
      )
        .bind(staffId)
        .first<{
          id: string;
          org_id: string;
          branch_id: string;
          full_name: string;
          role: string;
          pin_salt: string;
          pin_hash: string;
          active: number;
        }>();

      if (!staff || Number(staff.active) !== 1) {
        await derivePinHash(pin, 'lb_dummy_timing_salt_v7');
        return jsonResponse({ ok: false, error: 'INVALID_CREDENTIALS' }, 401, allowedOrigin);
      }

      const candidate = await derivePinHash(pin, staff.pin_salt);
      if (!timingSafeEqualStr(candidate, staff.pin_hash)) {
        return jsonResponse({ ok: false, error: 'INVALID_CREDENTIALS' }, 401, allowedOrigin);
      }

      // Only clear lockout if account was NOT locked concurrently by another failed burst
      const clearRes = await env.DB.prepare(
        'DELETE FROM pin_lockouts WHERE staff_id = ? AND (locked_until_ms = 0 OR locked_until_ms <= ?)'
      )
        .bind(staffId, Date.now())
        .run();
      if (Number(clearRes.meta?.changes ?? 0) === 0) {
        const recheck = await env.DB.prepare('SELECT locked_until_ms FROM pin_lockouts WHERE staff_id = ?')
          .bind(staffId)
          .first<{ locked_until_ms: number }>();
        if (recheck && Number(recheck.locked_until_ms) > Date.now()) {
          return jsonResponse({ ok: false, error: 'ACCOUNT_LOCKED' }, 429, allowedOrigin);
        }
      }
      const claims: JwtClaims = {
        sub: staff.id,
        org_id: staff.org_id,
        app_role: staff.role,
        branch_id: staff.branch_id,
        exp: Math.floor(nowMs / 1000) + SESSION_TTL_SEC,
      };
      const token = await signJwtHs256(claims, env.JWT_SIGNING_SECRET);
      return jsonResponse({ ok: true, token, claims, name: staff.full_name }, 200, allowedOrigin);
    } catch {
      return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400, allowedOrigin);
    }
  }

  // 2. Two-Way Pull Sync: Branch-Scoped Live State Snapshot for Multi-Device POS / HQ
  if (url.pathname === '/api/v1/staff/state' && request.method === 'GET') {
    if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
    const claims = await requireStaffJwt(request, env);
    if (!claims) return jsonResponse({ ok: false, error: 'UNAUTHORIZED' }, 401, allowedOrigin);

    const requestedBranch = url.searchParams.get('branchId') || claims.branch_id;
    const isHq = HQ_ROLES.has(claims.app_role) || claims.branch_id === 'all';
    if (!isHq && requestedBranch !== claims.branch_id) {
      return jsonResponse({ ok: false, error: 'FORBIDDEN_BRANCH' }, 403, allowedOrigin);
    }
    const vn = getVnNowParts();
    const scopeAll = isHq && requestedBranch === 'all';

    const [bookings, tickets, shifts, inventory, announcements, feedbacks, branches, staffRows, chairs, artRows, configRows, customerProfiles] = await Promise.all([
      scopeAll
        ? env.DB.prepare('SELECT * FROM appointments WHERE org_id = ? AND business_date >= ? ORDER BY created_at_iso DESC LIMIT 200')
            .bind(claims.org_id, vn.date)
            .all()
        : env.DB.prepare('SELECT * FROM appointments WHERE org_id = ? AND branch_id = ? AND business_date >= ? ORDER BY created_at_iso DESC LIMIT 120')
            .bind(claims.org_id, requestedBranch, vn.date)
            .all(),
      scopeAll
        ? env.DB.prepare('SELECT * FROM pos_tickets WHERE org_id = ? AND business_date = ? ORDER BY created_at_iso DESC LIMIT 200')
            .bind(claims.org_id, vn.date)
            .all()
        : env.DB.prepare('SELECT * FROM pos_tickets WHERE org_id = ? AND branch_id = ? AND business_date = ? ORDER BY created_at_iso DESC LIMIT 120')
            .bind(claims.org_id, requestedBranch, vn.date)
            .all(),
      scopeAll
        ? env.DB.prepare('SELECT * FROM cash_shifts WHERE org_id = ? ORDER BY opened_at_iso DESC LIMIT 40').bind(claims.org_id).all()
        : env.DB.prepare('SELECT * FROM cash_shifts WHERE org_id = ? AND branch_id = ? ORDER BY opened_at_iso DESC LIMIT 15')
            .bind(claims.org_id, requestedBranch)
            .all(),
      scopeAll
        ? env.DB.prepare('SELECT * FROM inventory_stock WHERE org_id = ? ORDER BY branch_id, service_id').bind(claims.org_id).all()
        : env.DB.prepare('SELECT * FROM inventory_stock WHERE org_id = ? AND branch_id = ?').bind(claims.org_id, requestedBranch).all(),
      env.DB.prepare('SELECT * FROM announcements WHERE org_id = ? ORDER BY created_at_iso DESC LIMIT 20').bind(claims.org_id).all(),
      isHq
        ? env.DB.prepare('SELECT * FROM feedbacks WHERE org_id = ? ORDER BY created_at_iso DESC LIMIT 50').bind(claims.org_id).all()
        : Promise.resolve({ results: [], success: true }),
      env.DB.prepare(
        'SELECT id, code, city, city_name, name, short_name, address, phone, google_map_url, chairs_count, target_daily_revenue, opening_hours, status, taxpayer_id FROM branches WHERE org_id = ? ORDER BY rowid'
      ).bind(claims.org_id).all(),
      scopeAll
        ? env.DB.prepare(
            'SELECT id, branch_id, full_name, title_vi, title_en, role, base_salary, commission_cut_pct, commission_chemical_pct, commission_product_pct, active FROM staff_accounts WHERE org_id = ?'
          ).bind(claims.org_id).all()
        : env.DB.prepare(
            "SELECT id, branch_id, full_name, title_vi, title_en, role, base_salary, commission_cut_pct, commission_chemical_pct, commission_product_pct, active FROM staff_accounts WHERE org_id = ? AND (branch_id = ? OR branch_id = 'all')"
          ).bind(claims.org_id, requestedBranch).all(),
      scopeAll
        ? env.DB.prepare('SELECT * FROM pos_chairs WHERE org_id = ? ORDER BY branch_id, chair_number').bind(claims.org_id).all()
        : env.DB.prepare('SELECT * FROM pos_chairs WHERE org_id = ? AND branch_id = ? ORDER BY chair_number')
            .bind(claims.org_id, requestedBranch)
            .all(),
      env.DB.prepare('SELECT * FROM art_showcase WHERE org_id = ? ORDER BY created_at_iso DESC').bind(claims.org_id).all(),
      env.DB.prepare("SELECT key, value_json FROM app_config WHERE org_id = ? AND key IN ('module_settings', 'hall_of_fame')").bind(claims.org_id).all(),
      scopeAll
        ? env.DB.prepare('SELECT phone, full_name, last_branch_id, crm_note, last_before_photo_url, last_after_photo_url, visits_count, total_spent_vnd, updated_at_iso FROM customer_profiles WHERE org_id = ? ORDER BY updated_at_iso DESC LIMIT 200')
            .bind(claims.org_id)
            .all()
        : env.DB.prepare('SELECT phone, full_name, last_branch_id, crm_note, last_before_photo_url, last_after_photo_url, visits_count, total_spent_vnd, updated_at_iso FROM customer_profiles WHERE org_id = ? AND (last_branch_id = ? OR last_branch_id IS NULL) ORDER BY updated_at_iso DESC LIMIT 120')
            .bind(claims.org_id, requestedBranch)
            .all(),
    ]);

    return jsonResponse(
      {
        ok: true,
        vnDate: vn.date,
        bookings: bookings.results,
        tickets: tickets.results,
        shifts: shifts.results,
        inventory: inventory.results,
        announcements: announcements.results,
        feedbacks: feedbacks.results,
        branches: branches.results,
        staff: staffRows.results,
        chairs: chairs.results,
        artShowcase: artRows.results.filter((a) => !a.deleted_at),
        deletedArtIds: artRows.results.filter((a) => Boolean(a.deleted_at)).map((a) => String(a.id)),
        config: configRows.results,
        customerProfiles: customerProfiles.results,
      },
      200,
      allowedOrigin
    );
  }

  // 3. Atomic Two-Way Push Sync (DB.batch + State-Downgrade Guard + Retail Stock Deduction)
  if (url.pathname === '/api/v1/staff/sync' && request.method === 'POST') {
    if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
    const claims = await requireStaffJwt(request, env);
    if (!claims) return jsonResponse({ ok: false, error: 'UNAUTHORIZED' }, 401, allowedOrigin);
    try {
      const body = (await request.json()) as {
        mutations?: Array<{ id: string; idempotencyKey: string; endpoint: string; branchId: string; payload: Record<string, unknown> }>;
      };
      const mutations = Array.isArray(body.mutations) ? body.mutations.slice(0, 50) : [];
      const syncedIds: string[] = [];

      for (const m of mutations) {
        if (!m || !m.payload || typeof m.payload !== 'object') continue;
        const envelopeBranchId = String(m.branchId || '').trim();
        if (!envelopeBranchId || !canAccessBranch(claims, envelopeBranchId)) continue;
        if (!(await isBranchOwnedByOrg(env.DB, envelopeBranchId, claims.org_id))) continue;

        if (m.endpoint === '/api/v1/pos/tickets' || m.endpoint === '/api/v1/pos/payments') {
          const p = m.payload;
          const payloadBranchId = String(p.branchId || '').trim();
          if (!payloadBranchId || payloadBranchId !== envelopeBranchId || !canAccessBranch(claims, payloadBranchId)) continue;
          const status = String(p.status || 'checkout_pending');
          // Strictly forbid setting refunded/voided through ticket sync (must go through /api/v1/pos/refunds with MANAGER_ROLES)
          if (status !== 'checkout_pending' && status !== 'payment_pending' && status !== 'paid') {
            continue;
          }
          if ((m.endpoint === '/api/v1/pos/payments' || status === 'paid') && !CASHIER_ROLES.has(claims.app_role)) {
            continue;
          }
          const subtotal = Number(p.subtotal ?? -1);
          const discount = Number(p.discountAmount ?? -1);
          const tip = Number(p.tipAmount ?? -1);
          const total = Number(p.totalAmount ?? -1);
          const cashPart = Number(p.cashPart ?? 0);
          const transferPart = Number(p.transferPart ?? 0);
          const cardPart = Number(p.cardPart ?? 0);
          if (
            !Number.isInteger(subtotal) || subtotal < 0 ||
            !Number.isInteger(discount) || discount < 0 || discount > subtotal ||
            !Number.isInteger(tip) || tip < 0 ||
            !Number.isInteger(total) || total !== subtotal - discount + tip ||
            !Number.isInteger(cashPart) || cashPart < 0 ||
            !Number.isInteger(transferPart) || transferPart < 0 ||
            !Number.isInteger(cardPart) || cardPart < 0
          ) {
            continue;
          }
          if (status === 'paid' && cashPart + transferPart + cardPart !== total) continue;

          // Reject replays against already-finalized tickets before building batch statements
          const existingTk = await env.DB.prepare('SELECT status FROM pos_tickets WHERE id = ? AND org_id = ?')
            .bind(String(p.id), claims.org_id)
            .first<{ status: string }>();
          if (existingTk && existingTk.status !== 'checkout_pending' && existingTk.status !== 'payment_pending') {
            continue;
          }

          const crmNote = String(p.crmNote || '').trim().slice(0, 400);
          const beforePhotoUrl = typeof p.beforePhotoUrl === 'string' && p.beforePhotoUrl.startsWith('data:image/') && p.beforePhotoUrl.length < 180_000 ? p.beforePhotoUrl : null;
          const afterPhotoUrl = typeof p.afterPhotoUrl === 'string' && p.afterPhotoUrl.startsWith('data:image/') && p.afterPhotoUrl.length < 180_000 ? p.afterPhotoUrl : null;

          // Single atomic transaction batch: ticket upsert + payment ledger + idempotent exact-delta inventory & CRM profile update
          const ticketUpsertStmt = env.DB.prepare(
            `INSERT INTO pos_tickets (
              id, org_id, branch_id, taxpayer_id, receipt_code, business_date, chair_number,
              booking_id, primary_stylist_id, customer_name, customer_phone, items_json,
              subtotal_vnd, discount_vnd, voucher_code, tip_vnd, total_vnd, status,
              payment_method, cash_part_vnd, transfer_part_vnd, card_part_vnd, idempotency_key,
              einvoice_status, reprint_count, revision, created_at_iso, paid_at_iso, paid_by_staff_id,
              crm_note, before_photo_url, after_photo_url
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              items_json = excluded.items_json,
              subtotal_vnd = excluded.subtotal_vnd,
              discount_vnd = excluded.discount_vnd,
              tip_vnd = excluded.tip_vnd,
              total_vnd = excluded.total_vnd,
              status = excluded.status,
              payment_method = excluded.payment_method,
              cash_part_vnd = excluded.cash_part_vnd,
              transfer_part_vnd = excluded.transfer_part_vnd,
              card_part_vnd = excluded.card_part_vnd,
              paid_at_iso = excluded.paid_at_iso,
              paid_by_staff_id = excluded.paid_by_staff_id,
              reprint_count = excluded.reprint_count,
              crm_note = CASE WHEN excluded.crm_note != '' THEN excluded.crm_note ELSE pos_tickets.crm_note END,
              before_photo_url = COALESCE(excluded.before_photo_url, pos_tickets.before_photo_url),
              after_photo_url = COALESCE(excluded.after_photo_url, pos_tickets.after_photo_url),
              revision = excluded.revision
            WHERE excluded.revision >= pos_tickets.revision
              AND pos_tickets.org_id = excluded.org_id
              AND pos_tickets.branch_id = excluded.branch_id
              AND pos_tickets.status IN ('checkout_pending', 'payment_pending')`
          ).bind(
            String(p.id),
            claims.org_id,
            payloadBranchId,
            String(p.taxpayerId || 'tp_hcm_central'),
            String(p.receiptCode),
            String(p.businessDate),
            p.chairNumber ?? null,
            p.bookingId ?? null,
            String(p.primaryStylistId),
            String(p.customerName || 'Khách tại tiệm'),
            String(p.customerPhone || ''),
            JSON.stringify(p.items || []),
            subtotal,
            discount,
            p.voucherCode ?? null,
            tip,
            total,
            status,
            p.paymentMethod ?? null,
            cashPart,
            transferPart,
            cardPart,
            String(p.idempotencyKey),
            String(p.eInvoiceStatus || 'not_required'),
            Number(p.reprintCount || 0),
            Number(p.revision || 1),
            String(p.createdAtIso || new Date().toISOString()),
            status === 'paid' ? String(p.paidAtIso || new Date().toISOString()) : null,
            status === 'paid' ? String(p.paidByStaffId || claims.sub) : null,
            crmNote,
            beforePhotoUrl,
            afterPhotoUrl
          );

          const batchStmts = [ticketUpsertStmt];
          const cleanPhone = String(p.customerPhone || '').replace(/[\s.-]/g, '');
          if (status === 'paid') {
            const payLedgerId = randomId('pay');
            batchStmts.push(
              env.DB.prepare(
                `INSERT INTO payment_ledger (
                  id, org_id, branch_id, taxpayer_id, ticket_id, event_type, method, amount_vnd, idempotency_key, actor_staff_id
                ) SELECT ?, ?, ?, ?, ?, 'settlement', ?, ?, ?, ? WHERE changes() = 1`
              ).bind(
                payLedgerId,
                claims.org_id,
                payloadBranchId,
                String(p.taxpayerId || 'tp_hcm_central'),
                String(p.id),
                String(p.paymentMethod || 'cash'),
                total,
                `sync_pay_${String(p.idempotencyKey)}`,
                claims.sub
              )
            );
            // Idempotently update customer CRM & Loyalty ONLY when this transaction inserted a fresh payment_ledger row
            if (/^0\d{8,10}$/.test(cleanPhone)) {
              const nowIso = new Date().toISOString();
              batchStmts.push(
                env.DB.prepare(
                  `INSERT INTO customer_profiles (
                    org_id, phone, full_name, last_branch_id, crm_note, last_before_photo_url, last_after_photo_url, visits_count, total_spent_vnd, updated_at_iso
                  ) SELECT ?, ?, ?, ?, ?, ?, ?, 1, ?, ?
                    WHERE EXISTS (SELECT 1 FROM payment_ledger WHERE id = ? AND org_id = ? AND branch_id = ?)
                  ON CONFLICT(org_id, phone) DO UPDATE SET
                    full_name = CASE WHEN excluded.full_name != '' THEN excluded.full_name ELSE customer_profiles.full_name END,
                    last_branch_id = excluded.last_branch_id,
                    crm_note = CASE WHEN excluded.crm_note != '' THEN excluded.crm_note ELSE customer_profiles.crm_note END,
                    last_before_photo_url = COALESCE(excluded.last_before_photo_url, customer_profiles.last_before_photo_url),
                    last_after_photo_url = COALESCE(excluded.last_after_photo_url, customer_profiles.last_after_photo_url),
                    visits_count = customer_profiles.visits_count + 1,
                    total_spent_vnd = customer_profiles.total_spent_vnd + excluded.total_spent_vnd,
                    updated_at_iso = excluded.updated_at_iso`
                ).bind(
                  claims.org_id,
                  cleanPhone,
                  String(p.customerName || ''),
                  payloadBranchId,
                  crmNote,
                  beforePhotoUrl,
                  afterPhotoUrl,
                  total,
                  nowIso,
                  payLedgerId,
                  claims.org_id,
                  payloadBranchId
                )
              );
            }
            // Deduct retail SKU inventory ONLY when THIS transaction's fresh payLedgerId was inserted
            const items = Array.isArray(p.items) ? (p.items as Array<{ category?: string; serviceId?: string; qty?: number }>) : [];
            for (let idx = 0; idx < items.length; idx += 1) {
              const it = items[idx];
              if (it.category === 'retail' && it.serviceId && Number(it.qty) > 0) {
                const qty = Math.floor(Number(it.qty));
                const ledgerId = `invl_${String(p.id)}_${idx}`;
                batchStmts.push(
                  env.DB.prepare(
                    `INSERT INTO inventory_ledger (id, org_id, branch_id, service_id, delta_qty, reason, ref_ticket_id, actor_staff_id)
                     SELECT ?, ?, ?, ?, -MIN(qty_on_hand, ?), 'pos_sale', ?, ?
                     FROM inventory_stock
                     WHERE org_id = ? AND branch_id = ? AND service_id = ? AND qty_on_hand > 0
                       AND EXISTS (SELECT 1 FROM payment_ledger WHERE id = ? AND org_id = ? AND branch_id = ?)`
                  ).bind(
                    ledgerId,
                    claims.org_id,
                    payloadBranchId,
                    it.serviceId,
                    qty,
                    String(p.id),
                    claims.sub,
                    claims.org_id,
                    payloadBranchId,
                    it.serviceId,
                    payLedgerId,
                    claims.org_id,
                    payloadBranchId
                  ),
                  env.DB.prepare(
                    `UPDATE inventory_stock
                     SET qty_on_hand = MAX(0, qty_on_hand - ?), updated_at = datetime('now')
                     WHERE org_id = ? AND branch_id = ? AND service_id = ? AND changes() = 1`
                  ).bind(qty, claims.org_id, payloadBranchId, it.serviceId)
                );
              }
            }
          }

          const batchResults = await runAtomicBatch(env.DB, batchStmts);
          if (Number(batchResults[0]?.meta?.changes ?? 0) === 0) continue;
          syncedIds.push(m.id);
        } else if (m.endpoint === '/api/v1/pos/refunds') {
          const p = m.payload;
          if (!MANAGER_ROLES.has(claims.app_role)) continue;
          const targetTicket = await env.DB.prepare(
            "SELECT id, taxpayer_id, total_vnd, cash_part_vnd, payment_method, idempotency_key FROM pos_tickets WHERE id = ? AND org_id = ? AND branch_id = ? AND status = 'paid'"
          )
            .bind(String(p.ticketId), claims.org_id, envelopeBranchId)
            .first<{ id: string; taxpayer_id: string; total_vnd: number; cash_part_vnd: number; payment_method: string | null; idempotency_key: string }>();
          if (!targetTicket) continue;
          const isSplitWithCash = targetTicket.payment_method === 'split' && Number(targetTicket.cash_part_vnd) > 0;
          const refundLedgerMethod = isSplitWithCash ? 'cash' : (targetTicket.payment_method || 'cash');
          const refundLedgerAmount = isSplitWithCash ? -Number(targetTicket.cash_part_vnd) : -Number(targetTicket.total_vnd);
          // Single atomic transaction batch for refund state transition + strict negative payment ledger entry
          const [refUpd] = await runAtomicBatch(env.DB, [
            env.DB.prepare(
              "UPDATE pos_tickets SET status = 'refunded', revision = revision + 1 WHERE id = ? AND org_id = ? AND branch_id = ? AND status = 'paid'"
            ).bind(targetTicket.id, claims.org_id, envelopeBranchId),
            env.DB.prepare(
              `INSERT INTO payment_ledger (
                id, org_id, branch_id, taxpayer_id, ticket_id, event_type, method, amount_vnd, idempotency_key, actor_staff_id
              ) SELECT ?, ?, ?, ?, ?, 'refund', ?, ?, ?, ? WHERE changes() = 1`
            ).bind(
              randomId('pay_ref'),
              claims.org_id,
              envelopeBranchId,
              targetTicket.taxpayer_id,
              targetTicket.id,
              refundLedgerMethod,
              refundLedgerAmount,
              `sync_ref_${targetTicket.idempotency_key}`,
              claims.sub
            ),
          ]);
          if (Number(refUpd?.meta?.changes ?? 0) === 1) {
            syncedIds.push(m.id);
          }
        } else if (m.endpoint === '/api/v1/pos/chairs') {
          const p = m.payload;
          const chairId = String(p.id || '').trim();
          const chairBranchId = String(p.branchId || '').trim();
          const chairNum = Number(p.chairNumber || 0);
          const chairStatus = String(p.status || 'available');
          if (!chairId || chairBranchId !== envelopeBranchId || !Number.isInteger(chairNum) || chairNum < 1) continue;
          if (chairStatus !== 'available' && chairStatus !== 'serving' && chairStatus !== 'chemical_processing') continue;
          await env.DB.prepare(
            `INSERT INTO pos_chairs (id, org_id, branch_id, chair_number, status, stylist_id, client_name, started_at_iso, chemical_ends_at_iso)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               status = excluded.status,
               stylist_id = excluded.stylist_id,
               client_name = excluded.client_name,
               started_at_iso = excluded.started_at_iso,
               chemical_ends_at_iso = excluded.chemical_ends_at_iso
             WHERE pos_chairs.org_id = excluded.org_id AND pos_chairs.branch_id = excluded.branch_id`
          )
            .bind(
              chairId,
              claims.org_id,
              envelopeBranchId,
              chairNum,
              chairStatus,
              p.stylistId ? String(p.stylistId) : null,
              p.clientName ? String(p.clientName).slice(0, 80) : null,
              p.startedAtIso ? String(p.startedAtIso) : null,
              p.chemicalEndsAtIso ? String(p.chemicalEndsAtIso) : null
            )
            .run();
          syncedIds.push(m.id);
        } else if (m.endpoint === '/api/v1/pos/inventory') {
          if (!CASHIER_ROLES.has(claims.app_role)) continue;
          const p = m.payload;
          const serviceId = String(p.serviceId || '').trim();
          const deltaQty = Number(p.deltaQty ?? 0);
          if (!serviceId || !Number.isInteger(deltaQty) || deltaQty === 0) continue;
          const ledgerId = `invadj_${String(m.idempotencyKey).slice(0, 32)}`;
          await runAtomicBatch(env.DB, [
            env.DB.prepare(
              `INSERT OR IGNORE INTO inventory_ledger (id, org_id, branch_id, service_id, delta_qty, reason, ref_ticket_id, actor_staff_id)
               VALUES (?, ?, ?, ?, ?, 'manual_restock', NULL, ?)`
            ).bind(ledgerId, claims.org_id, envelopeBranchId, serviceId, deltaQty, claims.sub),
            env.DB.prepare(
              `UPDATE inventory_stock
               SET qty_on_hand = MAX(0, qty_on_hand + ?), updated_at = datetime('now')
               WHERE org_id = ? AND branch_id = ? AND service_id = ? AND changes() = 1`
            ).bind(deltaQty, claims.org_id, envelopeBranchId, serviceId),
          ]);
          syncedIds.push(m.id);
        }
      }

      return jsonResponse({ ok: true, syncedIds, count: syncedIds.length }, 200, allowedOrigin);
    } catch (err) {
      return jsonResponse({ ok: false, error: err instanceof Error ? err.message : 'SYNC_FAILED' }, 400, allowedOrigin);
    }
  }

  // 4. Cash Shift Open / Close Reconciliation (Kiểm Két Đầu Ca - Cuối Ca)
  if (url.pathname === '/api/v1/staff/shifts' && request.method === 'POST') {
    if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
    const claims = await requireStaffJwt(request, env);
    if (!claims || !CASHIER_ROLES.has(claims.app_role)) return jsonResponse({ ok: false, error: 'FORBIDDEN_ROLE' }, 403, allowedOrigin);
    try {
      const body = (await request.json()) as Record<string, unknown>;
      const action = String(body.action || '');
      const branchId = String(body.branchId || '').trim();
      if (!branchId || !canAccessBranch(claims, branchId) || !(await isBranchOwnedByOrg(env.DB, branchId, claims.org_id))) {
        return jsonResponse({ ok: false, error: 'FORBIDDEN_BRANCH' }, 403, allowedOrigin);
      }
      const vn = getVnNowParts();
      const nowIso = new Date().toISOString();

      if (action === 'open') {
        const openingCash = Number(body.openingCashVnd ?? -1);
        if (!Number.isInteger(openingCash) || openingCash < 0) return jsonResponse({ ok: false, error: 'INVALID_OPENING_CASH' }, 400, allowedOrigin);
        const existingOpen = await env.DB.prepare("SELECT id FROM cash_shifts WHERE org_id = ? AND branch_id = ? AND status = 'open' LIMIT 1")
          .bind(claims.org_id, branchId)
          .first<{ id: string }>();
        if (existingOpen) return jsonResponse({ ok: false, error: 'SHIFT_ALREADY_OPEN', shiftId: existingOpen.id }, 409, allowedOrigin);
        const id = randomId('shf');
        await env.DB.prepare(
          `INSERT INTO cash_shifts (id, org_id, branch_id, business_date, opened_by_staff_id, opened_at_iso, opening_cash_vnd, expected_cash_vnd, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open')`
        )
          .bind(id, claims.org_id, branchId, vn.date, claims.sub, nowIso, openingCash, openingCash)
          .run();
        return jsonResponse({ ok: true, id, status: 'open' }, 201, allowedOrigin);
      }

      if (action === 'close') {
        const shiftId = String(body.shiftId || '');
        const countedCash = Number(body.countedCashVnd ?? -1);
        const note = String(body.note || '').trim().slice(0, 240);
        if (!shiftId || !Number.isInteger(countedCash) || countedCash < 0) {
          return jsonResponse({ ok: false, error: 'INVALID_CLOSE_PAYLOAD' }, 400, allowedOrigin);
        }
        const shift = await env.DB.prepare(
          "SELECT id, opening_cash_vnd, opened_at_iso FROM cash_shifts WHERE id = ? AND org_id = ? AND branch_id = ? AND status = 'open'"
        )
          .bind(shiftId, claims.org_id, branchId)
          .first<{ id: string; opening_cash_vnd: number; opened_at_iso: string }>();
        if (!shift) return jsonResponse({ ok: false, error: 'OPEN_SHIFT_NOT_FOUND' }, 404, allowedOrigin);

        const cashCollected = await env.DB.prepare(
          "SELECT COALESCE(SUM(cash_part_vnd), 0) as sum_cash FROM pos_tickets WHERE org_id = ? AND branch_id = ? AND status IN ('paid', 'refunded') AND paid_at_iso >= ?"
        )
          .bind(claims.org_id, branchId, shift.opened_at_iso)
          .first<{ sum_cash: number }>();
        const cashRefunds = await env.DB.prepare(
          "SELECT COALESCE(SUM(amount_vnd), 0) as sum_refund FROM payment_ledger WHERE org_id = ? AND branch_id = ? AND event_type = 'refund' AND method = 'cash' AND created_at >= ?"
        )
          .bind(claims.org_id, branchId, shift.opened_at_iso)
          .first<{ sum_refund: number }>();
        const expected = Number(shift.opening_cash_vnd) + Number(cashCollected?.sum_cash ?? 0) + Number(cashRefunds?.sum_refund ?? 0);
        const variance = countedCash - expected;

        const closeRes = await env.DB.prepare(
          `UPDATE cash_shifts SET closed_by_staff_id = ?, closed_at_iso = ?, expected_cash_vnd = ?, counted_cash_vnd = ?, variance_vnd = ?, note = ?, status = 'closed'
           WHERE id = ? AND org_id = ? AND branch_id = ? AND status = 'open'`
        )
          .bind(claims.sub, nowIso, expected, countedCash, variance, note, shift.id, claims.org_id, branchId)
          .run();
        if (Number(closeRes.meta?.changes ?? 0) !== 1) {
          return jsonResponse({ ok: false, error: 'SHIFT_ALREADY_CLOSED' }, 409, allowedOrigin);
        }
        return jsonResponse({ ok: true, shiftId: shift.id, expectedCashVnd: expected, countedCashVnd: countedCash, varianceVnd: variance }, 200, allowedOrigin);
      }

      return jsonResponse({ ok: false, error: 'INVALID_ACTION' }, 400, allowedOrigin);
    } catch {
      return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400, allowedOrigin);
    }
  }

  return null;
}
