import {
  CASHIER_ROLES,
  D1DatabaseLike,
  IpnOrderRecord,
  IpnVerificationResult,
  WorkerEnv,
  canAccessBranch,
  runAtomicBatch,
} from '../types';
import {
  sha256Hex,
  verifyJwtHs256,
  verifyMomoIpnSignature,
  verifySepayWebhookAuth,
  verifyVnpayIpnSignature,
} from '../crypto';
import { jsonResponse, randomId } from '../http';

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

function validateEInvoicePayload(b: unknown) {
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
      // Atomic single-transaction batch: settle ticket + insert payment ledger only when UPDATE matched 1 row
      const [upd] = await runAtomicBatch(db, [
        db
          .prepare(
            "UPDATE pos_tickets SET status = 'paid', payment_method = 'vietqr', transfer_part_vnd = total_vnd, einvoice_status = CASE WHEN total_vnd > 0 THEN 'queued' ELSE 'not_required' END, paid_at_iso = ?, revision = revision + 1 WHERE id = ? AND status IN ('checkout_pending', 'payment_pending')"
          )
          .bind(nowIso, row.id),
        db
          .prepare(
            `INSERT OR IGNORE INTO payment_ledger (id, org_id, branch_id, taxpayer_id, ticket_id, event_type, method, amount_vnd, gateway_ref, idempotency_key)
             SELECT ?, ?, ?, ?, ?, 'settlement', 'vietqr', ?, ?, ? WHERE changes() = 1`
          )
          .bind(randomId('pay'), row.org_id, row.branch_id, row.taxpayer_id, row.id, row.total_vnd, eventKey, `ipn_${gateway}_${eventKey}`),
      ]);
      if (Number(upd?.meta?.changes ?? 0) !== 1) {
        concurrentConflict = true;
        return;
      }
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

export async function handlePaymentRoutes(
  request: Request,
  url: URL,
  env: WorkerEnv,
  allowedOrigin: string
): Promise<Response | null> {
  if (url.pathname === '/api/v1/einvoice/issue' && request.method === 'POST') {
    const authHeader = request.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) return jsonResponse({ ok: false, error: 'UNAUTHORIZED' }, 401, allowedOrigin);
    const claims = await verifyJwtHs256(authHeader.slice(7).trim(), env.JWT_SIGNING_SECRET);
    if (!claims) return jsonResponse({ ok: false, error: 'INVALID_OR_EXPIRED_JWT' }, 401, allowedOrigin);
    let effectiveClaims = claims;
    if (env.DB) {
      const liveStaff = await env.DB.prepare(
        'SELECT active, role, branch_id, org_id FROM staff_accounts WHERE id = ?'
      )
        .bind(claims.sub)
        .first<{ active: number; role: string; branch_id: string; org_id: string }>();
      if (!liveStaff || Number(liveStaff.active) !== 1 || liveStaff.org_id !== claims.org_id) {
        return jsonResponse({ ok: false, error: 'UNAUTHORIZED_REVOKED' }, 401, allowedOrigin);
      }
      effectiveClaims = { ...claims, app_role: liveStaff.role, branch_id: liveStaff.branch_id };
    }
    if (!CASHIER_ROLES.has(effectiveClaims.app_role)) return jsonResponse({ ok: false, error: 'FORBIDDEN_ROLE' }, 403, allowedOrigin);
    const idempotencyKey = request.headers.get('Idempotency-Key') || '';
    if (idempotencyKey.length < 8) return jsonResponse({ ok: false, error: 'MISSING_IDEMPOTENCY_KEY' }, 400, allowedOrigin);
    try {
      const body = validateEInvoicePayload(await request.json());
      if (env.DB) {
        const ticket = await env.DB.prepare(
          'SELECT id, branch_id, taxpayer_id, total_vnd, status FROM pos_tickets WHERE id = ? AND org_id = ?'
        )
          .bind(body.ticketId, effectiveClaims.org_id)
          .first<{ id: string; branch_id: string; taxpayer_id: string; total_vnd: number; status: string }>();
        if (!ticket) return jsonResponse({ ok: false, error: 'TICKET_NOT_FOUND' }, 404, allowedOrigin);
        if (!canAccessBranch(effectiveClaims, ticket.branch_id)) return jsonResponse({ ok: false, error: 'FORBIDDEN_BRANCH' }, 403, allowedOrigin);
        if (ticket.status !== 'paid') return jsonResponse({ ok: false, error: 'TICKET_NOT_PAID' }, 409, allowedOrigin);
        if (body.totalVnd !== Number(ticket.total_vnd)) return jsonResponse({ ok: false, error: 'AMOUNT_MISMATCH' }, 400, allowedOrigin);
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
        { ok: true, mode: env.EINVOICE_MODE || 'sandbox', ticketId: body.ticketId, idempotencyKey, actorStaffId: claims.sub, status: 'queued' },
        202,
        allowedOrigin
      );
    } catch (err) {
      return jsonResponse({ ok: false, error: err instanceof Error ? err.message : 'INVALID_PAYLOAD' }, 400, allowedOrigin);
    }
  }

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
    if (!env.DB) return jsonResponse({ RspCode: '99', Message: 'PERSISTENCE_NOT_BOUND_RETRY_LATER', orderId, paidVnd }, 503, allowedOrigin);
    const eventKey = params.vnp_TransactionNo || `${orderId}_${rawAmt}`;
    const settled = await settleIpnInD1(env.DB, 'vnpay', eventKey, orderId, paidVnd, url.search);
    return jsonResponse(
      { RspCode: settled.ok ? '00' : '04', Message: settled.code, orderId, paidVnd },
      settled.ok ? 200 : settled.code === 'ORDER_NOT_FOUND' ? 404 : 409,
      allowedOrigin
    );
  }

  if (url.pathname === '/api/v1/webhooks/momo-ipn' && request.method === 'POST') {
    try {
      const rawText = await request.text();
      const body = JSON.parse(rawText) as Record<string, string | number>;
      const sigOk = await verifyMomoIpnSignature(body, env.MOMO_SECRET_KEY || '');
      if (!sigOk) return jsonResponse({ resultCode: 97, message: 'Invalid signature' }, 403, allowedOrigin);
      if (Number(body.resultCode) !== 0) return jsonResponse({ resultCode: 99, message: 'Gateway payment not successful' }, 400, allowedOrigin);
      const orderId = String(body.orderId || '');
      const paidVnd = Number(body.amount || 0);
      if (!orderId || !Number.isInteger(paidVnd) || paidVnd <= 0) {
        return jsonResponse({ resultCode: 99, message: 'Invalid order or amount' }, 400, allowedOrigin);
      }
      if (!env.DB) return jsonResponse({ resultCode: 99, message: 'PERSISTENCE_NOT_BOUND_RETRY_LATER', orderId, paidVnd }, 503, allowedOrigin);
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

  if (url.pathname === '/api/v1/webhooks/sepay-ipn' && request.method === 'POST') {
    if (!verifySepayWebhookAuth(request.headers.get('Authorization'), env.SEPAY_WEBHOOK_TOKEN)) {
      return jsonResponse({ ok: false, error: 'INVALID_WEBHOOK_TOKEN' }, 403, allowedOrigin);
    }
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
      if (!env.DB) return jsonResponse({ ok: false, error: 'PERSISTENCE_NOT_BOUND_RETRY_LATER' }, 503, allowedOrigin);
      if (!txUniqueId) return jsonResponse({ ok: false, error: 'MISSING_TRANSACTION_ID' }, 400, allowedOrigin);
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

  return null;
}
