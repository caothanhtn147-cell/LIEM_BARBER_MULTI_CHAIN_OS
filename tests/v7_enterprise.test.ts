import { describe, expect, it } from 'vitest';
import {
  BRAND_PROFILE,
  DEFAULT_MODULE_SETTINGS,
  SEED_ART_SHOWCASE,
  SEED_BRANCHES,
  SEED_STAFF,
  SEED_TAXPAYERS,
  buildInitialInventory,
} from '../src/core/seedData';
import { CHICANO_RADIO_STATIONS } from '../src/core/radioStations';
import { LIVING_THEMES } from '../src/core/themes';
import { canAccessSurface, createSignedSession } from '../src/core/auth';
import worker, { signJwtHs256 } from '../backend/workers/src/index';
import type { D1DatabaseLike, D1PreparedStatement, D1RunResult } from '../backend/workers/src/types';

function createStatefulMockD1() {
  const appointments: Array<{ id: string; branchId: string; date: string; slot: string; stylistId: string | null }> = [];
  const tickets = new Map<string, { status: string; branchId: string; totalVnd: number; cashPart: number; revision: number }>();
  const inventory = new Map<string, number>([['b_q1::ret_pomade_suavecito', 18]]);
  const invLedgerIds = new Set<string>();
  const shifts = new Map<string, { id: string; branch_id: string; opening_cash_vnd: number; opened_at_iso: string; status: string }>();
  const consents: string[] = [];
  let lastChanges = 0;
  let batchCalls = 0;

  const executeStatement = async (sql: string, params: unknown[]) => {
    const q = sql.trim().replace(/\s+/g, ' ');

    if (q.startsWith('SELECT count(*) as cnt FROM branches')) return { results: [{ cnt: 21 }], meta: { changes: 0 } };
    if (q.startsWith('SELECT active, role, branch_id, org_id FROM staff_accounts WHERE id = ?') || q.startsWith('SELECT active, role, org_id FROM staff_accounts WHERE id = ?')) {
      const sid = String(params[0]);
      if (sid === 'u_boss') return { results: [{ active: 1, role: 'boss', branch_id: 'all', org_id: 'org_liem' }], meta: { changes: 0 } };
      if (sid === 'u_cashier_lan') return { results: [{ active: 1, role: 'cashier', branch_id: 'b_q1', org_id: 'org_liem' }], meta: { changes: 0 } };
      return { results: [], meta: { changes: 0 } };
    }
    if (q.startsWith('SELECT id, org_id, code, chairs_count FROM branches')) {
      return { results: [{ id: String(params[0]), org_id: 'org_liem', code: 'HCMQ1', chairs_count: 2 }], meta: { changes: 0 } };
    }
    if (q.startsWith('SELECT id, name_vi, price_vnd FROM services')) {
      return { results: [{ id: 'srv_signature', name_vi: 'Cắt Tóc Chicano', price_vnd: 120000 }], meta: { changes: 0 } };
    }
    if (q.startsWith('SELECT id, booking_code FROM appointments WHERE id = ?')) {
      const found = appointments.find((a) => a.id === String(params[0]));
      return { results: found ? [{ id: found.id, booking_code: 'LB-HCMQ1-101' }] : [], meta: { changes: 0 } };
    }
    if (q.startsWith('SELECT preferred_stylist_id FROM appointments WHERE branch_id = ?')) {
      const [branchId, date, slot] = params as [string, string, string];
      const matches = appointments
        .filter((a) => a.branchId === branchId && a.date === date && a.slot === slot)
        .map((a) => ({ preferred_stylist_id: a.stylistId }));
      return { results: matches, meta: { changes: 0 } };
    }
    if (q.startsWith('SELECT MAX(CAST(substr(booking_code')) {
      return { results: [{ max_seq: 100 + appointments.length }], meta: { changes: 0 } };
    }
    if (q.startsWith('INSERT INTO appointments')) {
      const id = String(params[0]);
      const branchId = String(params[2]);
      const date = String(params[4]);
      const slot = String(params[5]);
      const stylistId = params[9] ? String(params[9]) : null;
      appointments.push({ id, branchId, date, slot, stylistId });
      return { results: [], meta: { changes: 1 } };
    }
    if (q.startsWith('INSERT INTO consent_records')) {
      consents.push(String(params[0]));
      return { results: [], meta: { changes: 1 } };
    }
    if (q.startsWith('SELECT status FROM pos_tickets WHERE id = ?')) {
      const tk = tickets.get(String(params[0]));
      return { results: tk ? [{ status: tk.status }] : [], meta: { changes: 0 } };
    }
    if (q.startsWith('INSERT INTO pos_tickets')) {
      const id = String(params[0]);
      const branchId = String(params[2]);
      const totalVnd = Number(params[16] ?? 0);
      const status = String(params[17]);
      const cashPart = Number(params[19] ?? 0);
      const revision = Number(params[25] ?? 1);
      const prev = tickets.get(id);
      if (prev) {
        const alreadyClosed = prev.status === 'paid' || prev.status === 'refunded' || prev.status === 'voided';
        if (alreadyClosed || revision < prev.revision || prev.branchId !== branchId) {
          lastChanges = 0;
          return { results: [], meta: { changes: 0 } };
        }
      }
      tickets.set(id, { status, branchId, totalVnd, cashPart, revision });
      lastChanges = 1;
      return { results: [], meta: { changes: 1 } };
    }
    if (q.startsWith('SELECT id FROM branches WHERE id = ? AND org_id = ?')) {
      return { results: [{ id: String(params[0]) }], meta: { changes: 0 } };
    }
    if (q.startsWith('INSERT INTO inventory_ledger')) {
      const ledgerId = String(params[0]);
      if (invLedgerIds.has(ledgerId)) {
        lastChanges = 0;
        return { results: [], meta: { changes: 0 } };
      }
      invLedgerIds.add(ledgerId);
      lastChanges = 1;
      return { results: [], meta: { changes: 1 } };
    }
    if (q.startsWith('UPDATE inventory_stock SET qty_on_hand = MAX(0, qty_on_hand - ?)')) {
      if (q.includes('changes() = 1') && lastChanges !== 1) {
        lastChanges = 0;
        return { results: [], meta: { changes: 0 } };
      }
      const qty = Number(params[0]);
      const branchId = String(params[2]);
      const serviceId = String(params[3]);
      const key = `${branchId}::${serviceId}`;
      inventory.set(key, Math.max(0, (inventory.get(key) ?? 0) - qty));
      lastChanges = 1;
      return { results: [], meta: { changes: 1 } };
    }
    if (q.startsWith("SELECT id FROM cash_shifts WHERE org_id = ? AND branch_id = ? AND status = 'open'")) {
      const branchId = String(params[1]);
      const found = [...shifts.values()].find((s) => s.branch_id === branchId && s.status === 'open');
      return { results: found ? [{ id: found.id }] : [], meta: { changes: 0 } };
    }
    if (q.startsWith('INSERT INTO cash_shifts')) {
      const id = String(params[0]);
      const branch_id = String(params[2]);
      const opened_at_iso = String(params[5]);
      const opening_cash_vnd = Number(params[6]);
      shifts.set(id, { id, branch_id, opening_cash_vnd, opened_at_iso, status: 'open' });
      return { results: [], meta: { changes: 1 } };
    }
    if (q.startsWith('SELECT id, opening_cash_vnd, opened_at_iso FROM cash_shifts WHERE id = ?')) {
      const sh = shifts.get(String(params[0]));
      return { results: sh && sh.status === 'open' ? [sh] : [], meta: { changes: 0 } };
    }
    if (q.startsWith('SELECT COALESCE(SUM(cash_part_vnd), 0) as sum_cash FROM pos_tickets')) {
      const branchId = String(params[1]);
      let sum = 0;
      for (const tk of tickets.values()) {
        if (tk.branchId === branchId && tk.status === 'paid') sum += tk.cashPart;
      }
      return { results: [{ sum_cash: sum }], meta: { changes: 0 } };
    }
    if (q.startsWith('SELECT COALESCE(SUM(amount_vnd), 0) as sum_refund FROM payment_ledger')) {
      return { results: [{ sum_refund: 0 }], meta: { changes: 0 } };
    }
    if (q.startsWith('UPDATE cash_shifts SET')) {
      const id = String(params[6]);
      const sh = shifts.get(id);
      if (sh) sh.status = 'closed';
      return { results: [], meta: { changes: 1 } };
    }
    return { results: [], meta: { changes: 1 } };
  };

  const db: D1DatabaseLike = {
    prepare(sql: string) {
      const makeStmt = (params: unknown[]): D1PreparedStatement & { __sql: string; __params: unknown[] } => ({
        __sql: sql,
        __params: params,
        bind(...next: unknown[]) {
          return makeStmt(next);
        },
        async first<T = Record<string, unknown>>() {
          const out = await executeStatement(sql, params);
          return (out.results[0] as T | undefined) ?? null;
        },
        async all<T = Record<string, unknown>>() {
          const out = await executeStatement(sql, params);
          return { results: out.results as T[], success: true };
        },
        async run() {
          const out = await executeStatement(sql, params);
          return { success: true, meta: out.meta };
        },
      });
      return makeStmt([]);
    },
    async batch<T = D1RunResult>(statements: D1PreparedStatement[]): Promise<T[]> {
      batchCalls += 1;
      const results: unknown[] = [];
      for (const st of statements) {
        const s = st as D1PreparedStatement & { __sql: string; __params: unknown[] };
        const out = await executeStatement(s.__sql, s.__params);
        results.push({ success: true, results: out.results, meta: out.meta });
      }
      return results as T[];
    },
  };

  return {
    db,
    appointments,
    tickets,
    inventory,
    shifts,
    consents,
    getBatchCalls: () => batchCalls,
  };
}

describe('LIEM BARBER OS V7.0 Enterprise — Soul & Architecture Invariants', () => {
  it('enforces single verified MB Bank 0986871271 with zero placeholder bank accounts across all 21 branches', () => {
    expect(SEED_TAXPAYERS).toHaveLength(1);
    expect(SEED_TAXPAYERS[0].bankAccountNumber).toBe('0986871271');
    expect(SEED_TAXPAYERS[0].bankAccountName).toBe('NGUYEN HUYNH THANH LIEM');
    expect(SEED_BRANCHES).toHaveLength(21);
    expect(SEED_BRANCHES.every((b) => b.taxpayerId === SEED_TAXPAYERS[0].id)).toBe(true);
    expect(BRAND_PROFILE.email).toBe('liembarbershop@gmail.com');
  });

  it('restores all 10 Chicano Radio stations (CSP-allowed HTTPS origins), 8 Living Themes & 7 Lookbook artworks', () => {
    expect(CHICANO_RADIO_STATIONS).toHaveLength(10);
    const allowedOrigins = new Set([
      'https://streams.fluxfm.de',
      'https://ice1.somafm.com',
      'https://dublab.out.airtime.pro',
      'https://stream.zeno.fm',
    ]);
    for (const st of CHICANO_RADIO_STATIONS) {
      expect(allowedOrigins.has(new URL(st.streamUrl).origin)).toBe(true);
      if (st.fallbackUrl) expect(allowedOrigins.has(new URL(st.fallbackUrl).origin)).toBe(true);
    }

    expect(LIVING_THEMES).toHaveLength(8);
    expect(LIVING_THEMES.every((th) => th.scrimClass.length > 0)).toBe(true);
    expect(SEED_ART_SHOWCASE).toHaveLength(7);
    expect(DEFAULT_MODULE_SETTINGS.enableRadio).toBe(true);
    expect(DEFAULT_MODULE_SETTINGS.enableLivingThemes).toBe(true);
    expect(DEFAULT_MODULE_SETTINGS.enableAcademy).toBe(false);
    expect(DEFAULT_MODULE_SETTINGS.enableCreatorStudio).toBe(false);

    const inv = buildInitialInventory(SEED_BRANCHES);
    expect(inv).toHaveLength(42);
    expect(inv.every((i) => i.qtyOnHand >= 15)).toBe(true);
  });

  it('scopes Academy as public and Studio/POS/HQ strictly by RBAC role', async () => {
    const boss = await createSignedSession(SEED_STAFF.find((s) => s.id === 'u_boss')!);
    const stylist = await createSignedSession(SEED_STAFF.find((s) => s.id === 'u_barber_nam')!);

    expect(canAccessSurface(null, 'academy')).toBe(true);
    expect(canAccessSurface(null, 'studio')).toBe(false);
    expect(canAccessSurface(stylist, 'studio')).toBe(true);
    expect(canAccessSurface(stylist, 'hq')).toBe(false);
    expect(canAccessSurface(boss, 'hq')).toBe(true);
  });

  it('executes D1 bookings atomically via batch(), records both PDPL consents, and caps 50 bookings at chair count', async () => {
    const mock = createStatefulMockD1();
    const env = { ALLOWED_ORIGIN: 'https://liembarbershop-os.pages.dev', DB: mock.db };

    const healthRes = await worker.fetch(new Request('https://api.test/api/v1/health'), env);
    const healthJson = (await healthRes.json()) as { service: string; db: string };
    expect(healthJson.service).toBe('liem-barber-v7-api');
    expect(healthJson.db).toBe('connected');

    // Fire 50 bookings against a 2-chair slot -> exactly 2 succeed, 48 return 409 SLOT_FULL
    let okCount = 0;
    let conflictCount = 0;
    for (let idx = 0; idx < 50; idx += 1) {
      const r = await worker.fetch(
        new Request('https://api.test/api/v1/public/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            branchId: 'b_q1',
            businessDate: '2029-12-31',
            slotTime: '14:00',
            serviceId: 'srv_signature',
            customerName: `Guest ${idx}`,
            customerPhone: `0909100${String(idx).padStart(3, '0')}`,
            consentServiceProfile: true,
            consentPublicGallery: idx === 0,
          }),
        }),
        env
      );
      if (r.status === 201) okCount += 1;
      else if (r.status === 409) conflictCount += 1;
    }
    expect(okCount).toBe(2);
    expect(conflictCount).toBe(48);
    expect(mock.getBatchCalls()).toBe(2);
    expect(mock.consents).toHaveLength(4); // 2 bookings x (service_profile_warranty + public_gallery_marketing)
  });

  it('guards against paid->pending state downgrade, rejects split mismatch, deducts retail stock idempotently & reconciles cash shifts', async () => {
    const mock = createStatefulMockD1();
    const secret = 'liem_v7_test_jwt_secret_32bytes!!';
    const env = { ALLOWED_ORIGIN: 'https://liembarbershop-os.pages.dev', JWT_SIGNING_SECRET: secret, DB: mock.db };

    const cashierJwt = await signJwtHs256(
      { sub: 'u_cashier_lan', org_id: 'org_liem', app_role: 'cashier', branch_id: 'b_q1', exp: Math.floor(Date.now() / 1000) + 3600 },
      secret
    );
    const bossJwt = await signJwtHs256(
      { sub: 'u_boss', org_id: 'org_liem', app_role: 'boss', branch_id: 'all', exp: Math.floor(Date.now() / 1000) + 3600 },
      secret
    );

    // 1. Open Cash Shift with 1,000,000 VND
    const openRes = await worker.fetch(
      new Request('https://api.test/api/v1/staff/shifts', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cashierJwt}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'open', branchId: 'b_q1', openingCashVnd: 1000000 }),
      }),
      env
    );
    expect(openRes.status).toBe(201);
    const openJson = (await openRes.json()) as { id: string };

    // 2. Sync paid ticket with retail item -> deducts stock (18 -> 17)
    const syncPayload = {
      mutations: [
        {
          id: 'm_paid_1',
          idempotencyKey: 'idem_paid_1',
          endpoint: '/api/v1/pos/payments',
          branchId: 'b_q1',
          payload: {
            id: 'tkt_v7_1',
            receiptCode: 'HD-Q1-0001',
            branchId: 'b_q1',
            businessDate: '2027-01-01',
            primaryStylistId: 'u_barber_nam',
            customerName: 'Anh Minh',
            subtotal: 380000,
            discountAmount: 0,
            tipAmount: 0,
            totalAmount: 380000,
            status: 'paid',
            paymentMethod: 'cash',
            cashPart: 380000,
            transferPart: 0,
            cardPart: 0,
            idempotencyKey: 'idem_paid_1',
            revision: 2,
            items: [{ serviceId: 'ret_pomade_suavecito', category: 'retail', qty: 1 }],
          },
        },
        {
          id: 'm_bad_split',
          idempotencyKey: 'idem_bad_split',
          endpoint: '/api/v1/pos/payments',
          branchId: 'b_q1',
          payload: {
            id: 'tkt_bad_split',
            branchId: 'b_q1',
            subtotal: 200000,
            discountAmount: 0,
            tipAmount: 0,
            totalAmount: 200000,
            status: 'paid',
            paymentMethod: 'split',
            cashPart: 50000,
            transferPart: 50000,
            cardPart: 0,
            idempotencyKey: 'idem_bad_split',
          },
        },
      ],
    };
    const syncRes = await worker.fetch(
      new Request('https://api.test/api/v1/staff/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cashierJwt}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(syncPayload),
      }),
      env
    );
    const syncJson = (await syncRes.json()) as { syncedIds: string[] };
    expect(syncJson.syncedIds).toContain('m_paid_1');
    expect(syncJson.syncedIds).not.toContain('m_bad_split');
    expect(mock.inventory.get('b_q1::ret_pomade_suavecito')).toBe(17);

    // 2b. Replaying the exact same paid mutation MUST NOT double-deduct stock (stays 17)
    await worker.fetch(
      new Request('https://api.test/api/v1/staff/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cashierJwt}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ mutations: [syncPayload.mutations[0]] }),
      }),
      env
    );
    expect(mock.inventory.get('b_q1::ret_pomade_suavecito')).toBe(17);

    // 3. Attempt illegal state downgrade (paid -> checkout_pending) -> MUST be rejected
    const downgradeRes = await worker.fetch(
      new Request('https://api.test/api/v1/staff/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cashierJwt}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mutations: [
            {
              id: 'm_downgrade',
              idempotencyKey: 'idem_dg',
              endpoint: '/api/v1/pos/tickets',
              branchId: 'b_q1',
              payload: {
                id: 'tkt_v7_1',
                branchId: 'b_q1',
                subtotal: 380000,
                discountAmount: 0,
                tipAmount: 0,
                totalAmount: 380000,
                status: 'checkout_pending',
                idempotencyKey: 'idem_dg',
                revision: 3,
              },
            },
          ],
        }),
      }),
      env
    );
    const downgradeJson = (await downgradeRes.json()) as { syncedIds: string[] };
    expect(downgradeJson.syncedIds).not.toContain('m_downgrade');

    // 4. Close Cash Shift: opening 1,000,000 + paid cash 380,000 = 1,380,000 expected; counted 1,370,000 -> -10,000 variance
    const closeRes = await worker.fetch(
      new Request('https://api.test/api/v1/staff/shifts', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cashierJwt}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'close', branchId: 'b_q1', shiftId: openJson.id, countedCashVnd: 1370000, note: 'Thiếu 10k lẻ' }),
      }),
      env
    );
    expect(closeRes.status).toBe(200);
    const closeJson = (await closeRes.json()) as { expectedCashVnd: number; varianceVnd: number };
    expect(closeJson.expectedCashVnd).toBe(1380000);
    expect(closeJson.varianceVnd).toBe(-10000);

    // 5. HQ Branch creation RBAC: cashier -> 403, boss -> 201
    const cashierHq = await worker.fetch(
      new Request('https://api.test/api/v1/hq/branches', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cashierJwt}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'Q2', name: 'Quận 2', address: 'Thảo Điền', chairsCount: 4 }),
      }),
      env
    );
    expect(cashierHq.status).toBe(403);

    const bossHq = await worker.fetch(
      new Request('https://api.test/api/v1/hq/branches', {
        method: 'POST',
        headers: { Authorization: `Bearer ${bossJwt}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: 'Q2', name: 'Quận 2', address: 'Thảo Điền', chairsCount: 4 }),
      }),
      env
    );
    expect(bossHq.status).toBe(201);
  });

  it('enforces V7.5 booking code entropy, atomic daily voucher lockout, and verified lookup/cancel/reschedule contracts', async () => {
    const voucherLocks = new Set<string>();
    const rateHits = new Map<string, number>();
    const bookings = new Map<string, { id: string; org_id: string; branch_id: string; booking_code: string; business_date: string; slot_time: string; customer_phone: string; status: string }>();

    const v75Db: D1DatabaseLike = {
      prepare(sql: string) {
        const q = sql.trim().replace(/\s+/g, ' ');
        const makeStmt = (params: unknown[]): D1PreparedStatement => ({
          bind: (...args: unknown[]) => makeStmt(args),
          first: async <T = Record<string, unknown>>() => {
            if (q.includes('INSERT INTO public_rate_limits')) {
              const key = String(params[0]);
              const next = (rateHits.get(key) ?? 0) + 1;
              rateHits.set(key, next);
              return { attempts: next } as T;
            }
            if (q.includes('FROM branches WHERE id = ?')) return { id: 'b_q1', org_id: 'org_liem_barber', code: 'HCMQ1', chairs_count: 4 } as T;
            if (q.includes('FROM services WHERE id = ?')) return { id: 'srv_signature', name_vi: 'Combo Signature', price_vnd: 150000 } as T;
            if (q.includes('FROM appointments WHERE id = ?')) return null;
            if (q.includes('FROM appointments a JOIN branches b')) {
              const code = String(params[0]);
              const phone = String(params[1]);
              const found = [...bookings.values()].find((b) => b.booking_code === code && b.customer_phone === phone);
              if (!found) return null;
              return { ...found, branch_name: 'Quận 1', branch_address: '51 Đặng Dung', service_id: 'srv_signature', service_name_vi: 'Combo Signature', service_price_vnd: 150000, discount_vnd: 20000, voucher_code: 'LIEM20K', customer_name: 'Khách V75', note: '', chairs_count: 4 } as T;
            }
            if (q.includes('FROM appointments WHERE UPPER(booking_code) = ?')) {
              const code = String(params[0]);
              const phone = String(params[1]);
              return ([...bookings.values()].find((b) => b.booking_code === code && b.customer_phone === phone) ?? null) as T;
            }
            if (q.includes('FROM customer_profiles')) return { visits_count: 3, total_spent_vnd: 450000 } as T;
            return null;
          },
          all: async <T = Record<string, unknown>>() => ({ results: [] as T[], success: true }),
          run: async () => {
            if (q.startsWith('INSERT INTO appointments')) {
              const [id, org_id, branch_id, booking_code, business_date, slot_time] = params;
              const customer_phone = String(params[11]);
              bookings.set(String(id), { id: String(id), org_id: String(org_id), branch_id: String(branch_id), booking_code: String(booking_code), business_date: String(business_date), slot_time: String(slot_time), customer_phone, status: 'confirmed' });
              return { success: true, meta: { changes: 1 } };
            }
            if (q.startsWith('INSERT INTO voucher_redemptions')) {
              const key = `${params[0]}:${params[1]}:${params[2]}:${params[3]}`;
              if (voucherLocks.has(key)) throw new Error('UNIQUE constraint failed: voucher_redemptions');
              voucherLocks.add(key);
              return { success: true, meta: { changes: 1 } };
            }
            if (q.startsWith('UPDATE appointments SET business_date')) {
              const [date, slot, id] = params;
              const bk = bookings.get(String(id));
              if (!bk) return { success: true, meta: { changes: 0 } };
              bk.business_date = String(date);
              bk.slot_time = String(slot);
              return { success: true, meta: { changes: 1 } };
            }
            if (q.startsWith("UPDATE appointments SET status = 'cancelled'")) {
              const bk = bookings.get(String(params[0]));
              if (!bk) return { success: true, meta: { changes: 0 } };
              bk.status = 'cancelled';
              return { success: true, meta: { changes: 1 } };
            }
            if (q.startsWith('DELETE FROM voucher_redemptions')) {
              voucherLocks.clear();
              return { success: true, meta: { changes: 1 } };
            }
            return { success: true, meta: { changes: 1 } };
          },
        });
        return makeStmt([]);
      },
      async batch<T = D1RunResult>(stmts: D1PreparedStatement[]): Promise<T[]> {
        const snapshotBookings = new Map([...bookings.entries()].map(([k, v]) => [k, { ...v }]));
        const snapshotVouchers = new Set(voucherLocks);
        try {
          const out: D1RunResult[] = [];
          for (const st of stmts) out.push(await st.run());
          return out as T[];
        } catch (err) {
          bookings.clear();
          for (const [k, v] of snapshotBookings.entries()) bookings.set(k, v);
          voucherLocks.clear();
          for (const v of snapshotVouchers) voucherLocks.add(v);
          throw err;
        }
      },
    };

    const env = { DB: v75Db, JWT_SIGNING_SECRET: 'test-jwt-secret-key-v75-minimum-32-chars', ALLOWED_ORIGIN: 'https://liembarbershop-os.pages.dev' };
    const bookBody = {
      branchId: 'b_q1',
      businessDate: '2029-12-30',
      slotTime: '14:00',
      serviceId: 'srv_signature',
      customerName: 'Khách V75',
      customerPhone: '0909888777',
      voucherCode: 'LIEM20K',
      consentServiceProfile: true,
    };

    // 1. First booking with LIEM20K succeeds with hard-to-guess code
    const r1 = await worker.fetch(new Request('https://api.test/api/v1/public/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bookBody) }), env);
    expect(r1.status).toBe(201);
    const j1 = (await r1.json()) as { bookingCode: string; discountVnd: number };
    expect(j1.bookingCode).toMatch(/^LB-HCMQ1-[A-Z0-9]{4}$/);
    expect(j1.discountVnd).toBe(20000);

    // 2. Second booking same phone same day with LIEM20K MUST reject 409 & roll back booking
    const r2 = await worker.fetch(new Request('https://api.test/api/v1/public/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...bookBody, slotTime: '15:00' }) }), env);
    expect(r2.status).toBe(409);
    const j2 = (await r2.json()) as { error: string };
    expect(j2.error).toBe('VOUCHER_ALREADY_USED_TODAY');
    expect(bookings.size).toBe(1);

    // 3. Lookup with wrong phone -> 404; right code + phone -> 200 with verified SILVER MEMBER loyalty
    const badLookup = await worker.fetch(new Request('https://api.test/api/v1/public/bookings/lookup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingCode: j1.bookingCode, customerPhone: '0909000000' }) }), env);
    expect(badLookup.status).toBe(404);
    const okLookup = await worker.fetch(new Request('https://api.test/api/v1/public/bookings/lookup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingCode: j1.bookingCode, customerPhone: '0909888777' }) }), env);
    expect(okLookup.status).toBe(200);
    const lookupJson = (await okLookup.json()) as { loyalty: { tier: string; visitsCount: number } };
    expect(lookupJson.loyalty.tier).toBe('SILVER MEMBER');
    expect(lookupJson.loyalty.visitsCount).toBe(3);

    // 4. Reschedule & Cancel succeed atomically
    const resched = await worker.fetch(new Request('https://api.test/api/v1/public/bookings/reschedule', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingCode: j1.bookingCode, customerPhone: '0909888777', businessDate: '2029-12-30', slotTime: '16:30' }) }), env);
    expect(resched.status).toBe(200);
    const cancel = await worker.fetch(new Request('https://api.test/api/v1/public/bookings/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingCode: j1.bookingCode, customerPhone: '0909888777' }) }), env);
    expect(cancel.status).toBe(200);
  });
});
