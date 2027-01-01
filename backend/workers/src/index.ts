/**
 * LIEM BARBER SHOP MULTI-CHAIN OS V7.0 ENTERPRISE — Modular Cloudflare Workers Edge API
 * Decomposed by domain: public, staff/sync/shifts, hq/governance, payments/einvoice/IPN
 */

import { WorkerEnv } from './types';
import { buildHeaders, jsonResponse, resolveAllowedOrigin } from './http';
import { handlePublicRoutes } from './routes/public';
import { handleStaffRoutes } from './routes/staff';
import { handleHqRoutes } from './routes/hq';
import { handlePaymentRoutes } from './routes/payments';

export type { D1DatabaseLike, D1PreparedStatement, IpnOrderRecord, IpnVerificationResult, JwtClaims, WorkerEnv } from './types';
export {
  hmacHex,
  signJwtHs256,
  timingSafeEqualStr,
  verifyJwtHs256,
  verifyMomoIpnSignature,
  verifySepayWebhookAuth,
  verifyVnpayIpnSignature,
} from './crypto';
export { processPaymentIpn } from './routes/payments';

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const allowedOrigin = resolveAllowedOrigin(
      request.headers.get('Origin'),
      env.ALLOWED_ORIGIN || 'https://liembarbershop-os.pages.dev'
    );

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: buildHeaders(allowedOrigin) });
    }

    const url = new URL(request.url);

    const publicRes = await handlePublicRoutes(request, url, env, allowedOrigin);
    if (publicRes) return publicRes;

    const staffRes = await handleStaffRoutes(request, url, env, allowedOrigin);
    if (staffRes) return staffRes;

    const hqRes = await handleHqRoutes(request, url, env, allowedOrigin);
    if (hqRes) return hqRes;

    const payRes = await handlePaymentRoutes(request, url, env, allowedOrigin);
    if (payRes) return payRes;

    return jsonResponse({ ok: false, error: 'NOT_FOUND' }, 404, allowedOrigin);
  },
};
