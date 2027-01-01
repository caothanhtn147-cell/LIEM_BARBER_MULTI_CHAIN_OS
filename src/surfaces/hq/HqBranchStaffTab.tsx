import React, { useMemo, useState } from 'react';
import { Building2, FileSpreadsheet, Lock, Plus, Search, Unlock, UserPlus } from 'lucide-react';
import {
  AuthSession,
  Branch,
  ChairState,
  CityKey,
  CommissionRecord,
  Locale,
  PosTicket,
  StaffAccount,
  StaffRole,
} from '../../core/types';
import { addBranchTransactional, addStaffAccountTransactional, toggleStaffActive } from '../../core/db';
import { formatVnd } from '../../core/time';
import { t } from '../../core/i18n';
import { PortalModal } from '../../components/PortalModal';

interface HqBranchStaffTabProps {
  mode: 'branches' | 'staff';
  locale: Locale;
  session: AuthSession;
  today: string;
  branches: Branch[];
  staff: StaffAccount[];
  chairs: ChairState[];
  todayPaidTickets: PosTicket[];
  commissions: CommissionRecord[];
  onDataChanged: () => void;
}

export const HqBranchStaffTab: React.FC<HqBranchStaffTabProps> = ({
  mode,
  locale,
  session,
  today,
  branches,
  staff,
  chairs,
  todayPaidTickets,
  commissions,
  onDataChanged,
}) => {
  const [branchSearch, setBranchSearch] = useState('');
  const [commissionPeriod, setCommissionPeriod] = useState<'today' | 'all'>('today');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add Branch Modal
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [bCode, setBCode] = useState('');
  const [bCity, setBCity] = useState<CityKey>('hcm');
  const [bName, setBName] = useState('');
  const [bAddress, setBAddress] = useState('');
  const [bPhone, setBPhone] = useState('0986 871 271');
  const [bChairs, setBChairs] = useState('5');

  // Add Staff Modal
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [sName, setSName] = useState('');
  const [sRole, setSRole] = useState<StaffRole>('stylist');
  const [sTitle, setSTitle] = useState('Barber Chuyên Nghiệp');
  const [sBranchId, setSBranchId] = useState(branches[0]?.id ?? 'b_q1');
  const [sPin, setSPin] = useState('');
  const [sCutPct, setSCutPct] = useState('40');
  const [sChemPct, setSChemPct] = useState('25');
  const [sProdPct, setSProdPct] = useState('10');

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
        revenue: revByBranch.get(b.id) ?? 0,
        paidBills: countByBranch.get(b.id) ?? 0,
        actualChairs: chairs.filter((c) => c.branchId === b.id).length,
      }));
  }, [branches, todayPaidTickets, branchSearch, chairs]);

  const commissionSummary = useMemo(() => {
    const byStaff = new Map<string, { gross: number; commission: number; tips: number }>();
    const scoped = commissionPeriod === 'today' ? commissions.filter((c) => c.businessDate === today) : commissions;
    for (const c of scoped) {
      const prev = byStaff.get(c.staffId) ?? { gross: 0, commission: 0, tips: 0 };
      prev.gross += c.grossAmount;
      prev.commission += c.commissionAmount;
      prev.tips += c.tipShareAmount;
      byStaff.set(c.staffId, prev);
    }
    return staff.map((s) => ({ staff: s, stats: byStaff.get(s.id) ?? { gross: 0, commission: 0, tips: 0 } }));
  }, [staff, commissions, commissionPeriod, today]);

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await addBranchTransactional(
        {
          code: bCode,
          city: bCity,
          name: bName,
          shortName: bName,
          address: bAddress,
          phone: bPhone,
          chairsCount: Number.parseInt(bChairs, 10) || 4,
          targetDailyRevenue: 8_000_000,
        },
        session
      );
      setBranchModalOpen(false);
      setBCode('');
      setBName('');
      setBAddress('');
      setNotice(`Đã mở chi nhánh ${created.code} — ${created.shortName} kèm ${created.chairsCount} ghế thật & tồn kho.`);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thêm chi nhánh.');
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await addStaffAccountTransactional(
        {
          name: sName,
          role: sRole,
          titleVi: sTitle,
          branchId: sRole === 'boss' || sRole === 'super_admin' ? 'all' : sBranchId,
          pin: sPin,
          baseSalary: 8_000_000,
          commissionCutPct: Number.parseInt(sCutPct, 10) || 0,
          commissionChemicalPct: Number.parseInt(sChemPct, 10) || 0,
          commissionProductPct: Number.parseInt(sProdPct, 10) || 0,
        },
        session
      );
      setStaffModalOpen(false);
      setSName('');
      setSPin('');
      setNotice(`Đã tạo nhân sự ${created.name} (PIN đã mã hóa PBKDF2-SHA256 100.000 vòng).`);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PIN cần 4-8 chữ số và họ tên hợp lệ.');
    }
  };

  return (
    <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
      {(notice || error) && (
        <p role="status" className={`text-xs rounded-xl px-3 py-2 border ${error ? 'bg-heritage-oxbloodSoft border-heritage-oxblood text-red-200' : 'bg-heritage-sageSoft border-heritage-sage/40 text-heritage-ivory'}`}>
          {error ?? notice}
        </p>
      )}

      {mode === 'branches' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 className="font-display text-lg font-bold text-heritage-ivory flex items-center gap-2">
              <Building2 className="w-5 h-5 text-heritage-brass" aria-hidden="true" />
              <span>{locale === 'vi' ? `Hệ Thống ${branches.length} Chi Nhánh Toàn Quốc` : `${branches.length} Branches Network`}</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-56">
                <Search className="w-4 h-4 text-heritage-parchment absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="hq-branch-search"
                  name="branchSearch"
                  aria-label="Tìm mã chi nhánh, quận hoặc địa chỉ"
                  type="search"
                  value={branchSearch}
                  onChange={(e) => setBranchSearch(e.target.value)}
                  placeholder="Tìm mã CN, quận, địa chỉ..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-xs text-heritage-ivory"
                />
              </div>
              <button
                type="button"
                onClick={() => setBranchModalOpen(true)}
                className="btn-tactile inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{locale === 'vi' ? 'Thêm Chi Nhánh' : 'Add Branch'}</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[540px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-heritage-ivory/15 text-xs text-heritage-parchment whitespace-nowrap">
                  <th className="py-2.5 pr-3">Mã / Chi nhánh</th>
                  <th className="py-2.5 px-3">Khu vực</th>
                  <th className="py-2.5 px-3 text-right">Ghế thật</th>
                  <th className="py-2.5 px-3 text-right">HĐ đã thu</th>
                  <th className="py-2.5 pl-3 text-right">Thực thu hôm nay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-heritage-ivory/10">
                {branchMetrics.map(({ branch, revenue, paidBills, actualChairs }) => (
                  <tr key={branch.id} className="hover:bg-heritage-walnut/50">
                    <td className="py-2.5 pr-3">
                      <span className="font-mono text-xs text-heritage-brass mr-1.5">{branch.code}</span>
                      <span className="font-semibold text-heritage-ivory">{branch.shortName}</span>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-heritage-parchment whitespace-nowrap">{branch.cityName}</td>
                    <td className="py-2.5 px-3 text-right font-mono num-tabular whitespace-nowrap">{actualChairs}</td>
                    <td className="py-2.5 px-3 text-right font-mono num-tabular whitespace-nowrap">{paidBills}</td>
                    <td className="py-2.5 pl-3 text-right font-mono font-bold text-heritage-sage num-tabular whitespace-nowrap">
                      {formatVnd(revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 className="font-display text-lg font-bold text-heritage-ivory flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-heritage-brass" aria-hidden="true" />
              <span>{t(locale, 'hqTabCommissions')}</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-heritage-ivory/15 bg-heritage-ink p-1">
                {(['today', 'all'] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => setCommissionPeriod(period)}
                    className={`px-3 h-8 rounded-md text-xs font-semibold ${
                      commissionPeriod === period ? 'bg-heritage-brass text-heritage-ink' : 'text-heritage-parchment'
                    }`}
                  >
                    {period === 'today' ? t(locale, 'hqCommToday') : t(locale, 'hqCommAll')}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setStaffModalOpen(true)}
                className="btn-tactile inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>{locale === 'vi' ? 'Thêm Nhân Sự' : 'Add Staff'}</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-heritage-ivory/15 text-xs text-heritage-parchment">
                  <th className="py-2.5 pr-3">Nhân sự</th>
                  <th className="py-2.5 px-3">Vai trò</th>
                  <th className="py-2.5 px-3 text-right">Tỷ lệ %</th>
                  <th className="py-2.5 px-3 text-right">Hoa hồng</th>
                  <th className="py-2.5 px-3 text-right">Tip</th>
                  <th className="py-2.5 pl-3 text-right">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-heritage-ivory/10">
                {commissionSummary.map(({ staff: s, stats }) => (
                  <tr key={s.id} className="hover:bg-heritage-walnut/50">
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-heritage-ivory">{s.name}</p>
                      <p className="text-xs text-heritage-parchment">{s.titleVi}</p>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs text-heritage-brass">{s.role}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-heritage-parchment">
                      {s.commissionCutPct}/{s.commissionChemicalPct}/{s.commissionProductPct}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-heritage-sage num-tabular">
                      {formatVnd(stats.commission)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-heritage-brass num-tabular">
                      {formatVnd(stats.tips)}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        disabled={s.id === session.staffId}
                        onClick={() => void toggleStaffActive(s.id, session).then(onDataChanged)}
                        className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs font-semibold border disabled:opacity-40 ${
                          s.active
                            ? 'border-heritage-sage/40 bg-heritage-sageSoft text-heritage-ivory'
                            : 'border-heritage-oxblood bg-heritage-oxbloodSoft text-red-200'
                        }`}
                      >
                        {s.active ? <Unlock className="w-3 h-3" aria-hidden="true" /> : <Lock className="w-3 h-3" aria-hidden="true" />}
                        <span>{s.active ? 'Hoạt động' : 'Đã khóa'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Add Branch Modal */}
      <PortalModal open={branchModalOpen} title="Mở Chi Nhánh Mới Trong Hệ Thống" onClose={() => setBranchModalOpen(false)}>
        <form onSubmit={handleCreateBranch} className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <input type="text" required value={bCode} onChange={(e) => setBCode(e.target.value)} placeholder="Mã CN (VD: Q2, D7)" className="h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm font-mono text-heritage-ivory" />
            <select value={bCity} onChange={(e) => setBCity(e.target.value as CityKey)} className="h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory">
              <option value="hcm">TP. Hồ Chí Minh</option>
              <option value="hanoi">Hà Nội</option>
              <option value="bienhoa">Biên Hòa</option>
            </select>
          </div>
          <input type="text" required value={bName} onChange={(e) => setBName(e.target.value)} placeholder="Tên chi nhánh (VD: Quận 2 — Thảo Điền)" className="w-full h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory" />
          <input type="text" required value={bAddress} onChange={(e) => setBAddress(e.target.value)} placeholder="Địa chỉ chi tiết" className="w-full h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory" />
          <div className="grid grid-cols-2 gap-2.5">
            <input type="text" value={bPhone} onChange={(e) => setBPhone(e.target.value)} placeholder="Hotline chi nhánh" className="h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm font-mono text-heritage-ivory" />
            <input type="number" min={1} max={20} value={bChairs} onChange={(e) => setBChairs(e.target.value)} placeholder="Số ghế thật" className="h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm font-mono text-heritage-ivory" />
          </div>
          <button type="submit" className="btn-tactile w-full h-11 rounded-xl bg-heritage-brass text-heritage-ink text-sm font-bold">
            Tạo Chi Nhánh & Khởi Tạo Ghế
          </button>
        </form>
      </PortalModal>

      {/* Add Staff Modal */}
      <PortalModal open={staffModalOpen} title="Thêm Nhân Sự (Mã Hóa PIN PBKDF2)" onClose={() => setStaffModalOpen(false)}>
        <form onSubmit={handleCreateStaff} className="space-y-3">
          <input type="text" required value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Họ tên nhân sự" className="w-full h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory" />
          <div className="grid grid-cols-2 gap-2.5">
            <select value={sRole} onChange={(e) => setSRole(e.target.value as StaffRole)} className="h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory">
              <option value="stylist">Stylist (Thợ cắt)</option>
              <option value="color_perm_master">Chuyên gia Hóa chất</option>
              <option value="cashier">Thu Ngân</option>
              <option value="store_manager">Quản Lý Chi Nhánh</option>
              <option value="security">Bảo Vệ / Đón Khách</option>
            </select>
            <select value={sBranchId} onChange={(e) => setSBranchId(e.target.value)} className="h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory">
              {branches.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.shortName}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input type="text" value={sTitle} onChange={(e) => setSTitle(e.target.value)} placeholder="Chức danh hiển thị" className="h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory" />
            <input type="password" inputMode="numeric" required value={sPin} onChange={(e) => setSPin(e.target.value)} placeholder="Mã PIN 4–8 chữ số" className="h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm font-mono text-heritage-ivory" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input type="number" min={0} max={100} value={sCutPct} onChange={(e) => setSCutPct(e.target.value)} placeholder="% Cắt" className="h-10 px-2.5 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-xs font-mono text-heritage-ivory" />
            <input type="number" min={0} max={100} value={sChemPct} onChange={(e) => setSChemPct(e.target.value)} placeholder="% Hóa chất" className="h-10 px-2.5 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-xs font-mono text-heritage-ivory" />
            <input type="number" min={0} max={100} value={sProdPct} onChange={(e) => setSProdPct(e.target.value)} placeholder="% SP" className="h-10 px-2.5 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-xs font-mono text-heritage-ivory" />
          </div>
          <button type="submit" className="btn-tactile w-full h-11 rounded-xl bg-heritage-brass text-heritage-ink text-sm font-bold">
            Lưu Nhân Sự Mới
          </button>
        </form>
      </PortalModal>
    </section>
  );
};
