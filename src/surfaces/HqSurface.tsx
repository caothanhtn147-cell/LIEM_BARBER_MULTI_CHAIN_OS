import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  History,
  Landmark,
  QrCode,
  Search,
  Upload,
  Users,
} from 'lucide-react';
import {
  AuditEvent,
  AuthSession,
  Booking,
  Branch,
  ChairState,
  CommissionRecord,
  Locale,
  PosTicket,
  StaffAccount,
  TaxpayerEntity,
} from '../core/types';
import { CANONICAL_ORIGIN } from '../core/seedData';
import {
  RestoreDryRunReport,
  exportSignedBackup,
  restoreVerifiedBackupAtomic,
  verifyBackupEnvelope,
} from '../core/db';
import { formatVnDateTime, formatVnd, getVnBusinessDate } from '../core/time';
import { t } from '../core/i18n';
import { QrCanvas } from '../components/QrCanvas';

interface HqSurfaceProps {
  locale: Locale;
  session: AuthSession;
  branches: Branch[];
  taxpayers: TaxpayerEntity[];
  staff: StaffAccount[];
  chairs: ChairState[];
  bookings: Booking[];
  tickets: PosTicket[];
  commissions: CommissionRecord[];
  auditEvents: AuditEvent[];
  onDataChanged: () => void;
}

type HqTab = 'overview' | 'commissions' | 'tax' | 'backup' | 'standee' | 'audit';

export const HqSurface: React.FC<HqSurfaceProps> = ({
  locale,
  session,
  branches,
  taxpayers,
  staff,
  chairs,
  bookings,
  tickets,
  commissions,
  auditEvents,
  onDataChanged,
}) => {
  const [activeTab, setActiveTab] = useState<HqTab>('overview');
  const [branchSearch, setBranchSearch] = useState('');
  const [standeeBranchId, setStandeeBranchId] = useState(branches[0]?.id ?? 'b_q1');
  const [commissionPeriod, setCommissionPeriod] = useState<'today' | 'all'>('today');

  // HMAC Backup / Restore state
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [restoreJson, setRestoreJson] = useState('');
  const [dryRun, setDryRun] = useState<RestoreDryRunReport | null>(null);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);

  const today = getVnBusinessDate();
  const todayPaidTickets = useMemo(
    () => tickets.filter((tk) => tk.businessDate === today && tk.status === 'paid'),
    [tickets, today]
  );
  const totalTodayRevenue = useMemo(
    () => todayPaidTickets.reduce((sum, tk) => sum + tk.totalAmount, 0),
    [todayPaidTickets]
  );
  const todayBookingsCount = useMemo(
    () => bookings.filter((b) => b.businessDate === today && b.status !== 'cancelled').length,
    [bookings, today]
  );

  const taxpayerMap = useMemo(() => new Map(taxpayers.map((tp) => [tp.id, tp])), [taxpayers]);

  const branchMetrics = useMemo(() => {
    const revByBranch = new Map<string, number>();
    const countByBranch = new Map<string, number>();
    for (const tk of todayPaidTickets) {
      revByBranch.set(tk.branchId, (revByBranch.get(tk.branchId) ?? 0) + tk.totalAmount);
      countByBranch.set(tk.branchId, (countByBranch.get(tk.branchId) ?? 0) + 1);
    }
    const q = branchSearch.trim().toLowerCase();
    return branches
      .filter((b) => !q || b.name.toLowerCase().includes(q) || b.address.toLowerCase().includes(q) || b.code.toLowerCase().includes(q))
      .map((b) => ({
        branch: b,
        taxpayer: taxpayerMap.get(b.taxpayerId),
        revenue: revByBranch.get(b.id) ?? 0,
        paidBills: countByBranch.get(b.id) ?? 0,
        actualChairs: chairs.filter((c) => c.branchId === b.id).length,
      }));
  }, [branches, todayPaidTickets, branchSearch, taxpayerMap, chairs]);

  const commissionSummary = useMemo(() => {
    const byStaff = new Map<string, { gross: number; commission: number; tips: number; entries: number }>();
    const scoped =
      commissionPeriod === 'today'
        ? commissions.filter((c) => c.businessDate === today)
        : commissions;
    for (const c of scoped) {
      const prev = byStaff.get(c.staffId) ?? { gross: 0, commission: 0, tips: 0, entries: 0 };
      prev.gross += c.grossAmount;
      prev.commission += c.commissionAmount;
      prev.tips += c.tipShareAmount;
      prev.entries += 1;
      byStaff.set(c.staffId, prev);
    }
    return staff.map((s) => ({
      staff: s,
      stats: byStaff.get(s.id) ?? { gross: 0, commission: 0, tips: 0, entries: 0 },
    }));
  }, [staff, commissions, commissionPeriod, today]);

  const handleExportBackup = async () => {
    setBackupError(null);
    setBackupStatus(null);
    try {
      const envelope = await exportSignedBackup(backupPassphrase);
      const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `liem-barber-v6-backup-${today}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupStatus(`Đã xuất bản sao lưu ký HMAC-SHA256 (${envelope.payload.branches.length} CN, ${envelope.payload.tickets.length} hóa đơn).`);
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Không thể xuất sao lưu.');
    }
  };

  const handleBackupFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRestoreJson(text);
    setDryRun(null);
    setBackupError(null);
  };

  const handleDryRunVerify = async () => {
    setBackupError(null);
    setBackupStatus(null);
    const res = await verifyBackupEnvelope(restoreJson, backupPassphrase);
    setDryRun(res);
    if (!res.valid) {
      setBackupError(res.error ?? 'Tệp sao lưu không hợp lệ.');
    }
  };

  const handleConfirmRestore = async () => {
    setBackupError(null);
    const res = await restoreVerifiedBackupAtomic(restoreJson, backupPassphrase, session);
    if (!res.valid) {
      setBackupError(res.error ?? 'Khôi phục thất bại.');
      return;
    }
    setDryRun(null);
    setRestoreJson('');
    setBackupStatus('Khôi phục nguyên tử toàn bộ 9 bảng thành công và đã ghi nhật ký kiểm toán.');
    onDataChanged();
  };

  const navTabs: Array<{ id: HqTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: t(locale, 'hqTabOverview'), icon: <Building2 className="w-4 h-4" aria-hidden="true" /> },
    { id: 'commissions', label: t(locale, 'hqTabCommissions'), icon: <Users className="w-4 h-4" aria-hidden="true" /> },
    { id: 'tax', label: t(locale, 'hqTabTax'), icon: <Landmark className="w-4 h-4" aria-hidden="true" /> },
    { id: 'backup', label: t(locale, 'hqTabBackup'), icon: <Database className="w-4 h-4" aria-hidden="true" /> },
    { id: 'standee', label: t(locale, 'hqTabStandee'), icon: <QrCode className="w-4 h-4" aria-hidden="true" /> },
    { id: 'audit', label: t(locale, 'hqTabAudit'), icon: <History className="w-4 h-4" aria-hidden="true" /> },
  ];

  const standeeBranch = branches.find((b) => b.id === standeeBranchId) ?? branches[0];
  const canonicalStandeeUrl = standeeBranch
    ? `${CANONICAL_ORIGIN}/book?branch=${encodeURIComponent(standeeBranch.id)}`
    : `${CANONICAL_ORIGIN}/book`;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Persistent Sidebar Rail (Desktop 240px / Mobile wrap) */}
        <aside className="lg:col-span-3 bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-3 space-y-1">
          <div className="px-3 py-2 border-b border-heritage-ivory/10 mb-2">
            <h1 className="font-display text-base font-bold text-heritage-ivory">{t(locale, 'hqTitle')}</h1>
            <p className="text-xs text-heritage-parchment font-mono">UTC+7 · {today}</p>
          </div>
          {navTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`btn-tactile w-full flex items-center gap-2.5 px-3 h-11 rounded-xl text-sm font-semibold text-left ${
                  active
                    ? 'bg-heritage-brass text-heritage-ink'
                    : 'text-heritage-parchment hover:text-heritage-ivory hover:bg-heritage-walnut'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main HQ Content */}
        <div className="lg:col-span-9 space-y-4 min-w-0">
          {/* Live Ledger KPI Row (Zero invented static numbers) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4">
              <p className="text-xs text-heritage-parchment">{t(locale, 'hqTotalRev')}</p>
              <p className="mt-1 font-mono text-xl font-bold text-heritage-brass num-tabular">
                {formatVnd(totalTodayRevenue)}
              </p>
            </div>
            <div className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4">
              <p className="text-xs text-heritage-parchment">{t(locale, 'hqPaidCount')}</p>
              <p className="mt-1 font-mono text-xl font-bold text-heritage-ivory num-tabular">
                {todayPaidTickets.length}
              </p>
            </div>
            <div className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4">
              <p className="text-xs text-heritage-parchment">{t(locale, 'hqTotalChairs')}</p>
              <p className="mt-1 font-mono text-xl font-bold text-heritage-sage num-tabular">
                {chairs.length}
              </p>
            </div>
            <div className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4">
              <p className="text-xs text-heritage-parchment">{t(locale, 'hqBookingsToday')}</p>
              <p className="mt-1 font-mono text-xl font-bold text-heritage-ivory num-tabular">
                {todayBookingsCount}
              </p>
            </div>
          </div>

          {activeTab === 'overview' && (
            <section className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-heritage-ivory">
                  Toàn Hệ Thống 21 Chi Nhánh (TP.HCM, Biên Hòa, Hà Nội)
                </h2>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-heritage-parchment absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <label htmlFor="hq-branch-search" className="sr-only">
                    Tìm chi nhánh
                  </label>
                  <input
                    id="hq-branch-search"
                    type="search"
                    value={branchSearch}
                    onChange={(e) => setBranchSearch(e.target.value)}
                    placeholder="Tìm quận, mã CN, địa chỉ..."
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-heritage-ivory/15 text-xs text-heritage-parchment">
                      <th className="py-2.5 pr-3">Mã / Chi nhánh</th>
                      <th className="py-2.5 px-3">Khu vực</th>
                      <th className="py-2.5 px-3">Pháp nhân MST</th>
                      <th className="py-2.5 px-3 text-right">Ghế thật</th>
                      <th className="py-2.5 px-3 text-right">HĐ đã thu</th>
                      <th className="py-2.5 pl-3 text-right">Thực thu hôm nay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-heritage-ivory/10">
                    {branchMetrics.map(({ branch, taxpayer, revenue, paidBills, actualChairs }) => (
                      <tr key={branch.id} className="hover:bg-heritage-walnut/60">
                        <td className="py-2.5 pr-3">
                          <span className="font-mono text-xs text-heritage-brass mr-1.5">{branch.code}</span>
                          <span className="font-semibold text-heritage-ivory">{branch.shortName}</span>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-heritage-parchment">{branch.cityName}</td>
                        <td className="py-2.5 px-3 font-mono text-xs text-heritage-parchment">
                          {taxpayer?.taxCode ?? '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono num-tabular">{actualChairs}</td>
                        <td className="py-2.5 px-3 text-right font-mono num-tabular">{paidBills}</td>
                        <td className="py-2.5 pl-3 text-right font-mono font-bold text-heritage-sage num-tabular">
                          {formatVnd(revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'commissions' && (
            <section className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="font-display text-lg font-bold text-heritage-ivory flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-heritage-brass" aria-hidden="true" />
                  <span>{t(locale, 'hqTabCommissions')}</span>
                </h2>
                <div className="inline-flex rounded-lg border border-heritage-ivory/15 bg-heritage-ink p-1">
                  {(['today', 'all'] as const).map((period) => (
                    <button
                      key={period}
                      type="button"
                      onClick={() => setCommissionPeriod(period)}
                      className={`btn-tactile px-3 h-8 rounded-md text-xs font-semibold ${
                        commissionPeriod === period
                          ? 'bg-heritage-brass text-heritage-ink'
                          : 'text-heritage-parchment hover:text-heritage-ivory'
                      }`}
                    >
                      {period === 'today' ? t(locale, 'hqCommToday') : t(locale, 'hqCommAll')}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-heritage-ivory/15 text-xs text-heritage-parchment">
                      <th className="py-2.5 pr-3">Nhân sự</th>
                      <th className="py-2.5 px-3">Vai trò</th>
                      <th className="py-2.5 px-3 text-right">Cắt / Hóa chất / SP</th>
                      <th className="py-2.5 px-3 text-right">Doanh số ghi nhận</th>
                      <th className="py-2.5 px-3 text-right">Hoa hồng thực hưởng</th>
                      <th className="py-2.5 pl-3 text-right">Tip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-heritage-ivory/10">
                    {commissionSummary.map(({ staff: st, stats }) => (
                      <tr key={st.id}>
                        <td className="py-2.5 pr-3 font-semibold text-heritage-ivory">{st.name}</td>
                        <td className="py-2.5 px-3 text-xs text-heritage-parchment">{st.titleVi}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs num-tabular">
                          {st.commissionCutPct}% / {st.commissionChemicalPct}% / {st.commissionProductPct}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono num-tabular">{formatVnd(stats.gross)}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-heritage-brass num-tabular">
                          {formatVnd(stats.commission)}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono text-heritage-sage num-tabular">
                          {formatVnd(stats.tips)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'tax' && (
            <section className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-heritage-ivory">
                  Phân Tách Pháp Nhân (MST), Tài Khoản VietQR và HĐĐT Máy Tính Tiền (NĐ 254/2026)
                </h2>
                <p className="text-xs text-heritage-parchment mt-1">
                  Mỗi chi nhánh gắn đúng một pháp nhân/MST và STK ngân hàng nhận VietQR riêng biệt (chấm dứt dồn 21 chi nhánh vào 1 STK cá nhân).
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {taxpayers.map((tp) => {
                  const assignedBranches = branches.filter((b) => b.taxpayerId === tp.id);
                  return (
                    <div key={tp.id} className="p-4 rounded-xl bg-heritage-ink border border-heritage-brass/25 space-y-2">
                      <p className="font-semibold text-sm text-heritage-ivory">{tp.legalName}</p>
                      <p className="font-mono text-xs text-heritage-brass">MST: {tp.taxCode}</p>
                      <p className="text-xs text-heritage-parchment">
                        HĐĐT MTT: <span className="font-mono text-heritage-ivory">{tp.eInvoiceProvider}</span> ({tp.eInvoiceSerial})
                      </p>
                      <p className="text-xs text-heritage-parchment">
                        VietQR: {tp.bankShortName} · <span className="font-mono text-heritage-ivory">{tp.bankAccountNumber}</span>
                      </p>
                      <p className="text-xs text-heritage-sage font-semibold">
                        Đang quản lý {assignedBranches.length} chi nhánh
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'backup' && (
            <section className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-heritage-ivory">
                  Sao Lưu & Khôi Phục Nguyên Tử Có Ký HMAC-SHA256
                </h2>
                <p className="text-xs text-heritage-parchment mt-1">
                  Bao phủ trọn vẹn 9/9 bảng (Pháp nhân, 21 Chi nhánh, Nhân sự, Dịch vụ, 96 Ghế, Lịch hẹn, Hóa đơn, Hoa hồng, Kiểm toán) và bắt buộc Dry-Run kiểm tra chữ ký trước khi ghi đè.
                </p>
              </div>

              <div>
                <label htmlFor="hq-backup-pass" className="block text-sm font-medium text-heritage-ivory mb-1.5">
                  {t(locale, 'hqBackupPass')}
                </label>
                <input
                  id="hq-backup-pass"
                  type="password"
                  value={backupPassphrase}
                  onChange={(e) => setBackupPassphrase(e.target.value)}
                  placeholder="Nhập khóa ký tối thiểu 6 ký tự..."
                  className="w-full max-w-md h-11 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={backupPassphrase.length < 6}
                  onClick={() => void handleExportBackup()}
                  className="btn-tactile inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-sm font-bold disabled:opacity-40"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>{t(locale, 'hqExportBtn')}</span>
                </button>

                <label className="btn-tactile inline-flex items-center gap-2 px-4 h-11 rounded-xl border border-heritage-ivory/20 bg-heritage-walnut text-sm font-semibold text-heritage-ivory cursor-pointer hover:border-heritage-brass">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Chọn tệp Backup (.json)</span>
                  <input type="file" accept="application/json" onChange={handleBackupFilePick} className="sr-only" />
                </label>
              </div>

              {restoreJson && (
                <div className="p-4 rounded-xl bg-heritage-ink border border-heritage-brass/30 space-y-3">
                  <p className="text-xs font-mono text-heritage-parchment">
                    Đã nạp tệp sao lưu ({restoreJson.length.toLocaleString('vi-VN')} ký tự).
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={backupPassphrase.length < 6}
                      onClick={() => void handleDryRunVerify()}
                      className="btn-tactile px-4 h-10 rounded-xl border border-heritage-brass bg-heritage-walnut text-xs font-bold text-heritage-brass disabled:opacity-40"
                    >
                      {t(locale, 'hqImportBtn')}
                    </button>
                    {dryRun?.valid && (
                      <button
                        type="button"
                        onClick={() => void handleConfirmRestore()}
                        className="btn-tactile inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-heritage-sage text-heritage-ink text-xs font-bold"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>{t(locale, 'hqConfirmRestore')}</span>
                      </button>
                    )}
                  </div>
                  {dryRun?.valid && dryRun.counts && (
                    <p className="text-xs text-heritage-sage">
                      {t(locale, 'hqDryRunOk')}: {dryRun.counts.branches} CN, {dryRun.counts.chairs} ghế, {dryRun.counts.bookings} lịch, {dryRun.counts.tickets} hóa đơn.
                    </p>
                  )}
                </div>
              )}

              {backupStatus && (
                <p role="status" className="text-sm text-heritage-sage bg-heritage-sageSoft border border-heritage-sage rounded-xl px-4 py-2.5">
                  {backupStatus}
                </p>
              )}
              {backupError && (
                <p role="alert" className="text-sm text-red-200 bg-heritage-oxbloodSoft border border-heritage-oxblood rounded-xl px-4 py-2.5">
                  {backupError}
                </p>
              )}
            </section>
          )}

          {activeTab === 'standee' && (
            <section className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-6">
              <QrCanvas
                value={canonicalStandeeUrl}
                size={210}
                label={`Standee QR ${standeeBranch?.name ?? ''}`}
              />
              <div className="space-y-3 min-w-0 flex-1">
                <h2 className="font-display text-lg font-bold text-heritage-ivory">
                  Standee QR Đặt Lịch Chuẩn Production
                </h2>
                <p className="text-xs text-heritage-parchment">
                  Mọi mã Standee đều trỏ thẳng về cổng chính thức Cloudflare Pages kèm tham số chi nhánh để khách đặt lịch trong 30 giây.
                </p>
                <div>
                  <label htmlFor="hq-standee-branch" className="block text-xs font-medium text-heritage-parchment mb-1">
                    Chọn chi nhánh in Standee:
                  </label>
                  <select
                    id="hq-standee-branch"
                    value={standeeBranchId}
                    onChange={(e) => setStandeeBranchId(e.target.value)}
                    className="w-full max-w-md h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="font-mono text-xs text-heritage-brass break-all">{canonicalStandeeUrl}</p>
              </div>
            </section>
          )}

          {activeTab === 'audit' && (
            <section className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4">
              <h2 className="font-display text-lg font-bold text-heritage-ivory mb-3">
                Nhật Ký Kiểm Toán Bất Biến ({auditEvents.length})
              </h2>
              <ul className="divide-y divide-heritage-ivory/10 max-h-[520px] overflow-y-auto">
                {[...auditEvents].reverse().map((ev) => (
                  <li key={ev.id} className="py-2.5 flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono text-heritage-brass mr-2">[{ev.action}]</span>
                      <span className="text-heritage-ivory">{ev.summary}</span>
                    </div>
                    <span className="font-mono text-heritage-parchment num-tabular">
                      {formatVnDateTime(ev.createdAtIso)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
