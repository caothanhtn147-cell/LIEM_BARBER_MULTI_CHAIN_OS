import { describe, expect, it } from 'vitest';
import {
  formatVnd,
  generateBranchReceiptCode,
  getVnBusinessDate,
  parseStrictVnd,
} from '../src/core/time';
import { SEED_BRANCHES, buildInitialChairs } from '../src/core/seedData';

describe('Vietnam Business Time (UTC+7), Strict 0 VND Pricing & Fleet Integrity', () => {
  it('uses Asia/Ho_Chi_Minh date even during 00:00–06:59 VN time (prevents UTC yesterday bug)', () => {
    // 2026-12-30T18:30:00Z = 2026-12-31 01:30:00 Asia/Ho_Chi_Minh
    const earlyMorningVn = new Date('2026-12-30T18:30:00.000Z');
    expect(getVnBusinessDate(earlyMorningVn)).toBe('2026-12-31');
  });

  it('preserves exact 0 VND warranty prices and rejects malformed inputs', () => {
    expect(parseStrictVnd(0)).toBe(0);
    expect(parseStrictVnd('0')).toBe(0);
    expect(parseStrictVnd('150.000 ₫')).toBe(150000);
    expect(parseStrictVnd(-1000)).toBeNull();
    expect(parseStrictVnd(12.5)).toBeNull();
    expect(parseStrictVnd('abc')).toBeNull();
    expect(formatVnd(0)).toContain('0');
  });

  it('generates branch-scoped sequential receipt codes preventing cross-branch collisions', () => {
    const q1 = generateBranchReceiptCode('HCMQ1', '2026-12-30', 1);
    const hn = generateBranchReceiptCode('HNPH1', '2026-12-30', 1);
    expect(q1).toBe('HD-HCMQ1-20261230-0001');
    expect(hn).toBe('HD-HNPH1-20261230-0001');
    expect(q1).not.toBe(hn);
  });

  it('provisions exact real chair count across all 21 branches (96 real chairs)', () => {
    expect(SEED_BRANCHES.length).toBe(21);
    const declaredTotal = SEED_BRANCHES.reduce((s, b) => s + b.chairsCount, 0);
    const chairs = buildInitialChairs(SEED_BRANCHES);
    expect(chairs.length).toBe(declaredTotal);
    expect(chairs.length).toBe(96);
  });
});
