import { Branch, PosTicket, TaxpayerEntity } from './types';
import { formatVnDateTime, formatVnd } from './time';
import { buildVietQrPayload, sanitizeVietQrAscii } from './vietqr';

export type PaperWidthMm = 58 | 80;

export interface ReceiptDocument {
  receiptCode: string;
  branchName: string;
  branchAddress: string;
  branchPhone: string;
  legalEntityName: string;
  taxCode: string;
  eInvoiceSerial: string;
  eInvoiceCode: string | null;
  printedAt: string;
  customerName: string;
  stylistName: string;
  chairNumber: number | null;
  items: Array<{ label: string; qty: number; lineTotal: number }>;
  subtotal: number;
  discountAmount: number;
  tipAmount: number;
  totalAmount: number;
  paymentMethodLabel: string;
  statusLabel: string;
  isReprint: boolean;
  bankShortName: string;
  bankAccountNumber: string;
  bankAccountName: string;
  vietQrPayload: string | null;
}

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'Tiền mặt',
  vietqr: 'Chuyển khoản VietQR',
  card: 'Thẻ POS',
  split: 'Kết hợp (Tiền mặt + CK)',
};

export function buildReceiptDocument(
  ticket: PosTicket,
  branch: Branch,
  taxpayer: TaxpayerEntity,
  stylistName: string
): ReceiptDocument {
  const memo = ticket.receiptCode;
  const vietQrPayload =
    ticket.totalAmount > 0
      ? buildVietQrPayload({
          bankBin: taxpayer.bankBin,
          accountNumber: taxpayer.bankAccountNumber,
          amount: ticket.paymentMethod === 'split' && ticket.transferPart > 0 ? ticket.transferPart : ticket.totalAmount,
          memo,
          beneficiaryName: taxpayer.bankAccountName,
        })
      : null;

  return {
    receiptCode: ticket.receiptCode,
    branchName: branch.name,
    branchAddress: branch.address,
    branchPhone: branch.phone,
    legalEntityName: taxpayer.legalName,
    taxCode: taxpayer.taxCode,
    eInvoiceSerial: taxpayer.eInvoiceSerial,
    eInvoiceCode: ticket.eInvoiceCode,
    printedAt: formatVnDateTime(ticket.paidAtIso ?? ticket.createdAtIso),
    customerName: ticket.customerName,
    stylistName,
    chairNumber: ticket.chairNumber,
    items: ticket.items.map((it) => ({
      label: it.nameVi,
      qty: it.qty,
      lineTotal: it.unitPrice * it.qty,
    })),
    subtotal: ticket.subtotal,
    discountAmount: ticket.discountAmount,
    tipAmount: ticket.tipAmount,
    totalAmount: ticket.totalAmount,
    paymentMethodLabel: ticket.paymentMethod ? PAYMENT_LABELS[ticket.paymentMethod] ?? ticket.paymentMethod : 'Chưa chốt',
    statusLabel: ticket.status === 'paid' ? 'ĐÃ THANH TOÁN' : ticket.status === 'refunded' ? 'ĐÃ HOÀN TIỀN' : 'PHIẾU TẠM TÍNH',
    isReprint: ticket.reprintCount >= 1,
    bankShortName: taxpayer.bankShortName,
    bankAccountNumber: taxpayer.bankAccountNumber,
    bankAccountName: taxpayer.bankAccountName,
    vietQrPayload,
  };
}

/**
 * Generates standard ESC/POS command stream for USB/LAN/Bluetooth thermal printers (58mm/80mm).
 * Uses ASCII-safe lines for printers without native Vietnamese codepage, with native QR ESC/POS command.
 */
export function buildEscPosBytes(doc: ReceiptDocument, widthMm: PaperWidthMm = 80): Uint8Array {
  const cols = widthMm === 58 ? 32 : 48;
  const divider = '-'.repeat(cols);
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];

  const pushBytes = (arr: number[]) => chunks.push(new Uint8Array(arr));
  const pushLine = (text: string) => chunks.push(enc.encode(`${sanitizeVietQrAscii(text, cols)}\n`));
  const pushRow = (left: string, right: string) => {
    const r = sanitizeVietQrAscii(right, Math.floor(cols / 2));
    const maxLeft = Math.max(1, cols - r.length - 1);
    const l = sanitizeVietQrAscii(left, maxLeft);
    const pad = Math.max(1, cols - l.length - r.length);
    chunks.push(enc.encode(`${l}${' '.repeat(pad)}${r}\n`));
  };

  // ESC @ (Init printer)
  pushBytes([0x1b, 0x40]);
  // Center align + Bold
  pushBytes([0x1b, 0x61, 0x01, 0x1b, 0x45, 0x01]);
  pushLine('LIEM BARBER SHOP - SINCE 2015');
  pushBytes([0x1b, 0x45, 0x00]);
  pushLine(doc.branchName);
  pushLine(`MST: ${doc.taxCode} | ${doc.branchPhone}`);
  if (doc.isReprint) pushLine('[BAN IN LAI / REPRINT]');
  pushLine(divider);

  // Left align details
  pushBytes([0x1b, 0x61, 0x00]);
  pushRow('Ma HD:', doc.receiptCode);
  pushRow('Thoi gian:', doc.printedAt);
  pushRow('Khach:', doc.customerName);
  pushRow('Tho:', doc.stylistName);
  pushLine(divider);

  for (const item of doc.items) {
    const amt = sanitizeVietQrAscii(formatVnd(item.lineTotal), 16);
    pushRow(`${item.qty}x ${item.label}`, amt);
  }
  pushLine(divider);
  pushRow('Tam tinh:', sanitizeVietQrAscii(formatVnd(doc.subtotal), 16));
  if (doc.discountAmount > 0) {
    pushRow('Giam gia:', `-${sanitizeVietQrAscii(formatVnd(doc.discountAmount), 15)}`);
  }
  if (doc.tipAmount > 0) {
    pushRow('Tip tho:', sanitizeVietQrAscii(formatVnd(doc.tipAmount), 16));
  }
  pushBytes([0x1b, 0x45, 0x01]);
  pushRow('TONG CONG:', sanitizeVietQrAscii(formatVnd(doc.totalAmount), 16));
  pushBytes([0x1b, 0x45, 0x00]);
  pushRow('Thanh toan:', doc.paymentMethodLabel);
  pushRow('Trang thai:', doc.statusLabel);

  // Native ESC/POS QR Code (Model 2) if VietQR payload present
  if (doc.vietQrPayload) {
    const qrData = enc.encode(doc.vietQrPayload);
    const storeLen = qrData.length + 3;
    const pL = storeLen & 0xff;
    const pH = (storeLen >> 8) & 0xff;
    pushBytes([0x1b, 0x61, 0x01]);
    pushBytes([0x1d, 0x28, 0x6b, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00]); // Model 2
    pushBytes([0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, 0x05]); // Module size 5
    pushBytes([0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x45, 0x31]); // Error correction M
    pushBytes([0x1d, 0x28, 0x6b, pL, pH, 0x31, 0x50, 0x30]);
    chunks.push(qrData);
    pushBytes([0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30]); // Print QR
    pushLine(`${doc.bankShortName} ${doc.bankAccountNumber}`);
  }

  pushBytes([0x1b, 0x61, 0x01]);
  pushLine('Bao hanh toc 3 ngay mien phi.');
  pushLine('Cam on Quy Khach!');
  // Feed 4 lines & Full Cut (GS V 66 0)
  pushBytes([0x1b, 0x64, 0x04, 0x1d, 0x56, 0x42, 0x00]);

  const totalLen = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}
