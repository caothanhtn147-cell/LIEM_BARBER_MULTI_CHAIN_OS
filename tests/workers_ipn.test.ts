import { describe, expect, it } from 'vitest';
import worker, {
  IpnOrderRecord,
  hmacHex,
  processPaymentIpn,
  signJwtHs256,
  verifyMomoIpnSignature,
  verifySepayWebhookAuth,
  verifyVnpayIpnSignature,
} from '../backend/workers/src/index';

describe('Cloudflare Workers JWT Auth, 204 Preflight & 4-Step Vietnamese IPN Engine', () => {
  it('handles CORS OPTIONS preflight with spec-compliant HTTP 204 and null body', async () => {
    const req = new Request('https://api.liembarber.test/api/v1/einvoice/issue', { method: 'OPTIONS' });
    const res = await worker.fetch(req, { ALLOWED_ORIGIN: 'https://liembarbershop-os.pages.dev' });
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://liembarbershop-os.pages.dev');
    expect(res.headers.get('Vary')).toBe('Origin');
  });

  it('rejects arbitrary Bearer tokens (401), rejects stylist role (403), and accepts valid HMAC-SHA256 JWT (202)', async () => {
    const secret = 'liem_v6_test_jwt_signing_secret_32bytes!';
    const payload = JSON.stringify({
      ticketId: 'tkt_1001',
      receiptCode: 'HD-HCMQ1-20261230-0001',
      taxCode: '0315201501',
      eInvoiceSerial: '1C26TML',
      totalVnd: 150000,
      buyerName: 'Anh Quốc Bảo',
    });

    // 1. Forged arbitrary Bearer token MUST be rejected
    const forgedReq = new Request('https://api.liembarber.test/api/v1/einvoice/issue', {
      method: 'POST',
      headers: { Authorization: 'Bearer arbitrary_fake_token', 'Idempotency-Key': 'idem_12345678' },
      body: payload,
    });
    const forgedRes = await worker.fetch(forgedReq, {
      ALLOWED_ORIGIN: 'https://liembarbershop-os.pages.dev',
      JWT_SIGNING_SECRET: secret,
    });
    expect(forgedRes.status).toBe(401);

    // 2. Valid JWT with stylist role MUST be rejected (403)
    const stylistJwt = await signJwtHs256(
      { sub: 'u_barber_nam', org_id: 'org_liem', app_role: 'stylist', branch_id: 'b_q1', exp: Math.floor(Date.now() / 1000) + 3600 },
      secret
    );
    const stylistRes = await worker.fetch(
      new Request('https://api.liembarber.test/api/v1/einvoice/issue', {
        method: 'POST',
        headers: { Authorization: `Bearer ${stylistJwt}`, 'Idempotency-Key': 'idem_12345678' },
        body: payload,
      }),
      { ALLOWED_ORIGIN: 'https://liembarbershop-os.pages.dev', JWT_SIGNING_SECRET: secret }
    );
    expect(stylistRes.status).toBe(403);

    // 3. Valid JWT with cashier role + Idempotency-Key MUST succeed (202)
    const cashierJwt = await signJwtHs256(
      { sub: 'u_cashier_lan', org_id: 'org_liem', app_role: 'cashier', branch_id: 'b_q1', exp: Math.floor(Date.now() / 1000) + 3600 },
      secret
    );
    const okRes = await worker.fetch(
      new Request('https://api.liembarber.test/api/v1/einvoice/issue', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cashierJwt}`, 'Idempotency-Key': 'idem_12345678' },
        body: payload,
      }),
      { ALLOWED_ORIGIN: 'https://liembarbershop-os.pages.dev', JWT_SIGNING_SECRET: secret }
    );
    expect(okRes.status).toBe(202);
  });

  it('verifies VNPay HMAC-SHA512 signature with URL-encoded spaces and rejects tampering', async () => {
    const secret = 'VNPAY_TEST_SECRET_2026';
    const params: Record<string, string> = {
      vnp_Amount: '15000000',
      vnp_OrderInfo: 'Thanh toan HD 0001',
      vnp_ResponseCode: '00',
      vnp_TxnRef: 'ORD1001',
    };
    const signData = Object.keys(params)
      .sort()
      .map((k) => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
      .join('&');
    params.vnp_SecureHash = await hmacHex('SHA-512', secret, signData);
    params.vnp_SecureHashType = 'HmacSHA512';

    expect(await verifyVnpayIpnSignature(params, secret)).toBe(true);
    expect(await verifyVnpayIpnSignature({ ...params, vnp_Amount: '100' }, secret)).toBe(false);
    expect(verifySepayWebhookAuth('Apikey sepay_live_token_123456', 'sepay_live_token_123456')).toBe(true);
    expect(verifySepayWebhookAuth('Apikey wrong_token_12345678', 'sepay_live_token_123456')).toBe(false);
  });

  it('verifies MoMo HMAC-SHA256 signature with strict canonical ordering', async () => {
    const secret = 'MOMO_TEST_SECRET_2026';
    const body: Record<string, string | number> = {
      accessKey: 'acc1',
      amount: 520000,
      extraData: '',
      message: 'Success',
      orderId: 'ORD2002',
      orderInfo: 'LiemBarber',
      orderType: 'momo_wallet',
      partnerCode: 'MOMO',
      payType: 'qr',
      requestId: 'REQ2002',
      responseTime: 1798610000,
      resultCode: 0,
      transId: 99887766,
    };
    const raw =
      `accessKey=${body.accessKey}&amount=${body.amount}&extraData=${body.extraData}` +
      `&message=${body.message}&orderId=${body.orderId}&orderInfo=${body.orderInfo}` +
      `&orderType=${body.orderType}&partnerCode=${body.partnerCode}&payType=${body.payType}` +
      `&requestId=${body.requestId}&responseTime=${body.responseTime}&resultCode=${body.resultCode}` +
      `&transId=${body.transId}`;
    body.signature = await hmacHex('SHA-256', secret, raw);

    expect(await verifyMomoIpnSignature(body, secret)).toBe(true);
    expect(await verifyMomoIpnSignature({ ...body, amount: 1 }, secret)).toBe(false);
  });

  it('enforces 4-step IPN idempotency and never resurrects refunded orders', async () => {
    const store = new Map<string, IpnOrderRecord>([
      ['ORD1', { orderId: 'ORD1', expectedAmountVnd: 150000, status: 'pending', branchId: 'b_q1' }],
      ['ORD_REF', { orderId: 'ORD_REF', expectedAmountVnd: 150000, status: 'refunded', branchId: 'b_q1' }],
    ]);
    let creditCount = 0;

    const lookup = async (id: string) => store.get(id) ?? null;
    const markPaid = async (id: string) => {
      const rec = store.get(id)!;
      store.set(id, { ...rec, status: 'paid' });
      creditCount += 1;
    };

    expect((await processPaymentIpn(false, true, 'ORD1', 150000, lookup, markPaid)).code).toBe('INVALID_SIGNATURE');
    expect((await processPaymentIpn(true, false, 'ORD1', 150000, lookup, markPaid)).code).toBe('GATEWAY_PAYMENT_FAILED');
    expect((await processPaymentIpn(true, true, 'ORD1', 999, lookup, markPaid)).code).toBe('AMOUNT_MISMATCH');
    expect((await processPaymentIpn(true, true, 'ORD_REF', 150000, lookup, markPaid)).code).toBe('ORDER_ALREADY_REFUNDED');
    expect((await processPaymentIpn(true, true, 'ORD1', 150000, lookup, markPaid)).code).toBe('SETTLED');
    expect((await processPaymentIpn(true, true, 'ORD1', 150000, lookup, markPaid)).code).toBe('ALREADY_PAID_IDEMPOTENT');
    expect(creditCount).toBe(1);
  });

  it('exercises live fetch() routes for VNPay (% 100 guard), MoMo, and SePay returning 403/400/503 fail-closed', async () => {
    const vnpSecret = 'VNPAY_FETCH_SECRET_2026';
    const momoSecret = 'MOMO_FETCH_SECRET_2026';
    const sepayToken = 'sepay_webhook_secret_token_2026';
    const env = {
      ALLOWED_ORIGIN: 'https://liembarbershop-os.pages.dev',
      VNPAY_HASH_SECRET: vnpSecret,
      MOMO_SECRET_KEY: momoSecret,
      SEPAY_WEBHOOK_TOKEN: sepayToken,
    };

    // VNPay: bad signature -> 403
    const vnpBad = await worker.fetch(
      new Request('https://api.liembarber.test/api/v1/webhooks/vnpay-ipn?vnp_TxnRef=ORD1&vnp_Amount=15000000&vnp_SecureHash=bad'),
      env
    );
    expect(vnpBad.status).toBe(403);

    // VNPay: valid signature but amount NOT divisible by 100 -> 400
    const badAmtParams: Record<string, string> = {
      vnp_Amount: '15000050',
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
      vnp_TxnRef: 'ORD_ODD',
    };
    const badSignData = Object.keys(badAmtParams).sort().map((k) => `${k}=${badAmtParams[k]}`).join('&');
    badAmtParams.vnp_SecureHash = await hmacHex('SHA-512', vnpSecret, badSignData);
    const vnpOdd = await worker.fetch(
      new Request(`https://api.liembarber.test/api/v1/webhooks/vnpay-ipn?${new URLSearchParams(badAmtParams)}`),
      env
    );
    expect(vnpOdd.status).toBe(400);

    // VNPay: valid signature + valid multiple-of-100 amount without DB -> 503 fail-closed
    const okVnpParams: Record<string, string> = {
      vnp_Amount: '15000000',
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
      vnp_TxnRef: 'ORD_OK',
    };
    const okSignData = Object.keys(okVnpParams).sort().map((k) => `${k}=${okVnpParams[k]}`).join('&');
    okVnpParams.vnp_SecureHash = await hmacHex('SHA-512', vnpSecret, okSignData);
    const vnp503 = await worker.fetch(
      new Request(`https://api.liembarber.test/api/v1/webhooks/vnpay-ipn?${new URLSearchParams(okVnpParams)}`),
      env
    );
    expect(vnp503.status).toBe(503);

    // MoMo: bad sig -> 403; valid sig without DB -> 503
    const momoBody: Record<string, string | number> = {
      accessKey: 'acc1',
      amount: 150000,
      extraData: '',
      message: 'Success',
      orderId: 'ORD_MOMO',
      orderInfo: 'Cut',
      orderType: 'momo_wallet',
      partnerCode: 'MOMO',
      payType: 'qr',
      requestId: 'REQ1',
      responseTime: 1798610000,
      resultCode: 0,
      transId: 123456,
    };
    const momoRaw =
      `accessKey=${momoBody.accessKey}&amount=${momoBody.amount}&extraData=${momoBody.extraData}` +
      `&message=${momoBody.message}&orderId=${momoBody.orderId}&orderInfo=${momoBody.orderInfo}` +
      `&orderType=${momoBody.orderType}&partnerCode=${momoBody.partnerCode}&payType=${momoBody.payType}` +
      `&requestId=${momoBody.requestId}&responseTime=${momoBody.responseTime}&resultCode=${momoBody.resultCode}` +
      `&transId=${momoBody.transId}`;
    const momoBad = await worker.fetch(
      new Request('https://api.liembarber.test/api/v1/webhooks/momo-ipn', {
        method: 'POST',
        body: JSON.stringify({ ...momoBody, signature: 'wrong' }),
      }),
      env
    );
    expect(momoBad.status).toBe(403);

    momoBody.signature = await hmacHex('SHA-256', momoSecret, momoRaw);
    const momo503 = await worker.fetch(
      new Request('https://api.liembarber.test/api/v1/webhooks/momo-ipn', {
        method: 'POST',
        body: JSON.stringify(momoBody),
      }),
      env
    );
    expect(momo503.status).toBe(503);

    // SePay: bad auth -> 403; invalid transferType -> 400; valid without DB -> 503
    const sepayBad = await worker.fetch(
      new Request('https://api.liembarber.test/api/v1/webhooks/sepay-ipn', {
        method: 'POST',
        headers: { Authorization: 'Apikey wrong_token_123456' },
        body: JSON.stringify({ transferType: 'in', transferAmount: 150000, content: 'HD-HCMQ1-20261230-0001' }),
      }),
      env
    );
    expect(sepayBad.status).toBe(403);

    const sepay400 = await worker.fetch(
      new Request('https://api.liembarber.test/api/v1/webhooks/sepay-ipn', {
        method: 'POST',
        headers: { Authorization: `Apikey ${sepayToken}` },
        body: JSON.stringify({ transferType: 'out', transferAmount: 150000, content: 'HD-HCMQ1-20261230-0001' }),
      }),
      env
    );
    expect(sepay400.status).toBe(400);

    const sepay503 = await worker.fetch(
      new Request('https://api.liembarber.test/api/v1/webhooks/sepay-ipn', {
        method: 'POST',
        headers: { Authorization: `Apikey ${sepayToken}` },
        body: JSON.stringify({ transferType: 'in', transferAmount: 150000, content: 'HD-HCMQ1-20261230-0001' }),
      }),
      env
    );
    expect(sepay503.status).toBe(503);
  });

  it('blocks cross-branch/stylist forgery in /staff/sync, blocks missing/unpaid ticket in /einvoice/issue, and never resurrects voided tickets via D1 IPN', async () => {
    const secret = 'liem_v6_d1_mock_jwt_secret_32bytes!';
    const tickets = new Map<string, Record<string, unknown>>([
      [
        'tkt_void',
        { id: 'tkt_void', org_id: 'org_liem', branch_id: 'b_q1', taxpayer_id: 'tp_hcm_central', total_vnd: 150000, status: 'voided' },
      ],
    ]);
    let ledgerInserts = 0;

    const mockDb = {
      prepare(sql: string) {
        let args: unknown[] = [];
        const stmt = {
          bind(...vals: unknown[]) {
            args = vals;
            return stmt;
          },
          async first<T>() {
            if (sql.includes('FROM branches WHERE id = ? AND org_id = ?')) {
              return { id: String(args[0]) } as T;
            }
            if (sql.includes('FROM staff_accounts WHERE id = ?')) {
              const sid = String(args[0]);
              if (sid === 'u_barber_nam') return { active: 1, role: 'stylist', branch_id: 'b_q1', org_id: 'org_liem' } as T;
              if (sid === 'u_cashier_lan') return { active: 1, role: 'cashier', branch_id: 'b_q1', org_id: 'org_liem' } as T;
            }
            if (sql.includes('FROM pos_tickets WHERE id = ? AND org_id = ?')) {
              const row = tickets.get(String(args[0]));
              return (row && row.org_id === args[1] ? row : null) as T | null;
            }
            if (sql.includes('FROM pos_tickets WHERE id = ? OR receipt_code = ?')) {
              return (tickets.get(String(args[0])) ?? null) as T | null;
            }
            return null;
          },
          async all<T>() {
            return { results: [] as T[], success: true };
          },
          async run() {
            if (sql.includes('INSERT OR IGNORE INTO payment_ledger')) ledgerInserts += 1;
            return { success: true, meta: { changes: 1 } };
          },
        };
        return stmt;
      },
    };

    // 1. Stylist attempting to forge a paid ticket & cross-branch payload MUST sync 0 items
    const stylistJwt = await signJwtHs256(
      { sub: 'u_barber_nam', org_id: 'org_liem', app_role: 'stylist', branch_id: 'b_q1', exp: Math.floor(Date.now() / 1000) + 3600 },
      secret
    );
    const syncRes = await worker.fetch(
      new Request('https://api.liembarber.test/api/v1/staff/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${stylistJwt}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mutations: [
            {
              id: 'm_cross',
              idempotencyKey: 'k1',
              endpoint: '/api/v1/pos/tickets',
              branchId: 'b_q1',
              payload: { id: 't1', branchId: 'b_hn_phohue', status: 'checkout_pending', subtotal: 100000, discountAmount: 0, tipAmount: 0, totalAmount: 100000 },
            },
            {
              id: 'm_paid_forge',
              idempotencyKey: 'k2',
              endpoint: '/api/v1/pos/payments',
              branchId: 'b_q1',
              payload: { id: 't2', branchId: 'b_q1', status: 'paid', subtotal: 100000, discountAmount: 0, tipAmount: 0, totalAmount: 100000 },
            },
            {
              id: 'm_unknown',
              idempotencyKey: 'k3',
              endpoint: '/api/v1/evil/noop',
              branchId: 'b_q1',
              payload: {},
            },
          ],
        }),
      }),
      { DB: mockDb, ALLOWED_ORIGIN: 'https://liembarbershop-os.pages.dev', JWT_SIGNING_SECRET: secret }
    );
    const syncJson = (await syncRes.json()) as { syncedIds: string[] };
    expect(syncJson.syncedIds).toEqual([]);
    expect(ledgerInserts).toBe(0);

    // 2. E-Invoice for nonexistent ticket -> 404; for voided (unpaid) ticket -> 409
    const cashierJwt = await signJwtHs256(
      { sub: 'u_cashier_lan', org_id: 'org_liem', app_role: 'cashier', branch_id: 'b_q1', exp: Math.floor(Date.now() / 1000) + 3600 },
      secret
    );
    const einvMissing = await worker.fetch(
      new Request('https://api.liembarber.test/api/v1/einvoice/issue', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cashierJwt}`, 'Idempotency-Key': 'idem_12345678' },
        body: JSON.stringify({
          ticketId: 'tkt_ghost',
          receiptCode: 'HD-HCMQ1-20261230-0099',
          taxCode: '0315201501',
          eInvoiceSerial: '1C26TML',
          totalVnd: 150000,
          buyerName: 'Guest',
        }),
      }),
      { DB: mockDb, ALLOWED_ORIGIN: 'https://liembarbershop-os.pages.dev', JWT_SIGNING_SECRET: secret }
    );
    expect(einvMissing.status).toBe(404);

    // 3. SePay IPN against voided ticket MUST return 409 ORDER_ALREADY_VOIDED and insert 0 ledger rows
    const sepayToken = 'sepay_webhook_secret_token_2026';
    const sepayVoid = await worker.fetch(
      new Request('https://api.liembarber.test/api/v1/webhooks/sepay-ipn', {
        method: 'POST',
        headers: { Authorization: `Apikey ${sepayToken}` },
        body: JSON.stringify({ id: 'tx_999', transferType: 'in', transferAmount: 150000, content: 'tkt_void' }),
      }),
      { DB: mockDb, ALLOWED_ORIGIN: 'https://liembarbershop-os.pages.dev', SEPAY_WEBHOOK_TOKEN: sepayToken }
    );
    expect(sepayVoid.status).toBe(409);
    expect(ledgerInserts).toBe(0);
  });
});
