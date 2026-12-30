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
});
