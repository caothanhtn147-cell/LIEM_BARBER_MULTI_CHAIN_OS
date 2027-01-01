import React, { useEffect, useMemo, useState } from 'react';
import { Clock, RefreshCw, Scissors, Users } from 'lucide-react';
import { Booking, Branch, ChairState, Locale, StaffAccount } from '../core/types';
import { LiveQueueSnapshot, pollPublicQueueFromCloud } from '../core/cloudSync';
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
  const [cloudQueue, setCloudQueue] = useState<LiveQueueSnapshot | null>(null);
  const [syncing, setSyncing] = useState(false);
  const today = getVnBusinessDate();

  const branch = branches.find((b) => b.id === branchId) ?? branches[0];

  useEffect(() => {
    const id = window.setInterval(() => setClockNow(getVnClockTime()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!branch?.id) return;
    let active = true;
    let retryTimer: number | undefined;
    const pull = async (allowRetry = false) => {
      setSyncing(true);
      const snap = await pollPublicQueueFromCloud(branch.id);
      if (active) {
        if (snap.ok) {
          setCloudQueue(snap);
          setSyncing(false);
        } else if (allowRetry) {
          retryTimer = window.setTimeout(() => void pull(false), 1800);
        } else {
          setSyncing(false);
        }
      }
    };
    void pull(true);
    const timer = window.setInterval(() => void pull(false), 12_000);
    return () => {
      active = false;
      window.clearInterval(timer);
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, [branch?.id]);

  const branchChairs = useMemo(() => {
    if (cloudQueue?.ok && cloudQueue.chairs.length > 0) {
      return cloudQueue.chairs.map((c) => ({
        id: c.id,
        chairNumber: c.chairNumber,
        status: c.status,
        stylistId: c.stylistId,
        clientLabel: c.status === 'available' ? 'Sẵn sàng mời khách' : `Khách Ghế #${c.chairNumber}`,
      }));
    }
    return chairs
      .filter((c) => c.branchId === branch?.id)
      .sort((a, b) => a.chairNumber - b.chairNumber)
      .map((c) => ({
        id: c.id,
        chairNumber: c.chairNumber,
        status: c.status,
        stylistId: c.stylistId,
        clientLabel: c.clientName ?? 'Sẵn sàng mời khách',
      }));
  }, [cloudQueue, chairs, branch]);

  const nextQueue = useMemo(() => {
    if (cloudQueue?.ok) {
      return cloudQueue.bookings.map((b, idx) => ({
        id: `${b.queueTicket}_${idx}`,
        code: b.queueTicket,
        slotTime: b.slotTime,
        label: `Khách ${b.queueTicket}`,
      }));
    }
    return bookings
      .filter(
        (b) =>
          b.branchId === branch?.id &&
          b.businessDate === today &&
          (b.status === 'confirmed' || b.status === 'checked_in')
      )
      .sort((a, b) => a.slotTime.localeCompare(b.slotTime))
      .map((b) => ({
        id: b.id,
        code: b.bookingCode,
        slotTime: b.slotTime,
        label: b.customerName,
      }));
  }, [cloudQueue, bookings, branch, today]);

  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s.name])), [staff]);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-5 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-heritage-leather/95 border border-heritage-brass/30 rounded-2xl p-4 sm:p-5">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-3xl font-bold text-heritage-brass leading-tight">
            {t(locale, 'queueTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-heritage-parchment mt-1 truncate">
            {branch?.name} · {branch?.address}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <label htmlFor="queue-branch-select" className="sr-only">
            Chọn chi nhánh hiển thị
          </label>
          <select
            id="queue-branch-select"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="flex-1 md:flex-none min-w-[160px] h-11 pl-3 pr-9 truncate rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.shortName}
              </option>
            ))}
          </select>
          <span className="inline-flex items-center gap-2 px-3.5 h-11 rounded-xl bg-heritage-ink border border-heritage-brass/40 font-mono text-base sm:text-lg font-bold text-heritage-ivory num-tabular shrink-0">
            <Clock className="w-4 h-4 text-heritage-brass shrink-0" aria-hidden="true" />
            <span>{clockNow}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 h-11 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-xs font-mono text-heritage-sage shrink-0">
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{cloudQueue?.ok ? 'D1 LIVE' : syncing ? 'ĐANG ĐỒNG BỘ...' : 'LOCAL'}</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 sm:p-5">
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
                  {ch.clientLabel}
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

        <section className="lg:col-span-5 bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 sm:p-5">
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
                      <p className="text-base font-bold text-heritage-ivory truncate">{bk.label}</p>
                      <p className="font-mono text-xs text-heritage-brass">{bk.code}</p>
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
