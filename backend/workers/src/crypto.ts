import { JwtClaims } from './types';

export const PBKDF2_ITERATIONS = 100_000;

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

export async function sha256Hex(data: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return toHex(buf);
}

export async function derivePinHash(pin: string, salt: string): Promise<string> {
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
