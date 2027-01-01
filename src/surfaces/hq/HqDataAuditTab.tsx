import React, { useState } from 'react';
import { CheckCircle2, Database, Download, History, Landmark, QrCode, Upload } from 'lucide-react';
import { AuditEvent, AuthSession, Branch, Locale, TaxpayerEntity } from '../../core/types';
import { CANONICAL_ORIGIN } from '../../core/seedData';
import {
  RestoreDryRunReport,
  exportSignedBackup,
  restoreVerifiedBackupAtomic,
  verifyBackupEnvelope,
} from '../../core/db';
import { formatVnDateTime } from '../../core/time';
import { t } from '../../core/i18n';
import { QrCanvas } from '../../components/QrCanvas';

interface HqDataAuditTabProps {
  locale: Locale;
  session: AuthSession;
  today: string;
  branches: Branch[];
  taxpayers: TaxpayerEntity[];
  auditEvents: AuditEvent[];
  onDataChanged: () => void;
}

export const HqDataAuditTab: React.FC<HqDataAuditTabProps> = ({
  locale,
  session,
  today,
  branches,
  taxpayers,
  auditEvents,
  onDataChanged,
}) => {
  const [standeeBranchId, setStandeeBranchId] = useState(branches[0]?.id ?? 'b_q1');
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [restoreJson, setRestoreJson] = useState('');
  const [dryRun, setDryRun] = useState<RestoreDryRunReport | null>(null);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);

  const standeeBranch = branches.find((b) => b.id === standeeBranchId) ?? branches[0];
  const canonicalStandeeUrl = standeeBranch
    ? `${CANONICAL_ORIGIN}/book?branch=${encodeURIComponent(standeeBranch.id)}`
    : `${CANONICAL_ORIGIN}/book`;

  const handleExportBackup = async () => {
    setBackupError(null);
    setBackupStatus(null);
    try {
      const envelope = await exportSignedBackup(backupPassphrase);
      const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `liem-barber-v7-backup-${today}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupStatus(`Đã xuất bản sao lưu ký PBKDF2-HMAC (${envelope.payload.branches.length} CN, ${envelope.payload.tickets.length} hóa đơn).`);
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Không thể xuất sao lưu.');
    }
  };

  const handleBackupFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreJson(await file.text());
    setDryRun(null);
    setBackupError(null);
  };

  const handleDryRunVerify = async () => {
    setBackupError(null);
    setBackupStatus(null);
    const res = await verifyBackupEnvelope(restoreJson, backupPassphrase);
    setDryRun(res);
    if (!res.valid) setBackupError(res.error ?? 'Tệp sao lưu không hợp lệ.');
  };

  const handleConfirmRestore = async () => {
    setBackupError(null);
    const res = await restoreVerifiedBackupAtomic(restoreJson, backupPassphrase, session);
    if (!res.valid) { setBackupError(res.error ?? 'Khôi phục thất bại.'); return; }
    setDryRun(null);
    setRestoreJson('');
    setBackupStatus('Khôi phục nguyên tử toàn bộ 14 bảng thành công và đã ghi nhật ký kiểm toán.');
    onDataChanged();
  };

  const primaryTaxpayer = taxpayers[0];

  return (
    <div className="space-y-4">
      {/* Payment / QR Status Card (Honoring "QR để từ từ", zero placeholder accounts) */}
      <section className="bg-heritage-leather/95 border border-heritage-brass/30 rounded-2xl p-4 space-y-2">
        <h2 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
          <Landmark className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
          <span>{locale === 'vi' ? 'Cấu Hình Thanh Toán & QR (Mở Rộng Đa MST Sau)' : 'Payment Account (Single Verified Mode)'}</span>
        </h2>
        <p className="text-xs text-heritage-parchment leading-relaxed">
          {locale === 'vi'
            ? 'Hiện tại toàn bộ 21 chi nhánh sử dụng chung 01 tài khoản gốc đã xác thực của Chủ chuỗi. Cấu hình tách nhiều MST / nhiều tài khoản ngân hàng sẽ được kích hoạt khi Chủ chuỗi cập nhật hồ sơ pháp nhân thực tế.'
            : 'All 21 branches currently route to the single verified primary owner account. Multi-entity QR routing is intentionally deferred until official entity credentials are supplied.'}
        </p>
        {primaryTaxpayer && (
          <div className="p-3 rounded-xl bg-heritage-ink border border-heritage-ivory/10 text-xs font-mono grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div><span className="text-heritage-parchment block">Ngân hàng</span><strong className="text-heritage-ivory">{primaryTaxpayer.bankShortName} (BIN {primaryTaxpayer.bankBin})</strong></div>
            <div><span className="text-heritage-parchment block">Số tài khoản gốc</span><strong className="text-heritage-brass">{primaryTaxpayer.bankAccountNumber}</strong></div>
            <div><span className="text-heritage-parchment block">Chủ tài khoản</span><strong className="text-heritage-ivory">{primaryTaxpayer.bankAccountName}</strong></div>
          </div>
        )}
      </section>

      {/* HMAC-PBKDF2 Backup & Restore */}
      <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
        <h2 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
          <Database className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
          <span>{t(locale, 'hqTabBackup')}</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="password"
            value={backupPassphrase}
            onChange={(e) => setBackupPassphrase(e.target.value)}
            placeholder={t(locale, 'hqBackupPass')}
            className="h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
          />
          <button type="button" onClick={() => void handleExportBackup()} className="btn-tactile inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-xs font-bold">
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{t(locale, 'hqExportBtn')}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-heritage-ivory/10">
          <label className="btn-tactile inline-flex items-center gap-2 px-3.5 h-10 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-xs font-semibold text-heritage-ivory cursor-pointer">
            <Upload className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
            <span>Chọn tệp .json sao lưu</span>
            <input type="file" accept="application/json" onChange={(e) => void handleBackupFilePick(e)} className="sr-only" />
          </label>
          <button type="button" disabled={!restoreJson} onClick={() => void handleDryRunVerify()} className="btn-tactile px-4 h-10 rounded-xl bg-heritage-walnut border border-heritage-brass/40 text-xs font-bold text-heritage-brass disabled:opacity-40">
            {t(locale, 'hqImportBtn')}
          </button>
          {dryRun?.valid && (
            <button type="button" onClick={() => void handleConfirmRestore()} className="btn-tactile inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-heritage-sage text-heritage-ink text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{t(locale, 'hqConfirmRestore')}</span>
            </button>
          )}
        </div>
        {backupStatus && <p className="text-xs text-heritage-sage">{backupStatus}</p>}
        {backupError && <p className="text-xs text-red-300">{backupError}</p>}
      </section>

      {/* Standee QR & Immutable Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
          <h3 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
            <QrCode className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
            <span>{t(locale, 'hqTabStandee')}</span>
          </h3>
          <select value={standeeBranchId} onChange={(e) => setStandeeBranchId(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-xs text-heritage-ivory">
            {branches.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.shortName}</option>)}
          </select>
          <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white text-black">
            <QrCanvas value={canonicalStandeeUrl} size={172} label={`QR đặt lịch ${standeeBranch?.name ?? 'Liem Barber'}`} />
            <p className="font-bold text-xs text-center">{standeeBranch?.name}</p>
            <p className="font-mono text-[10px] text-neutral-700 break-all text-center">{canonicalStandeeUrl}</p>
          </div>
        </section>

        <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
          <h3 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
            <History className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
            <span>{t(locale, 'hqTabAudit')} ({auditEvents.length})</span>
          </h3>
          <ul className="space-y-2 max-h-72 overflow-y-auto pr-1 text-xs">
            {[...auditEvents].reverse().slice(0, 40).map((ev) => (
              <li key={ev.id} className="p-2.5 rounded-xl bg-heritage-ink border border-heritage-ivory/10">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-heritage-brass">{ev.action}</span>
                  <span className="font-mono text-[10px] text-heritage-parchment">{formatVnDateTime(ev.createdAtIso)}</span>
                </div>
                <p className="text-heritage-ivory mt-0.5">{ev.summary}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
