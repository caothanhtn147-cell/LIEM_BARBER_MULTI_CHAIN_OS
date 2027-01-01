export interface D1RunResult {
  success: boolean;
  meta?: Record<string, unknown>;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
  run(): Promise<D1RunResult>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatement;
  batch?<T = D1RunResult>(statements: D1PreparedStatement[]): Promise<T[]>;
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

export const HQ_ROLES = new Set(['super_admin', 'boss']);
export const CASHIER_ROLES = new Set(['super_admin', 'boss', 'store_manager', 'cashier']);
export const MANAGER_ROLES = new Set(['super_admin', 'boss', 'store_manager']);
export const POS_ROLES = new Set([
  'super_admin',
  'boss',
  'store_manager',
  'stylist',
  'color_perm_master',
  'cashier',
  'security',
]);

export function canAccessBranch(claims: JwtClaims, branchId: string): boolean {
  if (HQ_ROLES.has(claims.app_role) || claims.branch_id === 'all') return true;
  return claims.branch_id === branchId;
}

export async function runAtomicBatch(
  db: D1DatabaseLike,
  stmts: D1PreparedStatement[]
): Promise<D1RunResult[]> {
  if (typeof db.batch === 'function') {
    return db.batch<D1RunResult>(stmts);
  }
  const results: D1RunResult[] = [];
  for (const s of stmts) {
    results.push(await s.run());
  }
  return results;
}
