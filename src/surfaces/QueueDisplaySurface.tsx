import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Scissors, Users } from 'lucide-react';
import { Booking, Branch, ChairState, Locale, StaffAccount } from '../core/types';
import { getVnBusinessDate, getVnClockTime } from '../core/time';
import { t } from '../core/i18n';

interface QueueDisplaySurfaceProps {
  locale: Locale;
  branches: Branch[];
  chairs: ChairState[];
  bookings: Booking[];
  staff: StaffAccount[];
}

export const QueueDisplaySurface: React.FC<QueueDisplaySurfaceProps> = ({
  locale,
  branches,
  chairs,
  bookings,
  staff,
}) => {
  const [branchId, setBranchId] = useState(branches[0]?.id ?? 'b_q1');
  const [clockNow, setClockNow] = useState(() => getVnClockTime());
  const today = getVnBusinessDate();

  useEffect(() => {
    const id = window.setInterval(() => setClockNow(getVnClockTime()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const branch = branches.find((b) => b.id === branchId) ?? branches[0];
  const branchChairs = useMemo(
    () => chairs.filter((c) => c.branchId === branch?.id).sort((a, b) => a.chairNumber - b.chairNumber),
    [chairs, branch]
  );

  const nextQueue = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.branchId === branch?.id &&
            b.businessDate === today &&
            (b.status === 'confirmed' || b.status === 'checked_in')
        )
        .sort((a, b) => a.slotTime.localeCompare(b.slotTime)),
    [bookings, branch, today]
  );

  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s.name])), [staff]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-heritage-leather border border-heritage-brass/30 rounded-2xl p-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-heritage-brass">
            {t(locale, 'queueTitle')}
          </h1>
          <p className="text-sm text-heritage-parchment mt-1">
            {branch?.name} · {branch?.address}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="queue-branch-select" className="sr-only">
            Chọn chi nhánh hiển thị
          </label>
          <select
            id="queue-branch-select"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.shortName}
              </option>
            ))}
          </select>
          <span className="inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-heritage-ink border border-heritage-brass/40 font-mono text-lg font-bold text-heritage-ivory num-tabular">
            <Clock className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
            <span>{clockNow}</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-5">
          <h2 className="font-display text-lg font-bold text-heritage-ivory flex items-center gap-2 mb-4">
            <Scissors className="w-5 h-5 text-heritage-brass" aria-hidden="true" />
            <span>{t(locale, 'queueNowServing')}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {branchChairs.map((ch) => (
              <div
                key={ch.id}
                className={`p-4 rounded-xl border ${
                  ch.status === 'available'
                    ? 'bg-heritage-sageSoft border-heritage-sage/50'
                    : 'bg-heritage-ink border-heritage-brass/30'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-lg font-bold text-heritage-ivory">
                    GHẾ {String(ch.chairNumber).padStart(2, '0')}
                  </span>
                  <span className="text-xs font-semibold text-heritage-brass uppercase">
                    {ch.status === 'available'
                      ? t(locale, 'posChairAvailable')
                      : ch.status === 'chemical_processing'
                        ? t(locale, 'posChairChemical')
                        : t(locale, 'posChairServing')}
                  </span>
                </div>
                <p className="text-base font-bold text-heritage-ivory truncate">
                  {ch.clientName ?? 'Sẵn sàng mời khách'}
                </p>
                {ch.stylistId && (
                  <p className="text-xs text-heritage-parchment mt-0.5">
                    Thợ: {staffMap.get(ch.stylistId) ?? 'Barber'}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-5">
          <h2 className="font-display text-lg font-bold text-heritage-ivory flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-heritage-brass" aria-hidden="true" />
            <span>
              {t(locale, 'queueNextUp')} ({nextQueue.length})
            </span>
          </h2>
          {nextQueue.length === 0 ? (
            <p className="text-base text-heritage-sage py-8 text-center">
              {t(locale, 'queueEmptyWaiting')}
            </p>
          ) : (
            <ol className="space-y-2.5">
              {nextQueue.map((bk, idx) => (
                <li
                  key={bk.id}
                  className="p-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/10 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-heritage-brass text-heritage-ink font-mono font-bold text-sm inline-flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-base font-bold text-heritage-ivory truncate">{bk.customerName}</p>
                      <p className="font-mono text-xs text-heritage-brass">{bk.bookingCode}</p>
                    </div>
                  </div>
                  <span className="font-mono text-base font-bold text-heritage-ivory num-tabular shrink-0">
                    {bk.slotTime}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
};
