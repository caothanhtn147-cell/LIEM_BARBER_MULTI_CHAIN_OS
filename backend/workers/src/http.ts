export function getVnNowParts(): { date: string; hm: string } {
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

export function randomId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

export function maskPhone(phone: string): string {
  const clean = phone.replace(/\D/g, '');
  if (clean.length < 7) return '***';
  return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
}

export function resolveAllowedOrigin(reqOrigin: string | null, configured: string): string {
  const list = configured
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!reqOrigin) return list[0] || 'https://liembarbershop-os.pages.dev';
  if (list.includes(reqOrigin)) return reqOrigin;
  // Do not echo arbitrary disallowed origins; return primary canonical origin only
  return list[0] || 'https://liembarbershop-os.pages.dev';
}

export function buildHeaders(origin: string, contentType?: string): Record<string, string> {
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

export function jsonResponse(data: unknown, status: number, origin: string): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: buildHeaders(origin, 'application/json; charset=UTF-8'),
  });
}
