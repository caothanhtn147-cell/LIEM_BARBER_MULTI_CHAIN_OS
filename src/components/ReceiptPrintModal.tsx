import React, { useState } from 'react';
import { Check, Copy, Download, Printer } from 'lucide-react';
import { Locale } from '../core/types';
import { PaperWidthMm, ReceiptDocument, buildEscPosBytes } from '../core/thermalPrint';
import { formatVnd } from '../core/time';
import { t } from '../core/i18n';
import { PortalModal } from './PortalModal';
import { QrCanvas } from './QrCanvas';

interface ReceiptPrintModalProps {
  open: boolean;
  locale: Locale;
  doc: ReceiptDocument | null;
  onClose: () => void;
  onPrinted?: () => void;
}

export const ReceiptPrintModal: React.FC<ReceiptPrintModalProps> = ({
  open,
  locale,
  doc,
  onClose,
  onPrinted,
}) => {
  const [paperWidth, setPaperWidth] = useState<PaperWidthMm>(80);
  const [copied, setCopied] = useState(false);

  if (!doc) return null;

  const handlePrint = () => {
    document.documentElement.style.setProperty('--thermal-width', `${paperWidth}mm`);
    onPrinted?.();
    window.print();
  };

  const handleDownloadEscPos = () => {
    const bytes = buildEscPosBytes(doc, paperWidth);
    const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
      type: 'application/octet-stream',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.receiptCode}_${paperWidth}mm.bin`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyQr = async () => {
    if (!doc.vietQrPayload) return;
    try {
      await navigator.clipboard.writeText(doc.vietQrPayload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <PortalModal
      open={open}
      title={t(locale, 'receiptModalTitle')}
      onClose={onClose}
      portalId="thermal-print-portal"
      maxWidthClass="max-w-md"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-heritage-ivory/15 bg-heritage-ink p-1">
            {([58, 80] as PaperWidthMm[]).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setPaperWidth(w)}
                className={`btn-tactile px-3 h-10 rounded-md text-sm font-semibold ${
                  paperWidth === w
                    ? 'bg-heritage-brass text-heritage-ink'
                    : 'text-heritage-parchment hover:text-heritage-ivory'
                }`}
              >
                {w}mm
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadEscPos}
              className="btn-tactile inline-flex items-center gap-2 px-3.5 h-11 rounded-xl border border-heritage-ivory/20 bg-heritage-walnut text-heritage-ivory text-sm font-semibold hover:border-heritage-brass"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>ESC/POS</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="btn-tactile inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-sm font-bold hover:bg-heritage-brassHover"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>{t(locale, 'receiptPrintBtn')}</span>
            </button>
          </div>
        </div>
      }
    >
      <div
        id="thermal-print-sheet"
        style={{ maxWidth: paperWidth === 58 ? '280px' : '360px' }}
        className="mx-auto bg-white text-black rounded-xl p-5 font-sans text-sm leading-snug border border-heritage-brass/40"
      >
        <div className="text-center border-b border-dashed border-neutral-400 pb-3 mb-3">
          <img
            src="/media/liem-crest.webp"
            alt="LIEM BARBER SHOP"
            width={52}
            height={52}
            className="w-13 h-13 mx-auto mb-2 rounded-full object-contain"
          />
          <p className="font-display font-bold text-base tracking-tight">LIEM BARBER SHOP</p>
          <p className="text-xs font-semibold">{doc.branchName}</p>
          <p className="text-xs text-neutral-700">{doc.branchAddress}</p>
          <p className="text-xs text-neutral-700">
            MST: {doc.taxCode} · Hotline: {doc.branchPhone}
          </p>
          {doc.isReprint && (
            <p className="mt-1 text-xs font-bold uppercase">[Bản in lại / Reprint]</p>
          )}
        </div>

        <dl className="space-y-1 text-xs border-b border-dashed border-neutral-400 pb-3 mb-3">
          <div className="flex justify-between gap-2">
            <dt className="text-neutral-600">Mã HĐ:</dt>
            <dd className="font-mono font-semibold">{doc.receiptCode}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-neutral-600">Thời gian:</dt>
            <dd className="num-tabular">{doc.printedAt}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-neutral-600">Khách hàng:</dt>
            <dd className="font-semibold">{doc.customerName}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-neutral-600">Thợ chính:</dt>
            <dd>
              {doc.stylistName}
              {doc.chairNumber ? ` (Ghế ${doc.chairNumber})` : ''}
            </dd>
          </div>
          {doc.eInvoiceCode && (
            <div className="flex justify-between gap-2">
              <dt className="text-neutral-600">HĐĐT MTT:</dt>
              <dd className="font-mono">{doc.eInvoiceCode}</dd>
            </div>
          )}
        </dl>

        <div className="border-b border-dashed border-neutral-400 pb-3 mb-3">
          <div className="flex justify-between text-xs font-bold mb-1.5">
            <span>Dịch vụ / Sản phẩm</span>
            <span>Thành tiền</span>
          </div>
          <ul className="space-y-1.5 text-xs">
            {doc.items.map((it, idx) => (
              <li key={`${it.label}_${idx}`} className="flex justify-between gap-2">
                <span>
                  {it.qty}x {it.label}
                </span>
                <span className="font-mono num-tabular shrink-0">{formatVnd(it.lineTotal)}</span>
              </li>
            ))}
          </ul>
        </div>

        <dl className="space-y-1 text-xs mb-4">
          <div className="flex justify-between">
            <dt className="text-neutral-700">Tạm tính:</dt>
            <dd className="font-mono num-tabular">{formatVnd(doc.subtotal)}</dd>
          </div>
          {doc.discountAmount > 0 && (
            <div className="flex justify-between">
              <dt className="text-neutral-700">Giảm giá:</dt>
              <dd className="font-mono num-tabular">-{formatVnd(doc.discountAmount)}</dd>
            </div>
          )}
          {doc.tipAmount > 0 && (
            <div className="flex justify-between">
              <dt className="text-neutral-700">Tip thợ:</dt>
              <dd className="font-mono num-tabular">+{formatVnd(doc.tipAmount)}</dd>
            </div>
          )}
          <div className="flex justify-between text-base font-bold pt-2 border-t border-neutral-400">
            <dt>TỔNG CỘNG:</dt>
            <dd className="font-mono num-tabular">{formatVnd(doc.totalAmount)}</dd>
          </div>
          <div className="flex justify-between text-xs pt-1">
            <dt className="text-neutral-700">Hình thức:</dt>
            <dd className="font-semibold">{doc.paymentMethodLabel}</dd>
          </div>
          <div className="flex justify-between text-xs">
            <dt className="text-neutral-700">Trạng thái:</dt>
            <dd className="font-bold">{doc.statusLabel}</dd>
          </div>
        </dl>

        {doc.vietQrPayload && (
          <div className="text-center border-t border-dashed border-neutral-400 pt-3">
            <p className="text-xs font-bold mb-2">QUÉT MÃ VIETQR (NAPAS 247 EMVCO)</p>
            <QrCanvas value={doc.vietQrPayload} size={168} label={`VietQR ${doc.receiptCode}`} />
            <p className="mt-2 text-xs font-semibold">
              {doc.bankShortName} · <span className="font-mono">{doc.bankAccountNumber}</span>
            </p>
            <p className="text-xs text-neutral-700">{doc.bankAccountName}</p>
            <button
              type="button"
              onClick={handleCopyQr}
              className="no-print mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
            >
              {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{copied ? t(locale, 'ticketCopied') : t(locale, 'receiptCopyQr')}</span>
            </button>
          </div>
        )}

        <p className="mt-4 pt-2 border-t border-dashed border-neutral-400 text-center text-xs text-neutral-700">
          Bảo hành chỉnh form tóc miễn phí trong 3 ngày · Cảm ơn Quý Khách.
        </p>
      </div>
    </PortalModal>
  );
};
