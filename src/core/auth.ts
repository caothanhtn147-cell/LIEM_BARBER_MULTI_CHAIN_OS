import { AuthSession, AuthSessionSchema, StaffAccount, StaffRole, SurfaceRoute } from './types';

const PBKDF2_ITERATIONS = 100_000;
const SESSION_STORAGE_KEY = 'LIEM_V6_AUTH_SESSION';
const EPHEMERAL_SECRET_KEY = 'LIEM_V6_SESSION_SECRET';
const LOCKOUT_STORAGE_KEY = 'LIEM_V6_PIN_LOCKOUTS';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8-hour shift session
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

const pinAttempts = new Map<string, { count: number; lockedUntil: number }>();
let memoryFallbackSecret: string | null = null;

function readAttemptState(staffId: string): { count: number; lockedUntil: number } | undefined {
  const mem = pinAttempts.get(staffId);
  if (typeof localStorage === 'undefined') return mem;
  try {
    const raw = localStorage.getItem(LOCKOUT_STORAGE_KEY);
    if (!raw) return mem;
    const all = JSON.parse(raw) as Record<string, { count: number; lockedUntil: number }>;
    const stored = all[staffId];
    if (!stored) return mem;
    if (!mem || stored.lockedUntil >= mem.lockedUntil || stored.count >= mem.count) {
      pinAttempts.set(staffId, stored);
      return stored;
    }
  } catch {
    // ignore malformed localStorage state
  }
  return mem;
}

function persistAttemptState(staffId: string, state: { count: number; lockedUntil: number } | null): void {
  if (state) pinAttempts.set(staffId, state);
  else pinAttempts.delete(staffId);
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(LOCKOUT_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, { count: number; lockedUntil: number }>) : {};
    if (state) all[staffId] = state;
    else delete all[staffId];
    localStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore quota errors
  }
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function derivePinHash(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  return toHex(bits);
}

export async function verifyStaffPin(pin: string, account: StaffAccount): Promise<boolean> {
  if (!account.active) return false;
  const now = Date.now();
  const state = readAttemptState(account.id);
  if (state && state.lockedUntil > now) {
    return false;
  }
  const baseCount = state && state.lockedUntil > 0 && state.lockedUntil <= now ? 0 : (state?.count ?? 0);
  if (!/^\d{4,8}$/.test(pin.trim())) {
    const nextCount = baseCount + 1;
    persistAttemptState(account.id, {
      count: nextCount,
      lockedUntil: nextCount >= MAX_PIN_ATTEMPTS ? now + LOCKOUT_MS : 0,
    });
    return false;
  }
  const candidate = await derivePinHash(pin.trim(), account.pinSalt);
  const ok = timingSafeEqualHex(candidate, account.pinHash);
  if (ok) {
    persistAttemptState(account.id, null);
  } else {
    const nextCount = baseCount + 1;
    persistAttemptState(account.id, {
      count: nextCount,
      lockedUntil: nextCount >= MAX_PIN_ATTEMPTS ? now + LOCKOUT_MS : 0,
    });
  }
  return ok;
}

export function resetPinRateLimitForTests(): void {
  pinAttempts.clear();
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(LOCKOUT_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

export async function computeHmacSha256(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return toHex(sig);
}

function getOrCreateTabSecret(): string {
  if (typeof sessionStorage === 'undefined') {
    if (!memoryFallbackSecret) {
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      memoryFallbackSecret = toHex(bytes);
    }
    return memoryFallbackSecret;
  }
  let secret = sessionStorage.getItem(EPHEMERAL_SECRET_KEY);
  if (!secret) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    secret = toHex(bytes);
    sessionStorage.setItem(EPHEMERAL_SECRET_KEY, secret);
  }
  return secret;
}

function canonicalSessionBody(s: Omit<AuthSession, 'signature'>): string {
  return `${s.staffId}|${s.name}|${s.role}|${s.branchId}|${s.issuedAt}|${s.expiresAt}`;
}

export async function createSignedSession(account: StaffAccount): Promise<AuthSession> {
  const now = Date.now();
  const unsigned: Omit<AuthSession, 'signature'> = {
    staffId: account.id,
    name: account.name,
    role: account.role,
    branchId: account.branchId,
    issuedAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  const signature = await computeHmacSha256(canonicalSessionBody(unsigned), getOrCreateTabSecret());
  const session: AuthSession = { ...unsigned, signature };
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }
  return session;
}

export async function loadVerifiedSession(): Promise<AuthSession | null> {
  if (typeof sessionStorage === 'undefined') return null;
  const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = AuthSessionSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    const session = parsed.data;
    if (Date.now() > session.expiresAt) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    const { signature, ...unsigned } = session;
    const expected = await computeHmacSha256(canonicalSessionBody(unsigned), getOrCreateTabSecret());
    if (!timingSafeEqualHex(signature, expected)) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return session;
  } catch {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

export function clearSession(): void {
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

const HQ_ROLES = new Set<StaffRole>(['super_admin', 'boss']);
const POS_ROLES = new Set<StaffRole>([
  'super_admin',
  'boss',
  'store_manager',
  'stylist',
  'color_perm_master',
  'cashier',
  'security',
]);

export function canAccessSurface(session: AuthSession | null, surface: SurfaceRoute): boolean {
  if (surface === 'book' || surface === 'queue' || surface === 'academy') return true;
  if (!session) return false;
  if (surface === 'hq') return HQ_ROLES.has(session.role);
  if (surface === 'pos' || surface === 'studio') return POS_ROLES.has(session.role);
  return false;
}

export function canAccessBranch(session: AuthSession | null, branchId: string): boolean {
  if (!session) return false;
  if (session.branchId === 'all' || HQ_ROLES.has(session.role)) return true;
  return session.branchId === branchId;
}

export function canSettleCashier(session: AuthSession | null): boolean {
  if (!session) return false;
  return (
    session.role === 'super_admin' ||
    session.role === 'boss' ||
    session.role === 'store_manager' ||
    session.role === 'cashier'
  );
}
