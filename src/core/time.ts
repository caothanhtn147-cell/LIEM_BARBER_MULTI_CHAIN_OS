/**
 * Business Time & Currency Utilities — Strict Asia/Ho_Chi_Minh (UTC+7)
 * Eliminates the UTC midnight drift bug between 00:00 and 06:59 VN time,
 * and preserves exact 0 VND amounts (e.g., 3-day warranty cuts).
 */

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

export function getVnBusinessDate(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getVnClockTime(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: VN_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatVnDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(parsed);
}

export function getNextVnDates(count: number = 5, baseDate: Date = new Date()): string[] {
  const result: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const d = new Date(baseDate.getTime() + i * 86_400_000);
    result.push(getVnBusinessDate(d));
  }
  return result;
}

export function generateBookingSlots(): string[] {
  const slots: string[] = [];
  for (let hour = 8; hour <= 20; hour += 1) {
    for (const min of [0, 30]) {
      if (hour === 8 && min === 0) continue;
      if (hour === 20 && min === 30) continue;
      slots.push(`${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`);
    }
  }
  return slots;
}

/**
 * Strictly parses an integer VND input. Returns null on malformed/negative/non-integer input.
 * Explicitly accepts 0 VND without coercing to a fallback price.
 */
export function parseStrictVnd(input: unknown): number | null {
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || !Number.isInteger(input) || input < 0) return null;
    return input;
  }
  if (typeof input === 'string') {
    const cleaned = input.replace(/[.,\s₫đ]/g, '').trim();
    if (!/^\d+$/.test(cleaned)) return null;
    const val = Number.parseInt(cleaned, 10);
    if (!Number.isSafeInteger(val) || val < 0) return null;
    return val;
  }
  return null;
}

export function formatVnd(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${new Intl.NumberFormat('vi-VN').format(safe)} ₫`;
}

export function generateUniqueId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${rand}`;
}

export function generateBranchReceiptCode(branchCode: string, businessDate: string, seq: number): string {
  const compactDate = businessDate.replace(/-/g, '');
  const cleanCode = branchCode.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 6);
  return `HD-${cleanCode}-${compactDate}-${String(seq).padStart(4, '0')}`;
}
