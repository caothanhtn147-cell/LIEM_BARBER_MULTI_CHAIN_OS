import { describe, expect, it } from 'vitest';
import {
  VIETNAM_BANK_BINS,
  buildVietQrPayload,
  calculateEmvCrc16,
  sanitizeVietQrAscii,
  verifyEmvVietQrPayload,
} from '../src/core/vietqr';
import { buildEscPosBytes, buildReceiptDocument } from '../src/core/thermalPrint';
import { SEED_BRANCHES, SEED_TAXPAYERS, buildInitialTickets } from '../src/core/seedData';

describe('EMVCo Napas247 VietQR & Thermal Print Engine', () => {
  it('generates valid dynamic EMVCo VietQR payload with verified CRC16-CCITT (never a URL)', () => {
    const qr = buildVietQrPayload({
      bankBin: VIETNAM_BANK_BINS.MB.bin,
      accountNumber: '0986871271',
      amount: 520000,
      memo: 'HD-HCMQ1-20261230-0001 Thanh toán',
      beneficiaryName: 'Nguyễn Huỳnh Thanh Liêm',
    });

    expect(qr.startsWith('000201010212')).toBe(true);
    expect(qr).toContain('A000000727');
    expect(qr).toContain('970422');
    expect(qr).toContain('0986871271');
    expect(qr).toContain('5303704');
    expect(qr).toContain('5406520000');
    expect(qr.startsWith('http')).toBe(false);
    expect(verifyEmvVietQrPayload(qr)).toBe(true);
  });

  it('rejects tampered CRC16 and invalid bank BINs', () => {
    const qr = buildVietQrPayload({
      bankBin: '970436',
      accountNumber: '1019868712',
      amount: 150000,
      memo: 'TEST',
    });
    const tampered = `${qr.slice(0, -4)}0000`;
    expect(verifyEmvVietQrPayload(tampered)).toBe(false);
    expect(() => buildVietQrPayload({ bankBin: '123', accountNumber: '123456' })).toThrow();
    expect(calculateEmvCrc16('123456789')).toBe('29B1');
  });

  it('sanitizes Vietnamese diacritics cleanly for NAPAS memo & ESC/POS lines', () => {
    expect(sanitizeVietQrAscii('Nguyễn Huỳnh Thanh Liêm — Đã thanh toán', 40)).toBe(
      'Nguyen Huynh Thanh Liem Da thanh toan'
    );
  });

  it('builds 58mm and 80mm ESC/POS binary streams with init, QR, and cut bytes', () => {
    const ticket = buildInitialTickets()[0];
    const doc = buildReceiptDocument(ticket, SEED_BRANCHES[0], SEED_TAXPAYERS[0], 'Hoàng Phong');
    expect(doc.vietQrPayload && verifyEmvVietQrPayload(doc.vietQrPayload)).toBe(true);

    const bytes80 = buildEscPosBytes(doc, 80);
    const bytes58 = buildEscPosBytes(doc, 58);
    expect(bytes80[0]).toBe(0x1b);
    expect(bytes80[1]).toBe(0x40);
    expect(bytes80.slice(-4)).toEqual(new Uint8Array([0x1d, 0x56, 0x42, 0x00]));
    expect(bytes58.length).toBeGreaterThan(120);
  });
});
