import { WorkerEnv, runAtomicBatch } from '../types';
import { getVnNowParts, jsonResponse, randomId } from '../http';

const DAILY_VOUCHER_CODE = 'LIEM20K';
const DAILY_VOUCHER_VALUE = 20_000;
const LOOKUP_MAX_ATTEMPTS = 12;
const LOOKUP_WINDOW_MS = 60_000;

function randomCodeSuffix(len = 4): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function computeVipTier(visits: number, spentVnd: number): { tier: string; nextVisits: number } {
  if (visits >= 10 || spentVnd >= 2_500_000) return { tier: 'CHICANO VIP', nextVisits: 0 };
  if (visits >= 5 || spentVnd >= 1_000_000) return { tier: 'GOLD BROTHER', nextVisits: Math.max(0, 10 - visits) };
  if (visits >= 2 || spentVnd >= 300_000) return { tier: 'SILVER MEMBER', nextVisits: Math.max(0, 5 - visits) };
  return { tier: 'NEW GUEST', nextVisits: Math.max(0, 2 - visits) };
}

async function checkPublicRateLimit(db: NonNullable<WorkerEnv['DB']>, rateKey: string): Promise<boolean> {
  const nowMs = Date.now();
  const nextWindow = nowMs + LOOKUP_WINDOW_MS;
  try {
    const row = await db
      .prepare(
        `INSERT INTO public_rate_limits (rate_key, attempts, window_until_ms, updated_at)
         VALUES (?, 1, ?, datetime('now'))
         ON CONFLICT(rate_key) DO UPDATE SET
           attempts = CASE WHEN public_rate_limits.window_until_ms <= ? THEN 1 ELSE public_rate_limits.attempts + 1 END,
           window_until_ms = CASE WHEN public_rate_limits.window_until_ms <= ? THEN ? ELSE public_rate_limits.window_until_ms END,
           updated_at = datetime('now')
         RETURNING attempts`
      )
      .bind(rateKey, nextWindow, nowMs, nowMs, nextWindow)
      .first<{ attempts: number }>();
    return Number(row?.attempts ?? 1) <= LOOKUP_MAX_ATTEMPTS;
  } catch {
    return true;
  }
}

export async function handlePublicRoutes(
  request: Request,
  url: URL,
  env: WorkerEnv,
  allowedOrigin: string
): Promise<Response | null> {
  if (url.pathname === '/api/v1/health' && request.method === 'GET') {
    let dbStatus = 'unbound';
    let branchesCount = 0;
    if (env.DB) {
      try {
        const row = await env.DB.prepare('SELECT count(*) as cnt FROM branches').first<{ cnt: number }>();
        dbStatus = 'connected';
        branchesCount = Number(row?.cnt ?? 0);
      } catch {
        dbStatus = 'error';
      }
    }
    return jsonResponse(
      {
        ok: true,
        service: 'liem-barber-v7-api',
        version: '7.5.0',
        db: dbStatus,
        branchesCount,
        timezone: 'Asia/Ho_Chi_Minh',
        eInvoiceMode: env.EINVOICE_MODE || 'sandbox',
      },
      200,
      allowedOrigin
    );
  }

  if (url.pathname === '/api/v1/public/bootstrap' && request.method === 'GET') {
    if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
    const vn = getVnNowParts();
    const [br, sv, st, bk, art, cfg, ann] = await Promise.all([
      env.DB.prepare(
        'SELECT id, code, city, city_name, name, short_name, address, phone, google_map_url, chairs_count, opening_hours, status, taxpayer_id FROM branches ORDER BY rowid'
      ).all(),
      env.DB.prepare(
        'SELECT id, name_vi, name_en, description_vi, description_en, category, price_vnd, duration_min, popular FROM services WHERE active = 1 ORDER BY rowid'
      ).all(),
      env.DB.prepare(
        "SELECT id, branch_id, full_name, title_vi, title_en, role FROM staff_accounts WHERE active = 1 AND role IN ('stylist', 'color_perm_master', 'store_manager')"
      ).all(),
      env.DB.prepare(
        "SELECT branch_id, business_date, slot_time, preferred_stylist_id, status FROM appointments WHERE business_date >= ? AND status NOT IN ('cancelled', 'no_show')"
      )
        .bind(vn.date)
        .all(),
      env.DB.prepare(
        'SELECT id, title, category, author, date_label, image_url, description, service_id, deleted_at FROM art_showcase ORDER BY created_at_iso DESC'
      ).all(),
      env.DB.prepare("SELECT key, value_json FROM app_config WHERE key IN ('module_settings', 'hall_of_fame')").all(),
      env.DB.prepare(
        'SELECT id, author_name, title, content, is_important, created_at_iso FROM announcements ORDER BY created_at_iso DESC LIMIT 10'
      ).all(),
    ]);
    const activeArt = art.results.filter((a) => !a.deleted_at);
    const deletedArtIds = art.results.filter((a) => Boolean(a.deleted_at)).map((a) => String(a.id));
    return jsonResponse(
      {
        ok: true,
        vnDate: vn.date,
        vnTime: vn.hm,
        branches: br.results,
        services: sv.results,
        stylists: st.results,
        occupiedSlots: bk.results,
        artShowcase: activeArt,
        deletedArtIds,
        config: cfg.results,
        announcements: ann.results,
      },
      200,
      allowedOrigin
    );
  }

  if (url.pathname === '/api/v1/public/queue' && request.method === 'GET') {
    if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
    const branchId = url.searchParams.get('branchId') || 'b_q1';
    const vn = getVnNowParts();
    const [chairsRes, bookingsRes] = await Promise.all([
      env.DB.prepare(
        'SELECT id, branch_id, chair_number, status, stylist_id, started_at_iso, chemical_ends_at_iso FROM pos_chairs WHERE branch_id = ? ORDER BY chair_number'
      )
        .bind(branchId)
        .all(),
      env.DB.prepare(
        "SELECT id, booking_code, slot_time, status FROM appointments WHERE branch_id = ? AND business_date = ? AND status IN ('confirmed', 'checked_in', 'in_service') ORDER BY slot_time ASC"
      )
        .bind(branchId, vn.date)
        .all(),
    ]);
    const safeChairs = chairsRes.results.map((c) => ({
      id: c.id,
      branch_id: c.branch_id,
      chair_number: c.chair_number,
      status: c.status,
      stylist_id: c.stylist_id,
      started_at_iso: c.started_at_iso,
      chemical_ends_at_iso: c.chemical_ends_at_iso,
    }));
    const safeBookings = bookingsRes.results.map((b, idx) => {
      const rawCode = String(b.booking_code || '');
      const suffix = rawCode.length >= 4 ? rawCode.slice(-4) : String(idx + 1).padStart(3, '0');
      return {
        queue_ticket: `#${suffix}`,
        slot_time: b.slot_time,
        status: b.status,
      };
    });
    return jsonResponse({ ok: true, vnDate: vn.date, vnTime: vn.hm, chairs: safeChairs, bookings: safeBookings }, 200, allowedOrigin);
  }

  // Public Booking Lookup + Verified Loyalty (requires exact bookingCode + customerPhone pair, rate-limited)
  if (url.pathname === '/api/v1/public/bookings/lookup' && request.method === 'POST') {
    if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
    try {
      const body = (await request.json()) as { bookingCode?: string; customerPhone?: string };
      const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
      const customerPhone = String(body.customerPhone || '').replace(/[\s.-]/g, '');
      if (bookingCode.length < 5 || !/^0\d{8,10}$/.test(customerPhone)) {
        return jsonResponse({ ok: false, error: 'INVALID_LOOKUP_INPUT' }, 400, allowedOrigin);
      }
      const allowed = await checkPublicRateLimit(env.DB, `lookup:${customerPhone}`);
      if (!allowed) return jsonResponse({ ok: false, error: 'RATE_LIMITED' }, 429, allowedOrigin);

      const booking = await env.DB.prepare(
        `SELECT a.id, a.org_id, a.booking_code, a.branch_id, b.name as branch_name, b.address as branch_address,
                a.business_date, a.slot_time, a.service_id, a.service_name_vi, a.service_price_vnd,
                a.discount_vnd, a.voucher_code, a.preferred_stylist_id, a.customer_name, a.note, a.status, a.created_at_iso
         FROM appointments a
         JOIN branches b ON b.id = a.branch_id
         WHERE UPPER(a.booking_code) = ? AND a.customer_phone = ?
         LIMIT 1`
      )
        .bind(bookingCode, customerPhone)
        .first<Record<string, unknown>>();
      if (!booking) return jsonResponse({ ok: false, error: 'BOOKING_NOT_FOUND' }, 404, allowedOrigin);

      const profile = await env.DB.prepare(
        'SELECT visits_count, total_spent_vnd FROM customer_profiles WHERE org_id = ? AND phone = ?'
      )
        .bind(String(booking.org_id), customerPhone)
        .first<{ visits_count: number; total_spent_vnd: number }>();
      const visits = Number(profile?.visits_count ?? 0);
      const spent = Number(profile?.total_spent_vnd ?? 0);
      const vip = computeVipTier(visits, spent);

      return jsonResponse(
        {
          ok: true,
          booking: {
            id: booking.id,
            bookingCode: booking.booking_code,
            branchId: booking.branch_id,
            branchName: booking.branch_name,
            branchAddress: booking.branch_address,
            businessDate: booking.business_date,
            slotTime: booking.slot_time,
            serviceId: booking.service_id,
            serviceNameVi: booking.service_name_vi,
            servicePrice: Number(booking.service_price_vnd || 0),
            discountAmount: Number(booking.discount_vnd || 0),
            voucherCode: booking.voucher_code || null,
            customerName: booking.customer_name,
            note: booking.note || '',
            status: booking.status,
          },
          loyalty: {
            visitsCount: visits,
            totalSpentVnd: spent,
            tier: vip.tier,
            nextTierRemainingVisits: vip.nextVisits,
          },
        },
        200,
        allowedOrigin
      );
    } catch {
      return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400, allowedOrigin);
    }
  }

  // Public Booking Cancel (verified bookingCode + customerPhone)
  if (url.pathname === '/api/v1/public/bookings/cancel' && request.method === 'POST') {
    if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
    try {
      const body = (await request.json()) as { bookingCode?: string; customerPhone?: string };
      const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
      const customerPhone = String(body.customerPhone || '').replace(/[\s.-]/g, '');
      if (bookingCode.length < 5 || !/^0\d{8,10}$/.test(customerPhone)) {
        return jsonResponse({ ok: false, error: 'INVALID_LOOKUP_INPUT' }, 400, allowedOrigin);
      }
      const allowed = await checkPublicRateLimit(env.DB, `cancel:${customerPhone}`);
      if (!allowed) return jsonResponse({ ok: false, error: 'RATE_LIMITED' }, 429, allowedOrigin);

      const bk = await env.DB.prepare(
        "SELECT id, org_id, branch_id, booking_code, status FROM appointments WHERE UPPER(booking_code) = ? AND customer_phone = ? LIMIT 1"
      )
        .bind(bookingCode, customerPhone)
        .first<{ id: string; org_id: string; branch_id: string; booking_code: string; status: string }>();
      if (!bk) return jsonResponse({ ok: false, error: 'BOOKING_NOT_FOUND' }, 404, allowedOrigin);
      if (bk.status !== 'confirmed' && bk.status !== 'checked_in') {
        return jsonResponse({ ok: false, error: 'BOOKING_NOT_CANCELLABLE' }, 409, allowedOrigin);
      }
      const nowIso = new Date().toISOString();
      const [upd] = await runAtomicBatch(env.DB, [
        env.DB.prepare(
          "UPDATE appointments SET status = 'cancelled', revision = revision + 1 WHERE id = ? AND status IN ('confirmed', 'checked_in')"
        ).bind(bk.id),
        env.DB.prepare('DELETE FROM voucher_redemptions WHERE booking_id = ?').bind(bk.id),
        env.DB.prepare(
          `INSERT INTO audit_events (id, org_id, branch_id, actor_staff_id, actor_role, action, entity_type, entity_id, summary, created_at_iso)
           VALUES (?, ?, ?, NULL, 'customer', 'BOOKING_CANCELLED_SELF', 'booking', ?, ?, ?)`
        ).bind(randomId('aud'), bk.org_id, bk.branch_id, bk.id, `Khách tự hủy lịch ${bk.booking_code}`, nowIso),
      ]);
      if (Number(upd?.meta?.changes ?? 0) !== 1) {
        return jsonResponse({ ok: false, error: 'BOOKING_NOT_CANCELLABLE' }, 409, allowedOrigin);
      }
      return jsonResponse({ ok: true, id: bk.id, status: 'cancelled' }, 200, allowedOrigin);
    } catch {
      return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400, allowedOrigin);
    }
  }

  // Public Booking Reschedule (atomic capacity check + slot swap in single statement)
  if (url.pathname === '/api/v1/public/bookings/reschedule' && request.method === 'POST') {
    if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
    try {
      const body = (await request.json()) as {
        bookingCode?: string;
        customerPhone?: string;
        businessDate?: string;
        slotTime?: string;
      };
      const bookingCode = String(body.bookingCode || '').trim().toUpperCase();
      const customerPhone = String(body.customerPhone || '').replace(/[\s.-]/g, '');
      const businessDate = String(body.businessDate || '').trim();
      const slotTime = String(body.slotTime || '').trim();
      if (bookingCode.length < 5 || !/^0\d{8,10}$/.test(customerPhone)) {
        return jsonResponse({ ok: false, error: 'INVALID_LOOKUP_INPUT' }, 400, allowedOrigin);
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(businessDate) || !/^\d{2}:\d{2}$/.test(slotTime)) {
        return jsonResponse({ ok: false, error: 'INVALID_SCHEDULE' }, 400, allowedOrigin);
      }
      const allowed = await checkPublicRateLimit(env.DB, `resched:${customerPhone}`);
      if (!allowed) return jsonResponse({ ok: false, error: 'RATE_LIMITED' }, 429, allowedOrigin);

      const vn = getVnNowParts();
      if (businessDate < vn.date || (businessDate === vn.date && slotTime <= vn.hm)) {
        return jsonResponse({ ok: false, error: 'PAST_TIME_SLOT' }, 400, allowedOrigin);
      }

      const bk = await env.DB.prepare(
        `SELECT a.id, a.org_id, a.branch_id, a.booking_code, a.status, a.preferred_stylist_id, b.chairs_count
         FROM appointments a JOIN branches b ON b.id = a.branch_id
         WHERE UPPER(a.booking_code) = ? AND a.customer_phone = ? LIMIT 1`
      )
        .bind(bookingCode, customerPhone)
        .first<{
          id: string;
          org_id: string;
          branch_id: string;
          booking_code: string;
          status: string;
          preferred_stylist_id: string | null;
          chairs_count: number;
        }>();
      if (!bk) return jsonResponse({ ok: false, error: 'BOOKING_NOT_FOUND' }, 404, allowedOrigin);
      if (bk.status !== 'confirmed' && bk.status !== 'checked_in') {
        return jsonResponse({ ok: false, error: 'BOOKING_NOT_RESCHEDULABLE' }, 409, allowedOrigin);
      }

      const nowIso = new Date().toISOString();
      try {
        const [upd] = await runAtomicBatch(env.DB, [
          env.DB.prepare(
            `UPDATE appointments
             SET business_date = ?, slot_time = ?, revision = revision + 1
             WHERE id = ? AND status IN ('confirmed', 'checked_in')
               AND (
                 SELECT COUNT(*) FROM appointments
                 WHERE branch_id = ? AND business_date = ? AND slot_time = ? AND id != ?
                   AND status NOT IN ('cancelled', 'no_show')
               ) < ?`
          ).bind(businessDate, slotTime, bk.id, bk.branch_id, businessDate, slotTime, bk.id, Number(bk.chairs_count)),
          env.DB.prepare(
            `INSERT INTO audit_events (id, org_id, branch_id, actor_staff_id, actor_role, action, entity_type, entity_id, summary, created_at_iso)
             SELECT ?, ?, ?, NULL, 'customer', 'BOOKING_RESCHEDULED_SELF', 'booking', ?, ?, ? WHERE changes() = 1`
          ).bind(randomId('aud'), bk.org_id, bk.branch_id, bk.id, `Đổi lịch ${bk.booking_code} sang ${slotTime} ${businessDate}`, nowIso),
        ]);
        if (Number(upd?.meta?.changes ?? 0) !== 1) {
          return jsonResponse({ ok: false, error: 'SLOT_FULL' }, 409, allowedOrigin);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('UNIQUE') || msg.includes('uq_d1_appointments_stylist_slot')) {
          return jsonResponse({ ok: false, error: 'SLOT_STYLIST_TAKEN' }, 409, allowedOrigin);
        }
        throw err;
      }

      return jsonResponse({ ok: true, id: bk.id, businessDate, slotTime }, 200, allowedOrigin);
    } catch {
      return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400, allowedOrigin);
    }
  }

  if (url.pathname === '/api/v1/public/bookings' && request.method === 'POST') {
    if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
    try {
      const body = (await request.json()) as Record<string, unknown>;
      const branchId = String(body.branchId || '').trim();
      const businessDate = String(body.businessDate || '').trim();
      const slotTime = String(body.slotTime || '').trim();
      const serviceId = String(body.serviceId || '').trim();
      const preferredStylistId = body.preferredStylistId ? String(body.preferredStylistId).trim() : null;
      const customerName = String(body.customerName || '').trim().slice(0, 80);
      const customerPhone = String(body.customerPhone || '').replace(/[\s.-]/g, '');
      const note = String(body.note || '').trim().slice(0, 240);
      const voucherCode = body.voucherCode ? String(body.voucherCode).trim().toUpperCase() : null;
      const consentServiceProfile = body.consentServiceProfile === true;
      const consentPublicGallery = body.consentPublicGallery === true;
      const rawClientId = typeof body.id === 'string' ? body.id.trim() : '';
      const clientBookingId = /^[a-zA-Z0-9_-]{6,40}$/.test(rawClientId) ? rawClientId : randomId('bk');
      const rawClientCode = typeof body.bookingCode === 'string' ? body.bookingCode.trim().toUpperCase() : '';

      if (!consentServiceProfile) return jsonResponse({ ok: false, error: 'PDPL_CONSENT_REQUIRED' }, 400, allowedOrigin);
      if (!customerName) return jsonResponse({ ok: false, error: 'INVALID_NAME' }, 400, allowedOrigin);
      if (!/^0\d{8,10}$/.test(customerPhone)) return jsonResponse({ ok: false, error: 'INVALID_PHONE' }, 400, allowedOrigin);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(businessDate) || !/^\d{2}:\d{2}$/.test(slotTime)) {
        return jsonResponse({ ok: false, error: 'INVALID_SCHEDULE' }, 400, allowedOrigin);
      }

      const vn = getVnNowParts();
      if (businessDate < vn.date || (businessDate === vn.date && slotTime <= vn.hm)) {
        return jsonResponse({ ok: false, error: 'PAST_TIME_SLOT' }, 400, allowedOrigin);
      }

      const branch = await env.DB.prepare('SELECT id, org_id, code, chairs_count FROM branches WHERE id = ?')
        .bind(branchId)
        .first<{ id: string; org_id: string; code: string; chairs_count: number }>();
      if (!branch) return jsonResponse({ ok: false, error: 'BRANCH_NOT_FOUND' }, 404, allowedOrigin);

      const service = await env.DB.prepare('SELECT id, name_vi, price_vnd FROM services WHERE id = ? AND active = 1')
        .bind(serviceId)
        .first<{ id: string; name_vi: string; price_vnd: number }>();
      if (!service) return jsonResponse({ ok: false, error: 'SERVICE_NOT_FOUND' }, 404, allowedOrigin);

      if (preferredStylistId) {
        const validStylist = await env.DB.prepare(
          "SELECT id FROM staff_accounts WHERE id = ? AND active = 1 AND (branch_id = ? OR branch_id = 'all') AND role IN ('stylist', 'color_perm_master', 'store_manager')"
        )
          .bind(preferredStylistId, branchId)
          .first<{ id: string }>();
        if (!validStylist) return jsonResponse({ ok: false, error: 'INVALID_STYLIST_FOR_BRANCH' }, 400, allowedOrigin);
      }

      const existing = await env.DB.prepare('SELECT id, booking_code FROM appointments WHERE id = ?')
        .bind(clientBookingId)
        .first<{ id: string; booking_code: string }>();
      if (existing) {
        return jsonResponse({ ok: true, idempotent: true, id: existing.id, bookingCode: existing.booking_code }, 200, allowedOrigin);
      }

      const sameSlot = await env.DB.prepare(
        "SELECT preferred_stylist_id FROM appointments WHERE branch_id = ? AND business_date = ? AND slot_time = ? AND status NOT IN ('cancelled', 'no_show')"
      )
        .bind(branchId, businessDate, slotTime)
        .all<{ preferred_stylist_id: string | null }>();

      if (preferredStylistId && sameSlot.results.some((r) => r.preferred_stylist_id === preferredStylistId)) {
        return jsonResponse({ ok: false, error: 'SLOT_STYLIST_TAKEN' }, 409, allowedOrigin);
      }
      if (sameSlot.results.length >= Number(branch.chairs_count)) {
        return jsonResponse({ ok: false, error: 'SLOT_FULL' }, 409, allowedOrigin);
      }

      const validVoucher = voucherCode === DAILY_VOUCHER_CODE && Number(service.price_vnd) > 0;
      const discountVnd = validVoucher ? Math.min(DAILY_VOUCHER_VALUE, Number(service.price_vnd)) : 0;

      // Hard-to-guess booking code format: LB-{CODE}-{4-char-random}
      const bookingCode =
        /^LB-[A-Z0-9]{2,8}-[A-Z0-9]{4,8}$/.test(rawClientCode)
          ? rawClientCode
          : `LB-${branch.code}-${randomCodeSuffix(4)}`;
      const nowIso = new Date().toISOString();

      const stmts = [
        env.DB.prepare(
          `INSERT INTO appointments (
            id, org_id, branch_id, booking_code, business_date, slot_time,
            service_id, service_name_vi, service_price_vnd, preferred_stylist_id,
            customer_name, customer_phone, note, voucher_code, discount_vnd,
            consent_service_profile, consent_public_gallery, status, source, revision, created_at_iso
          ) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'confirmed', 'web_booking', 1, ?
            WHERE (
              SELECT COUNT(*) FROM appointments
              WHERE branch_id = ? AND business_date = ? AND slot_time = ? AND status NOT IN ('cancelled', 'no_show')
            ) < ?`
        ).bind(
          clientBookingId,
          branch.org_id,
          branch.id,
          bookingCode,
          businessDate,
          slotTime,
          service.id,
          service.name_vi,
          Number(service.price_vnd),
          preferredStylistId,
          customerName,
          customerPhone,
          note,
          validVoucher ? DAILY_VOUCHER_CODE : null,
          discountVnd,
          consentPublicGallery ? 1 : 0,
          nowIso,
          branch.id,
          businessDate,
          slotTime,
          Number(branch.chairs_count)
        ),
        env.DB.prepare(
          `INSERT INTO consent_records (id, org_id, branch_id, customer_phone, purpose, granted)
           SELECT ?, ?, ?, ?, 'service_profile_warranty', 1 WHERE changes() = 1`
        ).bind(randomId('con'), branch.org_id, branch.id, customerPhone),
        env.DB.prepare(
          `INSERT INTO consent_records (id, org_id, branch_id, customer_phone, purpose, granted)
           SELECT ?, ?, ?, ?, 'public_gallery_marketing', ? WHERE EXISTS (SELECT 1 FROM appointments WHERE id = ?)`
        ).bind(randomId('con'), branch.org_id, branch.id, customerPhone, consentPublicGallery ? 1 : 0, clientBookingId),
        env.DB.prepare(
          `INSERT INTO audit_events (id, org_id, branch_id, actor_staff_id, actor_role, action, entity_type, entity_id, summary, created_at_iso)
           SELECT ?, ?, ?, NULL, 'customer', 'BOOKING_CREATED_CLOUD', 'booking', ?, ?, ? WHERE EXISTS (SELECT 1 FROM appointments WHERE id = ?)`
        ).bind(randomId('aud'), branch.org_id, branch.id, clientBookingId, `${bookingCode} - ${customerName} (${slotTime} ${businessDate})`, nowIso, clientBookingId),
      ];

      if (validVoucher) {
        // Atomic voucher lock inside the exact same D1 transaction (rolls back entire booking on duplicate redemption)
        stmts.push(
          env.DB.prepare(
            `INSERT INTO voucher_redemptions (org_id, voucher_code, customer_phone, business_date, booking_id, redeemed_at_iso)
             SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM appointments WHERE id = ?)`
          ).bind(branch.org_id, DAILY_VOUCHER_CODE, customerPhone, vn.date, clientBookingId, nowIso, clientBookingId)
        );
      }

      try {
        const batchRes = await runAtomicBatch(env.DB, stmts);
        if (Number(batchRes[0]?.meta?.changes ?? 0) !== 1) {
          return jsonResponse({ ok: false, error: 'SLOT_FULL' }, 409, allowedOrigin);
        }
      } catch (insertErr) {
        const msg = insertErr instanceof Error ? insertErr.message : '';
        if (msg.includes('voucher_redemptions')) {
          return jsonResponse({ ok: false, error: 'VOUCHER_ALREADY_USED_TODAY' }, 409, allowedOrigin);
        }
        if (msg.includes('uq_d1_appointments_stylist_slot') || msg.includes('UNIQUE')) {
          return jsonResponse({ ok: false, error: 'SLOT_CONFLICT_RETRY' }, 409, allowedOrigin);
        }
        throw insertErr;
      }

      return jsonResponse(
        { ok: true, id: clientBookingId, bookingCode, discountVnd, voucherCode: validVoucher ? DAILY_VOUCHER_CODE : null },
        201,
        allowedOrigin
      );
    } catch (err) {
      return jsonResponse({ ok: false, error: err instanceof Error ? err.message : 'BOOKING_FAILED' }, 400, allowedOrigin);
    }
  }

  if (url.pathname === '/api/v1/public/feedback' && request.method === 'POST') {
    if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
    try {
      const body = (await request.json()) as Record<string, unknown>;
      const title = String(body.title || '').trim().slice(0, 100);
      const content = String(body.content || '').trim().slice(0, 600);
      const authorName = String(body.authorName || 'Khách hàng').trim().slice(0, 60);
      const authorRole = String(body.authorRole || 'customer').trim().slice(0, 30);
      const category = String(body.category || 'Góp ý dịch vụ').trim().slice(0, 60);
      const branchId = String(body.branchId || 'all').trim().slice(0, 40);
      if (!title || !content) return jsonResponse({ ok: false, error: 'MISSING_FEEDBACK_TEXT' }, 400, allowedOrigin);
      const id = randomId('fb');
      await env.DB.prepare(
        `INSERT INTO feedbacks (id, org_id, branch_id, category, author_name, author_role, title, content, status, created_at_iso)
         VALUES (?, 'org_liem_barber', ?, ?, ?, ?, ?, ?, 'open', ?)`
      )
        .bind(id, branchId, category, authorName, authorRole, title, content, new Date().toISOString())
        .run();
      return jsonResponse({ ok: true, id }, 201, allowedOrigin);
    } catch {
      return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400, allowedOrigin);
    }
  }

  return null;
}
