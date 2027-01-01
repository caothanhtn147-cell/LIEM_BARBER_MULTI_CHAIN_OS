import { WorkerEnv, runAtomicBatch } from '../types';
import { getVnNowParts, jsonResponse, randomId } from '../http';

const DAILY_VOUCHER_CODE = 'LIEM20K';
const DAILY_VOUCHER_VALUE = 20_000;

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
    const [br, sv, st, bk, art, cfg] = await Promise.all([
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
      env.DB.prepare('SELECT id, title, category, author, date_label, image_url, description, service_id FROM art_showcase ORDER BY created_at_iso DESC').all(),
      env.DB.prepare("SELECT key, value_json FROM app_config WHERE key IN ('module_settings', 'hall_of_fame')").all(),
    ]);
    return jsonResponse(
      {
        ok: true,
        vnDate: vn.date,
        vnTime: vn.hm,
        branches: br.results,
        services: sv.results,
        stylists: st.results,
        occupiedSlots: bk.results,
        artShowcase: art.results,
        config: cfg.results,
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
        'SELECT id, branch_id, chair_number, status, stylist_id, client_name, started_at_iso, chemical_ends_at_iso FROM pos_chairs WHERE branch_id = ? ORDER BY chair_number'
      )
        .bind(branchId)
        .all(),
      env.DB.prepare(
        "SELECT id, booking_code, slot_time, service_name_vi, customer_name, customer_phone, status FROM appointments WHERE branch_id = ? AND business_date = ? AND status IN ('confirmed', 'checked_in', 'in_service') ORDER BY slot_time ASC"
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
      const suffix = rawCode.length >= 3 ? rawCode.slice(-3) : String(idx + 1).padStart(3, '0');
      return {
        queue_ticket: `#${suffix}`,
        slot_time: b.slot_time,
        status: b.status,
      };
    });
    return jsonResponse({ ok: true, vnDate: vn.date, vnTime: vn.hm, chairs: safeChairs, bookings: safeBookings }, 200, allowedOrigin);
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

      const prefix = `LB-${branch.code}-`;
      const maxRow = await env.DB.prepare(
        'SELECT MAX(CAST(substr(booking_code, ?) AS INTEGER)) as max_seq FROM appointments WHERE branch_id = ? AND booking_code LIKE ?'
      )
        .bind(prefix.length + 1, branchId, `${prefix}%`)
        .first<{ max_seq: number | null }>();
      const seqNum = Math.max(100, Number(maxRow?.max_seq ?? 100)) + 1;
      const bookingCode = `${prefix}${seqNum}`;
      const nowIso = new Date().toISOString();

      const stmts = [
        env.DB.prepare(
          `INSERT INTO appointments (
            id, org_id, branch_id, booking_code, business_date, slot_time,
            service_id, service_name_vi, service_price_vnd, preferred_stylist_id,
            customer_name, customer_phone, note, voucher_code, discount_vnd,
            consent_service_profile, consent_public_gallery, status, source, revision, created_at_iso
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'confirmed', 'web_booking', 1, ?)`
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
          nowIso
        ),
        env.DB.prepare(
          `INSERT INTO consent_records (id, org_id, branch_id, customer_phone, purpose, granted)
           VALUES (?, ?, ?, ?, 'service_profile_warranty', 1)`
        ).bind(randomId('con'), branch.org_id, branch.id, customerPhone),
        env.DB.prepare(
          `INSERT INTO consent_records (id, org_id, branch_id, customer_phone, purpose, granted)
           VALUES (?, ?, ?, ?, 'public_gallery_marketing', ?)`
        ).bind(randomId('con'), branch.org_id, branch.id, customerPhone, consentPublicGallery ? 1 : 0),
        env.DB.prepare(
          `INSERT INTO audit_events (id, org_id, branch_id, actor_staff_id, actor_role, action, entity_type, entity_id, summary, created_at_iso)
           VALUES (?, ?, ?, NULL, 'customer', 'BOOKING_CREATED_CLOUD', 'booking', ?, ?, ?)`
        ).bind(randomId('aud'), branch.org_id, branch.id, clientBookingId, `${bookingCode} - ${customerName} (${slotTime} ${businessDate})`, nowIso),
      ];

      try {
        await runAtomicBatch(env.DB, stmts);
      } catch (insertErr) {
        const msg = insertErr instanceof Error ? insertErr.message : '';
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
