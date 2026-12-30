/**
 * LIEM BARBER SHOP MULTI-CHAIN OS V6.0 TITANIUM — Cloudflare Workers Edge API (D1-Backed)
 * - Zero external runtime dependencies (pure Web Crypto + Cloudflare D1 SQL)
 * - Real PBKDF2-SHA256 staff auth + D1 persistent lockout + HMAC-SHA256 JWT + RBAC
 * - Real D1 persistence for Bookings, PDPL Consents, Queue, POS Sync, E-Invoice Queue & IPN Settlement
 * - Spec-compliant HTTP 204 CORS preflight + strict security headers
 * - VNPay (HMAC-SHA512 + % 100 integer guard), MoMo (HMAC-SHA256), SePay Bearer/Apikey webhooks
 */

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
  run(): Promise<{ success: boolean; meta?: Record<string, unknown> }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatement;
}

export interface WorkerEnv {
  DB?: D1DatabaseLike;
  ALLOWED_ORIGIN: string;
  JWT_SIGNING_SECRET?: string;
  VNPAY_HASH_SECRET?: string;
  MOMO_SECRET_KEY?: string;
  SEPAY_WEBHOOK_TOKEN?: string;
  EINVOICE_MODE?: string;
}

export interface JwtClaims {
  sub: string;
  org_id: string;
  app_role: string;
  branch_id: string;
  exp: number;
}

export interface IpnOrderRecord {
  orderId: string;
  expectedAmountVnd: number;
  status: 'pending' | 'paid' | 'refunded' | 'voided';
  branchId: string;
}

export interface IpnVerificationResult {
  ok: boolean;
  code:
    | 'SETTLED'
    | 'ALREADY_PAID_IDEMPOTENT'
    | 'ORDER_ALREADY_REFUNDED'
    | 'ORDER_ALREADY_VOIDED'
    | 'CONCURRENT_STATE_CONFLICT'
    | 'GATEWAY_PAYMENT_FAILED'
    | 'INVALID_SIGNATURE'
    | 'ORDER_NOT_FOUND'
    | 'AMOUNT_MISMATCH'
    | 'INVALID_PAYLOAD';
  orderId?: string;
}

const DAILY_VOUCHER_CODE = 'LIEM20K';
const DAILY_VOUCHER_VALUE = 20_000;
const PBKDF2_ITERATIONS = 100_000;
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;
const SESSION_TTL_SEC = 8 * 60 * 60;

const HQ_ROLES = new Set(['super_admin', 'boss']);
const EINVOICE_ALLOWED_ROLES = new Set(['super_admin', 'boss', 'store_manager', 'cashier']);
const POS_ALLOWED_ROLES = new Set([
  'super_admin',
  'boss',
  'store_manager',
  'stylist',
  'color_perm_master',
  'cashier',
  'security',
]);

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecodeToString(b64u: string): string {
  const pad = b64u.length % 4 === 0 ? '' : '='.repeat(4 - (b64u.length % 4));
  const b64 = b64u.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hmacHex(algorithm: 'SHA-256' | 'SHA-512', secret: string, data: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return toHex(sig);
}

async function sha256Hex(data: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return toHex(buf);
}

async function derivePinHash(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    256
  );
  return toHex(bits);
}

async function hmacBase64Url(secret: string, data: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return base64UrlEncode(new Uint8Array(sig));
}

export async function signJwtHs256(claims: JwtClaims, secret: string): Promise<string> {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(JSON.stringify(claims));
  const signature = await hmacBase64Url(secret, `${header}.${payload}`);
  return `${header}.${payload}.${signature}`;
}

export async function verifyJwtHs256(token: string, secret: string | undefined): Promise<JwtClaims | null> {
  if (!secret || secret.length < 16) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  try {
    const header = JSON.parse(base64UrlDecodeToString(headerB64)) as { alg?: string };
    if (header.alg !== 'HS256') return null;
    const expectedSig = await hmacBase64Url(secret, `${headerB64}.${payloadB64}`);
    if (!timingSafeEqualStr(sigB64, expectedSig)) return null;
    const p = JSON.parse(base64UrlDecodeToString(payloadB64)) as Partial<JwtClaims>;
    if (
      !p ||
      typeof p.sub !== 'string' ||
      p.sub.length < 1 ||
      typeof p.org_id !== 'string' ||
      p.org_id.length < 1 ||
      typeof p.app_role !== 'string' ||
      p.app_role.length < 1 ||
      typeof p.branch_id !== 'string' ||
      p.branch_id.length < 1 ||
      typeof p.exp !== 'number' ||
      !Number.isInteger(p.exp)
    ) {
      return null;
    }
    if (Math.floor(Date.now() / 1000) >= p.exp) return null;
    return p as JwtClaims;
  } catch {
    return null;
  }
}

function vnpayEncode(val: string): string {
  return encodeURIComponent(val).replace(/%20/g, '+');
}

export async function verifyVnpayIpnSignature(
  params: Record<string, string>,
  secretKey: string
): Promise<boolean> {
  const receivedHash = (params.vnp_SecureHash || '').toLowerCase();
  if (!receivedHash || !secretKey) return false;

  const sortedKeys = Object.keys(params)
    .filter((k) => k.startsWith('vnp_') && k !== 'vnp_SecureHash' && k !== 'vnp_SecureHashType')
    .sort();
  if (sortedKeys.length === 0) return false;

  const signData = sortedKeys.map((k) => `${k}=${vnpayEncode(params[k] ?? '')}`).join('&');
  const expected = await hmacHex('SHA-512', secretKey, signData);
  return timingSafeEqualStr(receivedHash, expected.toLowerCase());
}

export async function verifyMomoIpnSignature(
  body: Record<string, string | number>,
  secretKey: string
): Promise<boolean> {
  const receivedSig = String(body.signature || '').toLowerCase();
  if (!receivedSig || !secretKey) return false;

  const rawSignature =
    `accessKey=${body.accessKey}&amount=${body.amount}&extraData=${body.extraData}` +
    `&message=${body.message}&orderId=${body.orderId}&orderInfo=${body.orderInfo}` +
    `&orderType=${body.orderType}&partnerCode=${body.partnerCode}&payType=${body.payType}` +
    `&requestId=${body.requestId}&responseTime=${body.responseTime}&resultCode=${body.resultCode}` +
    `&transId=${body.transId}`;

  const expected = await hmacHex('SHA-256', secretKey, rawSignature);
  return timingSafeEqualStr(receivedSig, expected.toLowerCase());
}

export function verifySepayWebhookAuth(authHeader: string | null, expectedToken: string | undefined): boolean {
  if (!authHeader || !expectedToken || expectedToken.length < 16) return false;
  const trimmed = authHeader.trim();
  const prefix = trimmed.startsWith('Apikey ') ? 'Apikey ' : trimmed.startsWith('Bearer ') ? 'Bearer ' : null;
  if (!prefix) return false;
  return timingSafeEqualStr(trimmed.slice(prefix.length), expectedToken);
}

export async function processPaymentIpn(
  signatureValid: boolean,
  gatewaySuccess: boolean,
  orderId: string,
  paidAmountVnd: number,
  lookupOrder: (id: string) => Promise<IpnOrderRecord | null>,
  markPaid: (id: string) => Promise<void>
): Promise<IpnVerificationResult> {
  if (!signatureValid) return { ok: false, code: 'INVALID_SIGNATURE' };
  if (!gatewaySuccess) return { ok: false, code: 'GATEWAY_PAYMENT_FAILED', orderId };
  const order = await lookupOrder(orderId);
  if (!order) return { ok: false, code: 'ORDER_NOT_FOUND', orderId };
  if (!Number.isInteger(paidAmountVnd) || paidAmountVnd !== order.expectedAmountVnd) {
    return { ok: false, code: 'AMOUNT_MISMATCH', orderId };
  }
  if (order.status === 'paid') return { ok: true, code: 'ALREADY_PAID_IDEMPOTENT', orderId };
  if (order.status === 'refunded') return { ok: false, code: 'ORDER_ALREADY_REFUNDED', orderId };
  if (order.status === 'voided') return { ok: false, code: 'ORDER_ALREADY_VOIDED', orderId };
  await markPaid(orderId);
  return { ok: true, code: 'SETTLED', orderId };
}

function getVnNowParts(): { date: string; hm: string } {
  const now = new Date();
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = dateParts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = dateParts.find((p) => p.type === 'month')?.value ?? '01';
  const d = dateParts.find((p) => p.type === 'day')?.value ?? '01';
  const hm = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
  return { date: `${y}-${m}-${d}`, hm };
}

function randomId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

function maskPhone(phone: string): string {
  const clean = phone.replace(/\D/g, '');
  if (clean.length < 7) return '***';
  return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
}

function resolveAllowedOrigin(reqOrigin: string | null, configured: string): string {
  const list = configured
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (reqOrigin && list.includes(reqOrigin)) return reqOrigin;
  return list[0] || 'https://liembarbershop-os.pages.dev';
}

function buildHeaders(origin: string, contentType?: string): Record<string, string> {
  const hdrs: Record<string, string> = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Idempotency-Key',
    Vary: 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Cache-Control': 'no-store',
  };
  if (contentType) hdrs['Content-Type'] = contentType;
  return hdrs;
}

function jsonResponse(data: unknown, status: number, origin: string): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: buildHeaders(origin, 'application/json; charset=UTF-8'),
  });
}

function validateEInvoicePayload(b: unknown): {
  ticketId: string;
  receiptCode: string;
  taxCode: string;
  eInvoiceSerial: string;
  totalVnd: number;
  buyerName: string;
} {
  if (!b || typeof b !== 'object') throw new Error('INVALID_PAYLOAD');
  const o = b as Record<string, unknown>;
  if (typeof o.ticketId !== 'string' || o.ticketId.length < 4) throw new Error('INVALID_TICKET_ID');
  if (typeof o.receiptCode !== 'string' || o.receiptCode.length < 6) throw new Error('INVALID_RECEIPT_CODE');
  if (typeof o.taxCode !== 'string' || o.taxCode.length < 10) throw new Error('INVALID_TAX_CODE');
  if (typeof o.eInvoiceSerial !== 'string' || o.eInvoiceSerial.length < 4) throw new Error('INVALID_EINVOICE_SERIAL');
  if (typeof o.totalVnd !== 'number' || !Number.isInteger(o.totalVnd) || o.totalVnd <= 0) {
    throw new Error('INVALID_TOTAL_VND');
  }
  if (typeof o.buyerName !== 'string' || o.buyerName.trim().length < 1) throw new Error('INVALID_BUYER_NAME');
  return {
    ticketId: o.ticketId,
    receiptCode: o.receiptCode,
    taxCode: o.taxCode,
    eInvoiceSerial: o.eInvoiceSerial,
    totalVnd: o.totalVnd,
    buyerName: o.buyerName.trim(),
  };
}

function canAccessBranch(claims: JwtClaims, branchId: string): boolean {
  if (HQ_ROLES.has(claims.app_role) || claims.branch_id === 'all') return true;
  return claims.branch_id === branchId;
}

async function settleIpnInD1(
  db: D1DatabaseLike,
  gateway: 'vnpay' | 'momo' | 'sepay',
  eventKey: string,
  orderId: string,
  paidAmountVnd: number,
  rawPayload: string
): Promise<IpnVerificationResult> {
  const payloadHash = await sha256Hex(rawPayload);
  let concurrentConflict = false;
  const res = await processPaymentIpn(
    true,
    true,
    orderId,
    paidAmountVnd,
    async (id) => {
      const row = await db
        .prepare('SELECT id, branch_id, total_vnd, status FROM pos_tickets WHERE id = ? OR receipt_code = ? LIMIT 1')
        .bind(id, id)
        .first<{ id: string; branch_id: string; total_vnd: number; status: string }>();
      if (!row) return null;
      const mappedStatus: IpnOrderRecord['status'] =
        row.status === 'paid'
          ? 'paid'
          : row.status === 'refunded'
            ? 'refunded'
            : row.status === 'voided'
              ? 'voided'
              : 'pending';
      return {
        orderId: row.id,
        expectedAmountVnd: Number(row.total_vnd),
        status: mappedStatus,
        branchId: row.branch_id,
      };
    },
    async (id) => {
      const row = await db
        .prepare('SELECT id, org_id, branch_id, taxpayer_id, total_vnd FROM pos_tickets WHERE id = ? OR receipt_code = ? LIMIT 1')
        .bind(id, id)
        .first<{ id: string; org_id: string; branch_id: string; taxpayer_id: string; total_vnd: number }>();
      if (!row) {
        concurrentConflict = true;
        return;
      }
      const nowIso = new Date().toISOString();
      const upd = await db
        .prepare(
          "UPDATE pos_tickets SET status = 'paid', payment_method = 'vietqr', transfer_part_vnd = total_vnd, einvoice_status = CASE WHEN total_vnd > 0 THEN 'queued' ELSE 'not_required' END, paid_at_iso = ?, revision = revision + 1 WHERE id = ? AND status IN ('checkout_pending', 'payment_pending')"
        )
        .bind(nowIso, row.id)
        .run();
      if (Number(upd.meta?.changes ?? 0) !== 1) {
        concurrentConflict = true;
        return;
      }
      await db
        .prepare(
          `INSERT OR IGNORE INTO payment_ledger (id, org_id, branch_id, taxpayer_id, ticket_id, event_type, method, amount_vnd, gateway_ref, idempotency_key)
           VALUES (?, ?, ?, ?, ?, 'settlement', 'vietqr', ?, ?, ?)`
        )
        .bind(randomId('pay'), row.org_id, row.branch_id, row.taxpayer_id, row.id, row.total_vnd, eventKey, `ipn_${gateway}_${eventKey}`)
        .run();
    }
  );

  const finalRes: IpnVerificationResult = concurrentConflict
    ? { ok: false, code: 'CONCURRENT_STATE_CONFLICT', orderId }
    : res;

  await db
    .prepare(
      `INSERT OR IGNORE INTO webhook_events (id, gateway, event_key, order_id, amount_vnd, outcome, payload_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(randomId('wh'), gateway, eventKey, orderId, paidAmountVnd, finalRes.code, payloadHash)
    .run();

  return finalRes;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const allowedOrigin = resolveAllowedOrigin(
      request.headers.get('Origin'),
      env.ALLOWED_ORIGIN || 'https://liembarbershop-os.pages.dev'
    );

    // Spec-compliant 204 No Content preflight (MUST pass null body)
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: buildHeaders(allowedOrigin) });
    }

    const url = new URL(request.url);

    // 1. Health & D1 Connectivity Check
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
          service: 'liem-barber-v6-api',
          db: dbStatus,
          branchesCount,
          timezone: 'Asia/Ho_Chi_Minh',
          eInvoiceMode: env.EINVOICE_MODE || 'sandbox',
        },
        200,
        allowedOrigin
      );
    }

    // 2. Public Booking Bootstrap (zero sensitive staff credentials or salary exposed)
    if (url.pathname === '/api/v1/public/bootstrap' && request.method === 'GET') {
      if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
      const vn = getVnNowParts();
      const [br, sv, st, bk] = await Promise.all([
        env.DB.prepare('SELECT id, code, city, city_name, name, short_name, address, phone, google_map_url, chairs_count, opening_hours, status, taxpayer_id FROM branches ORDER BY rowid').all(),
        env.DB.prepare('SELECT id, name_vi, name_en, description_vi, description_en, category, price_vnd, duration_min, popular FROM services WHERE active = 1 ORDER BY rowid').all(),
        env.DB.prepare("SELECT id, branch_id, full_name, title_vi, title_en, role FROM staff_accounts WHERE active = 1 AND role IN ('stylist', 'color_perm_master', 'store_manager')").all(),
        env.DB.prepare("SELECT branch_id, business_date, slot_time, preferred_stylist_id, status FROM appointments WHERE business_date >= ? AND status NOT IN ('cancelled', 'no_show')").bind(vn.date).all(),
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
        },
        200,
        allowedOrigin
      );
    }

    // 3. Public Queue TV Snapshot (PDPL-masked phone, read-only)
    if (url.pathname === '/api/v1/public/queue' && request.method === 'GET') {
      if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
      const branchId = url.searchParams.get('branchId') || 'b_q1';
      const vn = getVnNowParts();
      const [chairsRes, bookingsRes] = await Promise.all([
        env.DB.prepare('SELECT id, branch_id, chair_number, status, stylist_id, client_name, started_at_iso, chemical_ends_at_iso FROM pos_chairs WHERE branch_id = ? ORDER BY chair_number').bind(branchId).all(),
        env.DB.prepare("SELECT id, booking_code, slot_time, service_name_vi, customer_name, customer_phone, status FROM appointments WHERE branch_id = ? AND business_date = ? AND status IN ('confirmed', 'checked_in', 'in_service') ORDER BY slot_time ASC").bind(branchId, vn.date).all(),
      ]);
      const safeBookings = bookingsRes.results.map((b) => ({
        ...b,
        customer_phone: maskPhone(String(b.customer_phone || '')),
      }));
      return jsonResponse({ ok: true, vnDate: vn.date, vnTime: vn.hm, chairs: chairsRes.results, bookings: safeBookings }, 200, allowedOrigin);
    }

    // 4. Public Booking Creation -> Authoritative D1 Persistence + PDPL Consent Record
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
          if (!validStylist) {
            return jsonResponse({ ok: false, error: 'INVALID_STYLIST_FOR_BRANCH' }, 400, allowedOrigin);
          }
        }

        // Idempotent duplicate check by client id
        const existing = await env.DB.prepare('SELECT id, booking_code, status FROM appointments WHERE id = ?')
          .bind(clientBookingId)
          .first<{ id: string; booking_code: string; status: string }>();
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

        // Server-authoritative monotonic bookingCode (never trust client-supplied bookingCode)
        const prefix = `LB-${branch.code}-`;
        const maxRow = await env.DB.prepare(
          'SELECT MAX(CAST(substr(booking_code, ?) AS INTEGER)) as max_seq FROM appointments WHERE branch_id = ? AND booking_code LIKE ?'
        )
          .bind(prefix.length + 1, branchId, `${prefix}%`)
          .first<{ max_seq: number | null }>();
        const seqNum = Math.max(100, Number(maxRow?.max_seq ?? 100)) + 1;
        const bookingCode = `${prefix}${seqNum}`;
        const nowIso = new Date().toISOString();

        try {
          await env.DB.prepare(
            `INSERT INTO appointments (
              id, org_id, branch_id, booking_code, business_date, slot_time,
              service_id, service_name_vi, service_price_vnd, preferred_stylist_id,
              customer_name, customer_phone, note, voucher_code, discount_vnd,
              consent_service_profile, consent_public_gallery, status, source, revision, created_at_iso
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'confirmed', 'web_booking', 1, ?)`
          )
            .bind(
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
            )
            .run();
        } catch (insertErr) {
          const msg = insertErr instanceof Error ? insertErr.message : '';
          if (msg.includes('uq_d1_appointments_stylist_slot') || msg.includes('UNIQUE')) {
            return jsonResponse({ ok: false, error: 'SLOT_CONFLICT_RETRY' }, 409, allowedOrigin);
          }
          throw insertErr;
        }

        await env.DB.prepare(
          `INSERT INTO consent_records (id, org_id, branch_id, customer_phone, purpose, granted)
           VALUES (?, ?, ?, ?, 'service_profile_warranty', 1)`
        )
          .bind(randomId('con'), branch.org_id, branch.id, customerPhone)
          .run();

        if (consentPublicGallery) {
          await env.DB.prepare(
            `INSERT INTO consent_records (id, org_id, branch_id, customer_phone, purpose, granted)
             VALUES (?, ?, ?, ?, 'public_gallery_marketing', 1)`
          )
            .bind(randomId('con'), branch.org_id, branch.id, customerPhone)
            .run();
        }

        await env.DB.prepare(
          `INSERT INTO audit_events (id, org_id, branch_id, actor_staff_id, actor_role, action, entity_type, entity_id, summary, created_at_iso)
           VALUES (?, ?, ?, NULL, 'customer', 'BOOKING_CREATED_CLOUD', 'booking', ?, ?, ?)`
        )
          .bind(randomId('aud'), branch.org_id, branch.id, clientBookingId, `${bookingCode} — ${customerName} (${slotTime} ${businessDate})`, nowIso)
          .run();

        return jsonResponse(
          { ok: true, id: clientBookingId, bookingCode, discountVnd, voucherCode: validVoucher ? DAILY_VOUCHER_CODE : null },
          201,
          allowedOrigin
        );
      } catch (err) {
        return jsonResponse(
          { ok: false, error: err instanceof Error ? err.message : 'BOOKING_FAILED' },
          400,
          allowedOrigin
        );
      }
    }

    // 5. Staff PBKDF2 Auth -> Persistent D1 Lockout + Real HS256 JWT Issuance
    if (url.pathname === '/api/v1/auth/login' && request.method === 'POST') {
      if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
      if (!env.JWT_SIGNING_SECRET || env.JWT_SIGNING_SECRET.length < 16) {
        return jsonResponse({ ok: false, error: 'JWT_SECRET_NOT_CONFIGURED' }, 503, allowedOrigin);
      }
      try {
        const body = (await request.json()) as { staffId?: string; pin?: string };
        const staffId = String(body.staffId || '').trim();
        const pin = String(body.pin || '').trim();
        if (!staffId || !/^\d{4,8}$/.test(pin)) {
          return jsonResponse({ ok: false, error: 'INVALID_CREDENTIALS' }, 401, allowedOrigin);
        }

        const nowMs = Date.now();
        const lock = await env.DB.prepare('SELECT attempts, locked_until_ms FROM pin_lockouts WHERE staff_id = ?')
          .bind(staffId)
          .first<{ attempts: number; locked_until_ms: number }>();
        if (lock && Number(lock.locked_until_ms) > nowMs) {
          return jsonResponse({ ok: false, error: 'ACCOUNT_LOCKED', retryAfterSec: Math.ceil((Number(lock.locked_until_ms) - nowMs) / 1000) }, 429, allowedOrigin);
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
          // Equalize timing to avoid staffId enumeration
          await derivePinHash(pin, 'lb_dummy_timing_salt_v6');
          return jsonResponse({ ok: false, error: 'INVALID_CREDENTIALS' }, 401, allowedOrigin);
        }

        const candidate = await derivePinHash(pin, staff.pin_salt);
        if (!timingSafeEqualStr(candidate, staff.pin_hash)) {
          const nextAttempts = Number(lock?.attempts ?? 0) + 1;
          const lockedUntil = nextAttempts >= MAX_PIN_ATTEMPTS ? nowMs + LOCKOUT_MS : 0;
          await env.DB.prepare(
            `INSERT INTO pin_lockouts (staff_id, attempts, locked_until_ms, updated_at)
             VALUES (?, ?, ?, datetime('now'))
             ON CONFLICT(staff_id) DO UPDATE SET attempts = excluded.attempts, locked_until_ms = excluded.locked_until_ms, updated_at = excluded.updated_at`
          )
            .bind(staffId, nextAttempts, lockedUntil)
            .run();
          return jsonResponse({ ok: false, error: 'INVALID_CREDENTIALS' }, 401, allowedOrigin);
        }

        await env.DB.prepare('DELETE FROM pin_lockouts WHERE staff_id = ?').bind(staffId).run();
        const exp = Math.floor(nowMs / 1000) + SESSION_TTL_SEC;
        const claims: JwtClaims = {
          sub: staff.id,
          org_id: staff.org_id,
          app_role: staff.role,
          branch_id: staff.branch_id,
          exp,
        };
        const token = await signJwtHs256(claims, env.JWT_SIGNING_SECRET);
        return jsonResponse({ ok: true, token, claims, name: staff.full_name }, 200, allowedOrigin);
      } catch {
        return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400, allowedOrigin);
      }
    }

    // 6. Authenticated Staff Outbox Sync -> Writes POS Tickets, Payments, Refunds, Bookings to D1
    if (url.pathname === '/api/v1/staff/sync' && request.method === 'POST') {
      if (!env.DB) return jsonResponse({ ok: false, error: 'DB_UNBOUND' }, 503, allowedOrigin);
      const authHeader = request.headers.get('Authorization') || '';
      if (!authHeader.startsWith('Bearer ')) return jsonResponse({ ok: false, error: 'UNAUTHORIZED' }, 401, allowedOrigin);
      const claims = await verifyJwtHs256(authHeader.slice(7).trim(), env.JWT_SIGNING_SECRET);
      if (!claims || !POS_ALLOWED_ROLES.has(claims.app_role)) {
        return jsonResponse({ ok: false, error: 'INVALID_OR_FORBIDDEN_JWT' }, 401, allowedOrigin);
      }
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

          if (m.endpoint === '/api/v1/pos/tickets' || m.endpoint === '/api/v1/pos/payments') {
            const p = m.payload;
            const payloadBranchId = String(p.branchId || '').trim();
            // Prevent cross-branch forgery: payload branchId MUST equal authorized envelope branchId
            if (!payloadBranchId || payloadBranchId !== envelopeBranchId || !canAccessBranch(claims, payloadBranchId)) {
              continue;
            }
            const status = String(p.status || 'checkout_pending');
            // Strictly enforce cashier/manager/boss RBAC for payment settlement
            if (m.endpoint === '/api/v1/pos/payments' || status === 'paid' || status === 'refunded') {
              if (!EINVOICE_ALLOWED_ROLES.has(claims.app_role)) {
                continue;
              }
            }
            const subtotal = Number(p.subtotal ?? -1);
            const discount = Number(p.discountAmount ?? -1);
            const tip = Number(p.tipAmount ?? -1);
            const total = Number(p.totalAmount ?? -1);
            if (
              !Number.isInteger(subtotal) ||
              subtotal < 0 ||
              !Number.isInteger(discount) ||
              discount < 0 ||
              discount > subtotal ||
              !Number.isInteger(tip) ||
              tip < 0 ||
              !Number.isInteger(total) ||
              total !== subtotal - discount + tip
            ) {
              continue;
            }

            const upsertRes = await env.DB.prepare(
              `INSERT INTO pos_tickets (
                id, org_id, branch_id, taxpayer_id, receipt_code, business_date, chair_number,
                booking_id, primary_stylist_id, customer_name, customer_phone, items_json,
                subtotal_vnd, discount_vnd, voucher_code, tip_vnd, total_vnd, status,
                payment_method, cash_part_vnd, transfer_part_vnd, card_part_vnd, idempotency_key,
                einvoice_status, reprint_count, revision, created_at_iso, paid_at_iso, paid_by_staff_id
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                status = excluded.status,
                payment_method = excluded.payment_method,
                cash_part_vnd = excluded.cash_part_vnd,
                transfer_part_vnd = excluded.transfer_part_vnd,
                card_part_vnd = excluded.card_part_vnd,
                paid_at_iso = excluded.paid_at_iso,
                paid_by_staff_id = excluded.paid_by_staff_id,
                reprint_count = excluded.reprint_count,
                revision = excluded.revision
              WHERE excluded.revision >= pos_tickets.revision
                AND pos_tickets.org_id = excluded.org_id
                AND pos_tickets.branch_id = excluded.branch_id`
            )
              .bind(
                String(p.id),
                claims.org_id,
                payloadBranchId,
                String(p.taxpayerId),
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
                Number(p.cashPart || 0),
                Number(p.transferPart || 0),
                Number(p.cardPart || 0),
                String(p.idempotencyKey),
                String(p.eInvoiceStatus || 'not_required'),
                Number(p.reprintCount || 0),
                Number(p.revision || 1),
                String(p.createdAtIso || new Date().toISOString()),
                p.paidAtIso ?? null,
                p.paidByStaffId ?? null
              )
              .run();

            if (Number(upsertRes.meta?.changes ?? 0) === 0) {
              continue;
            }

            if (status === 'paid') {
              await env.DB.prepare(
                `INSERT OR IGNORE INTO payment_ledger (
                  id, org_id, branch_id, taxpayer_id, ticket_id, event_type, method, amount_vnd, idempotency_key, actor_staff_id
                ) VALUES (?, ?, ?, ?, ?, 'settlement', ?, ?, ?, ?)`
              )
                .bind(
                  randomId('pay'),
                  claims.org_id,
                  payloadBranchId,
                  String(p.taxpayerId),
                  String(p.id),
                  String(p.paymentMethod || 'cash'),
                  total,
                  `sync_pay_${String(p.idempotencyKey)}`,
                  claims.sub
                )
                .run();
            }
            syncedIds.push(m.id);
          } else if (m.endpoint === '/api/v1/pos/refunds') {
            const p = m.payload;
            if (!HQ_ROLES.has(claims.app_role) && claims.app_role !== 'store_manager') continue;
            const targetTicket = await env.DB.prepare(
              "SELECT id, taxpayer_id, total_vnd, payment_method, idempotency_key FROM pos_tickets WHERE id = ? AND org_id = ? AND branch_id = ? AND status = 'paid'"
            )
              .bind(String(p.ticketId), claims.org_id, envelopeBranchId)
              .first<{ id: string; taxpayer_id: string; total_vnd: number; payment_method: string | null; idempotency_key: string }>();
            if (!targetTicket) continue;

            const refUpd = await env.DB.prepare(
              "UPDATE pos_tickets SET status = 'refunded', revision = revision + 1 WHERE id = ? AND org_id = ? AND branch_id = ? AND status = 'paid'"
            )
              .bind(targetTicket.id, claims.org_id, envelopeBranchId)
              .run();
            if (Number(refUpd.meta?.changes ?? 0) === 1) {
              await env.DB.prepare(
                `INSERT OR IGNORE INTO payment_ledger (
                  id, org_id, branch_id, taxpayer_id, ticket_id, event_type, method, amount_vnd, idempotency_key, actor_staff_id
                ) VALUES (?, ?, ?, ?, ?, 'refund', ?, ?, ?, ?)`
              )
                .bind(
                  randomId('pay_ref'),
                  claims.org_id,
                  envelopeBranchId,
                  targetTicket.taxpayer_id,
                  targetTicket.id,
                  targetTicket.payment_method || 'cash',
                  -Number(targetTicket.total_vnd),
                  `sync_ref_${targetTicket.idempotency_key}`,
                  claims.sub
                )
                .run();
              syncedIds.push(m.id);
            }
          }
          // Unknown/unhandled endpoints are rejected and NOT added to syncedIds
        }
        return jsonResponse({ ok: true, syncedIds, count: syncedIds.length }, 200, allowedOrigin);
      } catch (err) {
        return jsonResponse({ ok: false, error: err instanceof Error ? err.message : 'SYNC_FAILED' }, 400, allowedOrigin);
      }
    }

    // 7. Authenticated & RBAC-Enforced E-Invoice MTT Adapter -> Persists to D1 einvoice_jobs
    if (url.pathname === '/api/v1/einvoice/issue' && request.method === 'POST') {
      const authHeader = request.headers.get('Authorization') || '';
      if (!authHeader.startsWith('Bearer ')) {
        return jsonResponse({ ok: false, error: 'UNAUTHORIZED' }, 401, allowedOrigin);
      }
      const claims = await verifyJwtHs256(authHeader.slice(7).trim(), env.JWT_SIGNING_SECRET);
      if (!claims) {
        return jsonResponse({ ok: false, error: 'INVALID_OR_EXPIRED_JWT' }, 401, allowedOrigin);
      }
      if (!EINVOICE_ALLOWED_ROLES.has(claims.app_role)) {
        return jsonResponse({ ok: false, error: 'FORBIDDEN_ROLE' }, 403, allowedOrigin);
      }
      const idempotencyKey = request.headers.get('Idempotency-Key') || '';
      if (idempotencyKey.length < 8) {
        return jsonResponse({ ok: false, error: 'MISSING_IDEMPOTENCY_KEY' }, 400, allowedOrigin);
      }
      try {
        const body = validateEInvoicePayload(await request.json());
        if (env.DB) {
          const ticket = await env.DB.prepare(
            'SELECT id, branch_id, taxpayer_id, total_vnd, status FROM pos_tickets WHERE id = ? AND org_id = ?'
          )
            .bind(body.ticketId, claims.org_id)
            .first<{ id: string; branch_id: string; taxpayer_id: string; total_vnd: number; status: string }>();
          if (!ticket) {
            return jsonResponse({ ok: false, error: 'TICKET_NOT_FOUND' }, 404, allowedOrigin);
          }
          if (!canAccessBranch(claims, ticket.branch_id)) {
            return jsonResponse({ ok: false, error: 'FORBIDDEN_BRANCH' }, 403, allowedOrigin);
          }
          if (ticket.status !== 'paid') {
            return jsonResponse({ ok: false, error: 'TICKET_NOT_PAID' }, 409, allowedOrigin);
          }
          if (body.totalVnd !== Number(ticket.total_vnd)) {
            return jsonResponse({ ok: false, error: 'AMOUNT_MISMATCH' }, 400, allowedOrigin);
          }
          await env.DB.prepare(
            `INSERT OR IGNORE INTO einvoice_jobs (
              id, org_id, branch_id, taxpayer_id, ticket_id, receipt_code, tax_code,
              einvoice_serial, total_vnd, buyer_name, provider, idempotency_key, actor_staff_id, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued')`
          )
            .bind(
              randomId('einv'),
              claims.org_id,
              ticket.branch_id,
              ticket.taxpayer_id,
              body.ticketId,
              body.receiptCode,
              body.taxCode,
              body.eInvoiceSerial,
              body.totalVnd,
              body.buyerName,
              env.EINVOICE_MODE || 'sandbox',
              idempotencyKey,
              claims.sub
            )
            .run();
        }
        return jsonResponse(
          {
            ok: true,
            mode: env.EINVOICE_MODE || 'sandbox',
            ticketId: body.ticketId,
            idempotencyKey,
            actorStaffId: claims.sub,
            status: 'queued',
          },
          202,
          allowedOrigin
        );
      } catch (err) {
        return jsonResponse(
          { ok: false, error: err instanceof Error ? err.message : 'INVALID_PAYLOAD' },
          400,
          allowedOrigin
        );
      }
    }

    // 8. Wired VNPay IPN Webhook Route (strict % 100 integer guard + D1 settlement or 503 fail-closed)
    if (url.pathname === '/api/v1/webhooks/vnpay-ipn' && request.method === 'GET') {
      const params: Record<string, string> = {};
      url.searchParams.forEach((v, k) => {
        params[k] = v;
      });
      const sigOk = await verifyVnpayIpnSignature(params, env.VNPAY_HASH_SECRET || '');
      if (!sigOk) return jsonResponse({ RspCode: '97', Message: 'Invalid signature' }, 403, allowedOrigin);
      if (params.vnp_ResponseCode !== '00' || params.vnp_TransactionStatus !== '00') {
        return jsonResponse({ RspCode: '99', Message: 'Gateway payment not successful' }, 400, allowedOrigin);
      }
      const orderId = params.vnp_TxnRef || '';
      const rawAmt = Number(params.vnp_Amount || 0);
      if (!orderId || !Number.isInteger(rawAmt) || rawAmt <= 0 || rawAmt % 100 !== 0) {
        return jsonResponse({ RspCode: '04', Message: 'Invalid order or amount' }, 400, allowedOrigin);
      }
      const paidVnd = rawAmt / 100;
      if (!env.DB) {
        return jsonResponse({ RspCode: '99', Message: 'PERSISTENCE_NOT_BOUND_RETRY_LATER', orderId, paidVnd }, 503, allowedOrigin);
      }
      const eventKey = params.vnp_TransactionNo || `${orderId}_${rawAmt}`;
      const settled = await settleIpnInD1(env.DB, 'vnpay', eventKey, orderId, paidVnd, url.search);
      return jsonResponse(
        { RspCode: settled.ok ? '00' : '04', Message: settled.code, orderId, paidVnd },
        settled.ok ? 200 : settled.code === 'ORDER_NOT_FOUND' ? 404 : 409,
        allowedOrigin
      );
    }

    // 9. Wired MoMo IPN Webhook Route
    if (url.pathname === '/api/v1/webhooks/momo-ipn' && request.method === 'POST') {
      try {
        const rawText = await request.text();
        const body = JSON.parse(rawText) as Record<string, string | number>;
        const sigOk = await verifyMomoIpnSignature(body, env.MOMO_SECRET_KEY || '');
        if (!sigOk) return jsonResponse({ resultCode: 97, message: 'Invalid signature' }, 403, allowedOrigin);
        if (Number(body.resultCode) !== 0) {
          return jsonResponse({ resultCode: 99, message: 'Gateway payment not successful' }, 400, allowedOrigin);
        }
        const orderId = String(body.orderId || '');
        const paidVnd = Number(body.amount || 0);
        if (!orderId || !Number.isInteger(paidVnd) || paidVnd <= 0) {
          return jsonResponse({ resultCode: 99, message: 'Invalid order or amount' }, 400, allowedOrigin);
        }
        if (!env.DB) {
          return jsonResponse({ resultCode: 99, message: 'PERSISTENCE_NOT_BOUND_RETRY_LATER', orderId, paidVnd }, 503, allowedOrigin);
        }
        const eventKey = String(body.transId || body.requestId || `${orderId}_${paidVnd}`);
        const settled = await settleIpnInD1(env.DB, 'momo', eventKey, orderId, paidVnd, rawText);
        return jsonResponse(
          { resultCode: settled.ok ? 0 : 99, message: settled.code, orderId, paidVnd },
          settled.ok ? 200 : settled.code === 'ORDER_NOT_FOUND' ? 404 : 409,
          allowedOrigin
        );
      } catch {
        return jsonResponse({ resultCode: 99, message: 'Invalid JSON' }, 400, allowedOrigin);
      }
    }

    // 10. Wired SePay VietQR Webhook Route
    if (url.pathname === '/api/v1/webhooks/sepay-ipn' && request.method === 'POST') {
      const authOk = verifySepayWebhookAuth(request.headers.get('Authorization'), env.SEPAY_WEBHOOK_TOKEN);
      if (!authOk) return jsonResponse({ ok: false, error: 'INVALID_WEBHOOK_TOKEN' }, 403, allowedOrigin);
      try {
        const rawText = await request.text();
        const body = JSON.parse(rawText) as {
          id?: number | string;
          referenceCode?: string;
          transferType?: string;
          transferAmount?: number;
          content?: string;
        };
        if (body.transferType !== 'in' || !Number.isInteger(body.transferAmount) || (body.transferAmount ?? 0) <= 0 || !body.content) {
          return jsonResponse({ ok: false, error: 'INVALID_TRANSFER_PAYLOAD' }, 400, allowedOrigin);
        }
        const txUniqueId =
          body.id !== undefined && body.id !== null && String(body.id).trim().length > 0
            ? String(body.id).trim()
            : body.referenceCode && body.referenceCode.trim().length > 0
              ? body.referenceCode.trim()
              : null;
        if (!env.DB) {
          return jsonResponse({ ok: false, error: 'PERSISTENCE_NOT_BOUND_RETRY_LATER' }, 503, allowedOrigin);
        }
        if (!txUniqueId) {
          return jsonResponse({ ok: false, error: 'MISSING_TRANSACTION_ID' }, 400, allowedOrigin);
        }
        const codeMatch = body.content.match(/HD-[A-Z0-9]+-\d{8}-\d{4}/i);
        const orderId = codeMatch ? codeMatch[0].toUpperCase() : body.content.trim();
        const settled = await settleIpnInD1(env.DB, 'sepay', txUniqueId, orderId, body.transferAmount!, rawText);
        return jsonResponse(
          { ok: settled.ok, code: settled.code, orderId },
          settled.ok ? 200 : settled.code === 'ORDER_NOT_FOUND' ? 404 : 409,
          allowedOrigin
        );
      } catch {
        return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400, allowedOrigin);
      }
    }

    return jsonResponse({ ok: false, error: 'NOT_FOUND' }, 404, allowedOrigin);
  },
};
