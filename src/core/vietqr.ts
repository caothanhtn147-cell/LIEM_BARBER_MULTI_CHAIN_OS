/**
 * Authentic EMVCo Napas247 VietQR Payload Generator (Pure TypeScript, Offline-Capable)
 * Generates scannable banking QR strings (`000201...6304XXXX`) with CRC16-CCITT-FALSE.
 * NEVER encodes an image URL into QR matrix and NEVER sends payloads to 3rd-party QR servers.
 */

export const VIETNAM_BANK_BINS: Record<string, { bin: string; shortName: string; name: string }> = {
  MB: { bin: '970422', shortName: 'MB Bank', name: 'Ngân hàng TMCP Quân Đội' },
  VCB: { bin: '970436', shortName: 'Vietcombank', name: 'Ngân hàng TMCP Ngoại thương Việt Nam' },
  TCB: { bin: '970407', shortName: 'Techcombank', name: 'Ngân hàng TMCP Kỹ thương Việt Nam' },
  ACB: { bin: '970416', shortName: 'ACB', name: 'Ngân hàng TMCP Á Châu' },
  BIDV: { bin: '970418', shortName: 'BIDV', name: 'Ngân hàng TMCP Đầu tư và Phát triển VN' },
  VTB: { bin: '970415', shortName: 'VietinBank', name: 'Ngân hàng TMCP Công thương Việt Nam' },
  TPB: { bin: '970423', shortName: 'TPBank', name: 'Ngân hàng TMCP Tiên Phong' },
  VPB: { bin: '970432', shortName: 'VPBank', name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng' },
};

function formatTlv(tag: string, value: string): string {
  if (!value) return '';
  const len = String(value.length).padStart(2, '0');
  return `${tag}${len}${value}`;
}

/**
 * EMVCo standard CRC16-CCITT-FALSE (Poly 0x1021, Init 0xFFFF, RefIn/Out false, XorOut 0x0000)
 */
export function calculateEmvCrc16(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i += 1) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function sanitizeVietQrAscii(str: string, maxLen: number = 25): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9 \-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export interface VietQrParams {
  bankBin: string;
  accountNumber: string;
  amount?: number;
  memo?: string;
  beneficiaryName?: string;
}

export function buildVietQrPayload(params: VietQrParams): string {
  const bankBin = params.bankBin.replace(/\D/g, '');
  const accountNumber = params.accountNumber.replace(/[^A-Za-z0-9]/g, '');

  if (bankBin.length !== 6) {
    throw new Error(`Invalid Napas bank BIN length: expected 6 digits, got "${params.bankBin}"`);
  }
  if (accountNumber.length < 4 || accountNumber.length > 32) {
    throw new Error(`Invalid bank account number: "${params.accountNumber}"`);
  }

  // Sub-field 01 inside Tag 38 holds nested TLV (00 = BIN, 01 = Account Number) per NAPAS 247 v1.0
  const beneficiaryOrg = formatTlv('00', bankBin) + formatTlv('01', accountNumber);
  const tag38Value =
    formatTlv('00', 'A000000727') +
    formatTlv('01', beneficiaryOrg) +
    formatTlv('02', 'QRIBFTTA');

  const hasAmount = typeof params.amount === 'number' && Number.isInteger(params.amount) && params.amount > 0;
  const initiationMethod = hasAmount ? '12' : '11';

  const cleanMemo = params.memo ? sanitizeVietQrAscii(params.memo, 25) : '';
  const tag62Value = cleanMemo ? formatTlv('08', cleanMemo) : '';

  let body = '';
  body += formatTlv('00', '01'); // Payload Format Indicator
  body += formatTlv('01', initiationMethod); // 11 Static / 12 Dynamic
  body += formatTlv('38', tag38Value); // NAPAS 247 Merchant Account Info
  body += formatTlv('53', '704'); // VND Currency Code
  if (hasAmount) {
    body += formatTlv('54', String(params.amount));
  }
  body += formatTlv('58', 'VN'); // Country Code
  if (params.beneficiaryName) {
    const cleanName = sanitizeVietQrAscii(params.beneficiaryName, 25).toUpperCase();
    if (cleanName) body += formatTlv('59', cleanName);
  }
  if (tag62Value) {
    body += formatTlv('62', tag62Value);
  }

  const withCrcPrefix = `${body}6304`;
  return `${withCrcPrefix}${calculateEmvCrc16(withCrcPrefix)}`;
}

export function verifyEmvVietQrPayload(payload: string): boolean {
  if (!payload || payload.length < 24) return false;
  if (!payload.startsWith('000201')) return false;
  if (!payload.includes('A000000727')) return false;
  const idx = payload.lastIndexOf('6304');
  if (idx === -1 || idx + 8 !== payload.length) return false;
  const expectedCrc = calculateEmvCrc16(payload.slice(0, idx + 4));
  return payload.slice(idx + 4).toUpperCase() === expectedCrc;
}
