import { describe, expect, it } from 'vitest';
import {
  canAccessBranch,
  canAccessSurface,
  canSettleCashier,
  computeHmacSha256,
  createSignedSession,
  resetPinRateLimitForTests,
  verifyStaffPin,
} from '../src/core/auth';
import { SEED_STAFF } from '../src/core/seedData';
import { computeTicketCommissions, deriveBackupHmacKey, verifyBackupEnvelope } from '../src/core/db';
import { PosTicket } from '../src/core/types';

describe('PBKDF2 Auth, Rate Limiting, RBAC, Warranty Commission & HMAC Backup', () => {
  it('verifies PBKDF2-SHA256 staff PINs, rejects 999999, and enforces 5-attempt lockout', async () => {
    resetPinRateLimitForTests();
    const boss = SEED_STAFF.find((s) => s.id === 'u_boss')!;
    const cashier = SEED_STAFF.find((s) => s.id === 'u_cashier_lan')!;

    expect(await verifyStaffPin('9999', boss)).toBe(true);
    expect(await verifyStaffPin('999999', boss)).toBe(false);
    expect(await verifyStaffPin('3333', cashier)).toBe(true);

    // 5 failed attempts lock out the account even if valid PIN is entered 6th time
    for (let i = 0; i < 5; i += 1) {
      expect(await verifyStaffPin('0000', cashier)).toBe(false);
    }
    expect(await verifyStaffPin('3333', cashier)).toBe(false);
    resetPinRateLimitForTests();
  });

  it('enforces strict RBAC surface & branch boundaries', async () => {
    const boss = SEED_STAFF.find((s) => s.id === 'u_boss')!;
    const stylist = SEED_STAFF.find((s) => s.id === 'u_barber_nam')!;
    const cashier = SEED_STAFF.find((s) => s.id === 'u_cashier_lan')!;

    const bossSession = await createSignedSession(boss);
    const stylistSession = await createSignedSession(stylist);
    const cashierSession = await createSignedSession(cashier);

    expect(canAccessSurface(null, 'book')).toBe(true);
    expect(canAccessSurface(null, 'pos')).toBe(false);
    expect(canAccessSurface(null, 'hq')).toBe(false);

    expect(canAccessSurface(stylistSession, 'pos')).toBe(true);
    expect(canAccessSurface(stylistSession, 'hq')).toBe(false);
    expect(canAccessBranch(stylistSession, 'b_q1')).toBe(true);
    expect(canAccessBranch(stylistSession, 'b_hn_phohue')).toBe(false);
    expect(canSettleCashier(stylistSession)).toBe(false);

    expect(canSettleCashier(cashierSession)).toBe(true);
    expect(canAccessSurface(cashierSession, 'hq')).toBe(false);

    expect(canAccessSurface(bossSession, 'hq')).toBe(true);
    expect(canAccessBranch(bossSession, 'b_hn_phohue')).toBe(true);
  });

  it('computes exact 70/30 split with zero drift, 0 VND warranty pays 0 commission, missing assistant keeps 100%', () => {
    const baseTicket: PosTicket = {
      id: 't_comm_1',
      receiptCode: 'HD-HCMQ1-20261230-0099',
      branchId: 'b_q1',
      taxpayerId: 'tp_hcm_central',
      businessDate: '2026-12-30',
      chairNumber: 2,
      bookingId: null,
      primaryStylistId: 'u_barber_nam',
      customerName: 'Test Client',
      customerPhone: '0909000111',
      items: [
        {
          id: 'i1',
          serviceId: 'srv_layer_perm',
          nameVi: 'Uốn Layer',
          category: 'chemical',
          unitPrice: 400000,
          qty: 1,
          performerStaffId: 'u_barber_nam',
          assistantStaffId: 'u_chem_long',
        },
      ],
      subtotal: 400000,
      discountAmount: 0,
      voucherCode: null,
      tipAmount: 50000,
      totalAmount: 450000,
      status: 'paid',
      paymentMethod: 'cash',
      cashPart: 450000,
      transferPart: 0,
      cardPart: 0,
      idempotencyKey: 'idem_test_1',
      eInvoiceStatus: 'queued',
      eInvoiceCode: null,
      createdAtIso: new Date().toISOString(),
      paidAtIso: new Date().toISOString(),
      paidByStaffId: 'u_cashier_lan',
      reprintCount: 0,
      revision: 1,
    };

    const earned = computeTicketCommissions(baseTicket, SEED_STAFF, 1);
    expect(earned[0].commissionAmount + earned[1].commissionAmount).toBe(100000);
    expect(earned[0].commissionAmount).toBe(70000);
    expect(earned[1].commissionAmount).toBe(30000);

    // 0 VND warranty MUST yield 0 commission even if item still has legacy unitPrice
    const warrantyTicket: PosTicket = { ...baseTicket, subtotal: 0, totalAmount: 0, tipAmount: 0 };
    const warrantyComms = computeTicketCommissions(warrantyTicket, SEED_STAFF, 1);
    expect(warrantyComms.every((c) => c.commissionAmount === 0)).toBe(true);

    // Missing/deleted assistantId gives 100% to performer (no vanishing 30%)
    const missingAssistantTicket: PosTicket = {
      ...baseTicket,
      items: [{ ...baseTicket.items[0], assistantStaffId: 'u_deleted_ghost' }],
    };
    const singleComms = computeTicketCommissions(missingAssistantTicket, SEED_STAFF, 1);
    expect(singleComms.length).toBe(1);
    expect(singleComms[0].commissionAmount).toBe(100000);
  });

  it('verifies HMAC-SHA256 backup envelope and rejects tampered payload or wrong passphrase', async () => {
    const payload = {
      schemaVersion: 6 as const,
      exportedAtIso: new Date().toISOString(),
      taxpayers: [],
      branches: [],
      staff: [],
      services: [],
      chairs: [],
      bookings: [],
      tickets: [],
      commissions: [],
      auditEvents: [],
    };
    const pass = 'titanium_backup_secret';
    const kdfKey = await deriveBackupHmacKey(pass);
    const hmacSha256 = await computeHmacSha256(JSON.stringify(payload), kdfKey);
    const validRaw = JSON.stringify({ format: 'LIEM_BARBER_OS_BACKUP_V6', hmacSha256, payload });

    expect((await verifyBackupEnvelope(validRaw, pass)).valid).toBe(true);
    expect((await verifyBackupEnvelope(validRaw, 'wrong_passphrase')).valid).toBe(false);
    expect((await verifyBackupEnvelope('{}', pass)).valid).toBe(false);

    // Foreign-key violation check: branch referencing unknown taxpayerId MUST be rejected
    const badFkPayload = {
      ...payload,
      branches: [
        {
          id: 'b_orphan',
          code: 'ORPH',
          city: 'hcm',
          cityName: 'HCM',
          name: 'Orphan',
          shortName: 'Orphan',
          address: '123',
          phone: '0900000000',
          googleMapUrl: 'https://maps.google.com/?q=51+Dang+Dung+HCM',
          chairsCount: 2,
          targetDailyRevenue: 1000000,
          openingHours: '08:30 - 20:30',
          status: 'open',
          taxpayerId: 'tp_nonexistent',
        },
      ],
    };
    const badFkHmac = await computeHmacSha256(JSON.stringify(badFkPayload), kdfKey);
    const badFkRes = await verifyBackupEnvelope(
      JSON.stringify({ format: 'LIEM_BARBER_OS_BACKUP_V6', hmacSha256: badFkHmac, payload: badFkPayload }),
      pass
    );
    expect(badFkRes.valid).toBe(false);
    expect(badFkRes.error).toContain('FK_VIOLATION');
  });
});
