import React, { useMemo, useState } from 'react';
import { Scissors, Timer, Users } from 'lucide-react';
import { Booking, ChairState, Locale, StaffAccount } from '../../core/types';
import { t } from '../../core/i18n';

interface PosChairGridProps {
  locale: Locale;
  branchChairs: ChairState[];
  selectedChairId: string;
  waitingBookings: Booking[];
  staff: StaffAccount[];
  onSelectChair: (chairId: string) => void;
  onSeatBooking: (booking: Booking) => void;
}

export const PosChairGrid: React.FC<PosChairGridProps> = ({
  locale,
  branchChairs,
  selectedChairId,
  waitingBookings,
  staff,
  onSelectChair,
  onSeatBooking,
}) => {
  const [filter, setFilter] = useState<'all' | 'available' | 'active'>('all');

  const visibleChairs = useMemo(() => {
    if (filter === 'available') return branchChairs.filter((c) => c.status === 'available');
    if (filter === 'active') return branchChairs.filter((c) => c.status !== 'available');
    return branchChairs;
  }, [branchChairs, filter]);

  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s.name])), [staff]);

  return (
    <div className="space-y-4">
      <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
            <Scissors className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
            <span>{t(locale, 'posChairsTitle')}</span>
          </h2>
          <div className="inline-flex rounded-lg bg-heritage-ink border border-heritage-ivory/10 p-0.5 text-[11px]">
            {(
              [
                ['all', locale === 'vi' ? 'Tất cả' : 'All'],
                ['available', locale === 'vi' ? 'Trống' : 'Free'],
                ['active', locale === 'vi' ? 'Đang cắt' : 'Active'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`px-3 h-10 rounded-lg font-semibold ${
                  filter === k ? 'bg-heritage-brass text-heritage-ink' : 'text-heritage-parchment'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
          {visibleChairs.map((ch) => {
            const active = ch.id === selectedChairId;
            const statusColor =
              ch.status === 'available'
                ? 'border-heritage-ivory/12 bg-heritage-ink'
                : ch.status === 'chemical_processing'
                  ? 'border-amber-400/50 bg-amber-950/30'
                  : 'border-heritage-sage/50 bg-heritage-sageSoft/40';
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChair(ch.id)}
                className={`btn-tactile text-left p-3 rounded-xl border space-y-1 ${statusColor} ${
                  active ? 'ring-2 ring-heritage-brass' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-bold text-heritage-brass">
                    #{ch.chairNumber}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-heritage-parchment">
                    {ch.status === 'available'
                      ? t(locale, 'posChairAvailable')
                      : ch.status === 'chemical_processing'
                        ? t(locale, 'posChairChemical')
                        : t(locale, 'posChairServing')}
                  </span>
                </div>
                <p className="text-xs font-bold text-heritage-ivory truncate">
                  {ch.clientName || (locale === 'vi' ? 'Sẵn sàng đón khách' : 'Ready for guest')}
                </p>
                {ch.stylistId && (
                  <p className="text-[11px] text-heritage-parchment truncate">
                    {staffMap.get(ch.stylistId) ?? 'Barber'}
                  </p>
                )}
                {ch.chemicalEndsAtIso && (
                  <p className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300">
                    <Timer className="w-3 h-3" aria-hidden="true" />
                    <span>{new Date(ch.chemicalEndsAtIso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
            <Users className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
            <span>{t(locale, 'posQueueTitle')}</span>
          </h2>
          <span className="font-mono text-xs px-2 py-0.5 rounded bg-heritage-walnut text-heritage-brass">
            {waitingBookings.length}
          </span>
        </div>

        {waitingBookings.length === 0 ? (
          <p className="text-xs text-heritage-parchment py-2">
            {locale === 'vi' ? 'Chưa có khách đặt trước đang chờ tại chi nhánh.' : 'No waiting reservations.'}
          </p>
        ) : (
          <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {waitingBookings.map((bk) => (
              <li
                key={bk.id}
                className="p-3 rounded-xl bg-heritage-ink border border-heritage-ivory/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-heritage-brass">{bk.slotTime}</span>
                    <span className="text-xs font-bold text-heritage-ivory truncate">{bk.customerName}</span>
                  </div>
                  <p className="text-[11px] text-heritage-parchment truncate">{bk.serviceNameVi}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSeatBooking(bk)}
                  className="btn-tactile shrink-0 px-3.5 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover"
                >
                  {t(locale, 'posSeatOnChair')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
