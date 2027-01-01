import React, { useMemo, useState } from 'react';
import { Building2, Database, Sliders, Users } from 'lucide-react';
import {
  Announcement,
  ArtShowcaseItem,
  AuditEvent,
  AuthSession,
  Booking,
  Branch,
  CashShift,
  ChairState,
  CommissionRecord,
  FeedbackItem,
  HallOfFameState,
  Locale,
  ModuleSettings,
  PosTicket,
  StaffAccount,
  TaxpayerEntity,
} from '../core/types';
import { formatVnd, getVnBusinessDate } from '../core/time';
import { t } from '../core/i18n';
import { HqBranchStaffTab } from './hq/HqBranchStaffTab';
import { HqBrandModulesTab } from './hq/HqBrandModulesTab';
import { HqDataAuditTab } from './hq/HqDataAuditTab';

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
  shifts: CashShift[];
  announcements: Announcement[];
  feedbacks: FeedbackItem[];
  artShowcase: ArtShowcaseItem[];
  hallOfFame: HallOfFameState;
  modules: ModuleSettings;
  onDataChanged: () => void;
}

type HqSection = 'branches' | 'staff' | 'brand' | 'data';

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
  shifts,
  announcements,
  feedbacks,
  artShowcase,
  hallOfFame,
  modules,
  onDataChanged,
}) => {
  const [section, setSection] = useState<HqSection>('branches');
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
  const openShiftsCount = useMemo(() => shifts.filter((s) => s.status === 'open').length, [shifts]);
  const openFeedbacksCount = useMemo(() => feedbacks.filter((f) => f.status === 'open').length, [feedbacks]);

  const navItems: Array<{ id: HqSection; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'branches', label: locale === 'vi' ? `Chi nhánh (${branches.length})` : `Branches (${branches.length})`, icon: <Building2 className="w-4 h-4" aria-hidden="true" /> },
    { id: 'staff', label: t(locale, 'hqTabCommissions'), icon: <Users className="w-4 h-4" aria-hidden="true" /> },
    { id: 'brand', label: locale === 'vi' ? 'Thương hiệu & Mô-đun' : 'Brand & Modules', icon: <Sliders className="w-4 h-4" aria-hidden="true" />, badge: openFeedbacksCount || undefined },
    { id: 'data', label: locale === 'vi' ? 'Sao lưu, QR & Kiểm toán' : 'Backup, QR & Audit', icon: <Database className="w-4 h-4" aria-hidden="true" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        {/* Mobile Horizontal Tab Bar (< lg) */}
        <div className="lg:hidden space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <h1 className="font-display text-base font-bold text-heritage-ivory">{t(locale, 'hqTitle')}</h1>
            <span className="text-xs text-heritage-parchment font-mono">{today} · {openShiftsCount} ca mở</span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {navItems.map((tab) => {
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id)}
                  className={`btn-tactile shrink-0 inline-flex items-center gap-1.5 px-3.5 h-11 rounded-xl text-xs font-semibold whitespace-nowrap ${
                    active ? 'bg-heritage-brass text-heritage-ink' : 'bg-heritage-leather border border-heritage-ivory/12 text-heritage-parchment'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.badge ? (
                    <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${active ? 'bg-heritage-ink text-heritage-brass' : 'bg-heritage-brass text-heritage-ink'}`}>
                      {tab.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Sidebar (lg+) */}
        <aside className="hidden lg:block lg:col-span-3 bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-3 space-y-1 sticky top-20">
          <div className="px-3 py-2 border-b border-heritage-ivory/10 mb-2">
            <h1 className="font-display text-base font-bold text-heritage-ivory">{t(locale, 'hqTitle')}</h1>
            <p className="text-xs text-heritage-parchment font-mono">
              UTC+7 · {today} · {openShiftsCount} ca két mở
            </p>
          </div>
          {navItems.map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`btn-tactile w-full flex items-center justify-between gap-2 px-3 h-11 rounded-xl text-sm font-semibold text-left ${
                  active ? 'bg-heritage-brass text-heritage-ink' : 'text-heritage-parchment hover:text-heritage-ivory hover:bg-heritage-walnut'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  {tab.icon}
                  <span className="truncate">{tab.label}</span>
                </span>
                {tab.badge ? (
                  <span className={`px-1.5 py-0.5 rounded-md font-mono text-[11px] font-bold ${active ? 'bg-heritage-ink text-heritage-brass' : 'bg-heritage-brass text-heritage-ink'}`}>
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-9 space-y-4 min-w-0">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            <div className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-3 sm:p-4">
              <p className="text-xs text-heritage-parchment">{t(locale, 'hqTotalRev')}</p>
              <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-heritage-brass num-tabular">{formatVnd(totalTodayRevenue)}</p>
            </div>
            <div className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-3 sm:p-4">
              <p className="text-xs text-heritage-parchment">{t(locale, 'hqPaidCount')}</p>
              <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-heritage-ivory num-tabular">{todayPaidTickets.length}</p>
            </div>
            <div className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-3 sm:p-4">
              <p className="text-xs text-heritage-parchment">{t(locale, 'hqTotalChairs')}</p>
              <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-heritage-sage num-tabular">{chairs.length}</p>
            </div>
            <div className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-3 sm:p-4">
              <p className="text-xs text-heritage-parchment">{t(locale, 'hqBookingsToday')}</p>
              <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold text-heritage-ivory num-tabular">{todayBookingsCount}</p>
            </div>
          </div>

          {(section === 'branches' || section === 'staff') && (
            <HqBranchStaffTab
              mode={section}
              locale={locale}
              session={session}
              today={today}
              branches={branches}
              staff={staff}
              chairs={chairs}
              todayPaidTickets={todayPaidTickets}
              commissions={commissions}
              onDataChanged={onDataChanged}
            />
          )}

          {section === 'brand' && (
            <HqBrandModulesTab
              locale={locale}
              session={session}
              modules={modules}
              hallOfFame={hallOfFame}
              artShowcase={artShowcase}
              announcements={announcements}
              feedbacks={feedbacks}
              onDataChanged={onDataChanged}
            />
          )}

          {section === 'data' && (
            <HqDataAuditTab
              locale={locale}
              session={session}
              today={today}
              branches={branches}
              taxpayers={taxpayers}
              auditEvents={auditEvents}
              onDataChanged={onDataChanged}
            />
          )}
        </div>
      </div>
    </div>
  );
};
