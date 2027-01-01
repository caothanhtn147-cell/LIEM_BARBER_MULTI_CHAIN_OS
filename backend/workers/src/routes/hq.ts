import { HQ_ROLES, WorkerEnv, runAtomicBatch } from '../types';
import { derivePinHash, verifyJwtHs256 } from '../crypto';
import { jsonResponse, randomId } from '../http';

export async function handleHqRoutes(
  request: Request,
  url: URL,
  env: WorkerEnv,
  allowedOrigin: string
): Promise<Response | null> {
  if (!url.pathname.startsWith('/api/v1/hq/') || request.method !== 'POST') return null;
  if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);

  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return jsonResponse({ ok: false, error: 'UNAUTHORIZED' }, 401, allowedOrigin);
  const claims = await verifyJwtHs256(authHeader.slice(7).trim(), env.JWT_SIGNING_SECRET);
  if (!claims || !HQ_ROLES.has(claims.app_role)) return jsonResponse({ ok: false, error: 'FORBIDDEN_HQ_ONLY' }, 403, allowedOrigin);
  const liveStaff = await env.DB.prepare('SELECT active, role, org_id FROM staff_accounts WHERE id = ?')
    .bind(claims.sub)
    .first<{ active: number; role: string; org_id: string }>();
  if (!liveStaff || Number(liveStaff.active) !== 1 || !HQ_ROLES.has(liveStaff.role) || liveStaff.org_id !== claims.org_id) {
    return jsonResponse({ ok: false, error: 'UNAUTHORIZED_REVOKED' }, 401, allowedOrigin);
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const nowIso = new Date().toISOString();

    if (url.pathname === '/api/v1/hq/branches') {
      const code = String(body.code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      const name = String(body.name || '').trim().slice(0, 100);
      const shortName = String(body.shortName || name).trim().slice(0, 60);
      const city = String(body.city || 'hcm');
      const cityName = city === 'hanoi' ? 'Hà Nội' : city === 'bienhoa' ? 'Biên Hòa — Đồng Nai' : 'TP. Hồ Chí Minh';
      const address = String(body.address || '').trim().slice(0, 160);
      const phone = String(body.phone || '0986 871 271').trim().slice(0, 20);
      const chairsCount = Math.min(20, Math.max(1, Math.floor(Number(body.chairsCount || 4))));
      if (!code || !name || !address) return jsonResponse({ ok: false, error: 'INVALID_BRANCH_PAYLOAD' }, 400, allowedOrigin);
      const id = typeof body.id === 'string' && /^[a-z0-9_]{3,32}$/.test(body.id) ? body.id : randomId('b');
      const mapUrl = `https://maps.google.com/?q=${encodeURIComponent(address)}`;

      const existingBranch = await env.DB.prepare('SELECT org_id FROM branches WHERE id = ?')
        .bind(id)
        .first<{ org_id: string }>();
      if (existingBranch && existingBranch.org_id !== claims.org_id) {
        return jsonResponse({ ok: false, error: 'FORBIDDEN_CROSS_ORG' }, 403, allowedOrigin);
      }

      const stmts = [
        env.DB.prepare(
          `INSERT INTO branches (id, org_id, taxpayer_id, code, city, city_name, name, short_name, address, phone, google_map_url, chairs_count, target_daily_revenue)
           VALUES (?, ?, 'tp_hcm_central', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET name = excluded.name, short_name = excluded.short_name, address = excluded.address, phone = excluded.phone, chairs_count = excluded.chairs_count
           WHERE branches.org_id = excluded.org_id`
        ).bind(id, claims.org_id, code, city, cityName, name, shortName, address, phone, mapUrl, chairsCount, Math.max(0, Math.floor(Number(body.targetDailyRevenue || 20_000_000)))),
        env.DB.prepare(
          `INSERT OR IGNORE INTO inventory_stock (id, org_id, branch_id, service_id, sku_name, qty_on_hand, low_stock_threshold, updated_at)
           VALUES (?, ?, ?, 'ret_pomade_suavecito', 'Pomade Suavecito Firme Hold', 18, 5, datetime('now'))`
        ).bind(`${id}_pomade`, claims.org_id, id),
        env.DB.prepare(
          `INSERT OR IGNORE INTO inventory_stock (id, org_id, branch_id, service_id, sku_name, qty_on_hand, low_stock_threshold, updated_at)
           VALUES (?, ?, ?, 'ret_tonic_clubman', 'Tonic Pinaud Clubman', 15, 5, datetime('now'))`
        ).bind(`${id}_tonic`, claims.org_id, id),
      ];
      for (let n = 1; n <= chairsCount; n += 1) {
        stmts.push(
          env.DB.prepare(
            `INSERT OR IGNORE INTO pos_chairs (id, org_id, branch_id, chair_number, status)
             SELECT ?, ?, ?, ?, 'available' WHERE EXISTS (SELECT 1 FROM branches WHERE id = ? AND org_id = ?)`
          ).bind(`${id}_c${n}`, claims.org_id, id, n, id, claims.org_id)
        );
      }
      await runAtomicBatch(env.DB, stmts);
      return jsonResponse({ ok: true, id, chairsCount }, 201, allowedOrigin);
    }

    if (url.pathname === '/api/v1/hq/staff') {
      const fullName = String(body.name || '').trim().slice(0, 80);
      const branchId = String(body.branchId || 'b_q1').trim();
      const role = String(body.role || 'stylist');
      const pin = String(body.pin || '').trim();
      if (!fullName || !/^\d{4,8}$/.test(pin)) return jsonResponse({ ok: false, error: 'INVALID_STAFF_OR_PIN' }, 400, allowedOrigin);
      if (branchId !== 'all') {
        const ownedBranch = await env.DB.prepare('SELECT id FROM branches WHERE id = ? AND org_id = ?')
          .bind(branchId, claims.org_id)
          .first<{ id: string }>();
        if (!ownedBranch) return jsonResponse({ ok: false, error: 'FORBIDDEN_BRANCH_ORG' }, 403, allowedOrigin);
      }
      const id = typeof body.id === 'string' && /^[a-z0-9_]{3,32}$/.test(body.id) ? body.id : randomId('u');
      const existingStaff = await env.DB.prepare('SELECT org_id FROM staff_accounts WHERE id = ?')
        .bind(id)
        .first<{ org_id: string }>();
      if (existingStaff && existingStaff.org_id !== claims.org_id) {
        return jsonResponse({ ok: false, error: 'FORBIDDEN_CROSS_ORG' }, 403, allowedOrigin);
      }
      const pinSalt = typeof body.pinSalt === 'string' && body.pinSalt.length >= 8 ? body.pinSalt : `lb_s_${id}_v7`;
      const pinHash = await derivePinHash(pin, pinSalt);
      const staffUpsert = await env.DB.prepare(
        `INSERT INTO staff_accounts (id, org_id, branch_id, full_name, title_vi, title_en, role, pin_salt, pin_hash, base_salary, commission_cut_pct, commission_chemical_pct, commission_product_pct, active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
         ON CONFLICT(id) DO UPDATE SET full_name = excluded.full_name, branch_id = excluded.branch_id, role = excluded.role, pin_salt = excluded.pin_salt, pin_hash = excluded.pin_hash, active = excluded.active
         WHERE staff_accounts.org_id = excluded.org_id`
      )
        .bind(
          id,
          claims.org_id,
          branchId,
          fullName,
          String(body.titleVi || 'Barber Chuyên Nghiệp'),
          String(body.titleEn || 'Barber Specialist'),
          role,
          pinSalt,
          pinHash,
          Math.max(0, Math.floor(Number(body.baseSalary || 6_000_000))),
          Number(body.commissionCutPct ?? 40),
          Number(body.commissionChemicalPct ?? 25),
          Number(body.commissionProductPct ?? 10)
        )
        .run();
      if (Number(staffUpsert.meta?.changes ?? 0) === 0) {
        return jsonResponse({ ok: false, error: 'FORBIDDEN_CROSS_ORG' }, 403, allowedOrigin);
      }
      return jsonResponse({ ok: true, id }, 201, allowedOrigin);
    }

    if (url.pathname === '/api/v1/hq/staff/toggle') {
      const staffId = String(body.staffId || '').trim();
      if (!staffId || staffId === claims.sub) {
        return jsonResponse({ ok: false, error: 'CANNOT_DISABLE_SELF' }, 400, allowedOrigin);
      }
      const nextActive = body.active ? 1 : 0;
      const upd = await env.DB.prepare(
        'UPDATE staff_accounts SET active = ? WHERE id = ? AND org_id = ?'
      )
        .bind(nextActive, staffId, claims.org_id)
        .run();
      if (Number(upd.meta?.changes ?? 0) !== 1) {
        return jsonResponse({ ok: false, error: 'STAFF_NOT_FOUND' }, 404, allowedOrigin);
      }
      return jsonResponse({ ok: true, staffId, active: nextActive === 1 }, 200, allowedOrigin);
    }

    if (url.pathname === '/api/v1/hq/announcements') {
      const title = String(body.title || '').trim().slice(0, 120);
      const content = String(body.content || '').trim().slice(0, 600);
      if (!title || !content) return jsonResponse({ ok: false, error: 'MISSING_ANNOUNCEMENT' }, 400, allowedOrigin);
      const id = typeof body.id === 'string' && /^[a-z0-9_]{3,40}$/.test(body.id) ? body.id : randomId('ann');
      await env.DB.prepare(
        `INSERT OR REPLACE INTO announcements (id, org_id, author_name, title, content, is_important, created_at_iso)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(id, claims.org_id, String(body.authorName || 'Chủ Chuỗi LIEM'), title, content, body.isImportant ? 1 : 0, String(body.createdAtIso || nowIso))
        .run();
      return jsonResponse({ ok: true, id }, 201, allowedOrigin);
    }

    if (url.pathname === '/api/v1/hq/feedback/resolve') {
      const id = String(body.id || '').trim();
      if (!id) return jsonResponse({ ok: false, error: 'INVALID_ID' }, 400, allowedOrigin);
      const upd = await env.DB.prepare(
        "UPDATE feedbacks SET status = 'resolved' WHERE id = ? AND org_id = ?"
      )
        .bind(id, claims.org_id)
        .run();
      return jsonResponse({ ok: true, id, updated: Number(upd.meta?.changes ?? 0) }, 200, allowedOrigin);
    }

    if (url.pathname === '/api/v1/hq/art') {
      const title = String(body.title || '').trim().slice(0, 120);
      const imageUrl = String(body.imageUrl || '').trim();
      if (!title || !imageUrl.startsWith('/media/')) {
        return jsonResponse({ ok: false, error: 'INVALID_ART_PAYLOAD' }, 400, allowedOrigin);
      }
      const id = typeof body.id === 'string' && /^[a-z0-9_]{3,40}$/.test(body.id) ? body.id : randomId('art');
      const category = body.category === 'branch' || body.category === 'memory' ? body.category : 'haircut';
      await env.DB.prepare(
        `INSERT INTO art_showcase (id, org_id, title, category, author, date_label, image_url, description, service_id, created_at_iso, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(id) DO UPDATE SET title = excluded.title, author = excluded.author, image_url = excluded.image_url, deleted_at = NULL
         WHERE art_showcase.org_id = excluded.org_id`
      )
        .bind(
          id,
          claims.org_id,
          title,
          category,
          String(body.author || 'LIEM Barber').slice(0, 80),
          String(body.dateLabel || 'NEW LOOK').slice(0, 30),
          imageUrl,
          String(body.description || '').slice(0, 300),
          body.serviceId ? String(body.serviceId) : null,
          nowIso
        )
        .run();
      return jsonResponse({ ok: true, id }, 201, allowedOrigin);
    }

    if (url.pathname === '/api/v1/hq/art/delete') {
      const id = String(body.id || '').trim();
      if (!id) return jsonResponse({ ok: false, error: 'INVALID_ID' }, 400, allowedOrigin);
      await env.DB.prepare(
        'UPDATE art_showcase SET deleted_at = ? WHERE id = ? AND org_id = ?'
      )
        .bind(nowIso, id, claims.org_id)
        .run();
      return jsonResponse({ ok: true, id, deletedAt: nowIso }, 200, allowedOrigin);
    }

    if (url.pathname === '/api/v1/hq/config') {
      const key = String(body.key || '');
      if (key !== 'module_settings' && key !== 'hall_of_fame') {
        return jsonResponse({ ok: false, error: 'INVALID_CONFIG_KEY' }, 400, allowedOrigin);
      }
      const cfgRes = await env.DB.prepare(
        `INSERT INTO app_config (key, org_id, value_json, updated_at) VALUES (?, ?, ?, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
         WHERE app_config.org_id = excluded.org_id`
      )
        .bind(key, claims.org_id, JSON.stringify(body.value ?? {}))
        .run();
      if (Number(cfgRes.meta?.changes ?? 0) === 0) {
        return jsonResponse({ ok: false, error: 'FORBIDDEN_CROSS_ORG' }, 403, allowedOrigin);
      }
      return jsonResponse({ ok: true, key }, 200, allowedOrigin);
    }

    return jsonResponse({ ok: false, error: 'NOT_FOUND' }, 404, allowedOrigin);
  } catch (err) {
    return jsonResponse({ ok: false, error: err instanceof Error ? err.message : 'HQ_OP_FAILED' }, 400, allowedOrigin);
  }
}
