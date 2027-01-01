import React, { useState } from 'react';
import { Award, Calendar, CheckCircle2, Clock, RefreshCw, Search, XCircle } from 'lucide-react';
import { Locale } from '../core/types';
import {
  PublicLookupResponse,
  cancelPublicBooking,
  lookupPublicBooking,
  reschedulePublicBooking,
} from '../core/cloudSync';
import { formatVnd, generateBookingSlots, getNextVnDates } from '../core/time';
import { PortalModal } from './PortalModal';

interface BookingLookupModalProps {
  open: boolean;
  locale: Locale;
  onClose: () => void;
  onChanged: () => void;
}

export const BookingLookupModal: React.FC<BookingLookupModalProps> = ({
  open,
  locale,
  onClose,
  onChanged,
}) => {
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [result, setResult] = useState<PublicLookupResponse | null>(null);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const nextDates = getNextVnDates(5);
  const allSlots = generateBookingSlots();
  const [newDate, setNewDate] = useState(nextDates[0] ?? '');
  const [newSlot, setNewSlot] = useState(allSlots[4] ?? '10:30');

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await lookupPublicBooking(code.trim().toUpperCase(), phone.trim());
      if (!res.ok || !res.booking) {
        setResult(null);
        setError(
          res.error === 'RATE_LIMITED'
            ? 'Bạn tra cứu quá nhiều lần, vui lòng thử lại sau 1 phút.'
            : 'Không tìm thấy lịch hẹn khớp cả Mã đặt lịch và Số điện thoại.'
        );
      } else {
        setResult(res);
        setNewDate(res.booking.businessDate);
        setNewSlot(res.booking.slotTime);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!result?.booking) return;
    setLoading(true);
    setError(null);
    try {
      const res = await cancelPublicBooking(result.booking.bookingCode, phone.trim());
      if (!res.ok) {
        setError('Không thể hủy lịch hẹn ở trạng thái hiện tại.');
      } else {
        setNotice('Đã hủy lịch hẹn thành công. Hẹn gặp lại quý khách lần sau.');
        setResult({ ...result, booking: { ...result.booking, status: 'cancelled' } });
        onChanged();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result?.booking) return;
    setLoading(true);
    setError(null);
    try {
      const res = await reschedulePublicBooking(result.booking.bookingCode, phone.trim(), newDate, newSlot);
      if (!res.ok) {
        setError(
          res.error === 'SLOT_FULL'
            ? 'Khung giờ mới đã kín ghế, vui lòng chọn giờ khác.'
            : res.error === 'PAST_TIME_SLOT'
              ? 'Vui lòng chọn khung giờ trong tương lai.'
              : 'Không thể đổi lịch lúc này.'
        );
      } else {
        setNotice(`Đã đổi lịch thành công sang ${newSlot} · ${newDate}.`);
        setResult({
          ...result,
          booking: { ...result.booking, businessDate: newDate, slotTime: newSlot },
        });
        setRescheduleOpen(false);
        onChanged();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <PortalModal
      open={open}
      title={locale === 'vi' ? 'Tra Cứu, Đổi Giờ & Hạng Thành Viên' : 'Manage Booking & Loyalty'}
      onClose={onClose}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <form onSubmit={handleLookup} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="lookup-code" className="block text-xs font-medium text-heritage-parchment mb-1">
                Mã đặt lịch (VD: LB-HCMQ1-...)
              </label>
              <input
                id="lookup-code"
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="LB-HCMQ1-XXXX"
                className="w-full h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm font-mono text-heritage-ivory"
              />
            </div>
            <div>
              <label htmlFor="lookup-phone" className="block text-xs font-medium text-heritage-parchment mb-1">
                Số điện thoại đã đặt
              </label>
              <input
                id="lookup-phone"
                type="tel"
                inputMode="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0909 123 456"
                className="w-full h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm font-mono text-heritage-ivory"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-tactile w-full h-11 rounded-xl bg-heritage-brass text-heritage-ink text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-heritage-brassHover disabled:opacity-50"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? 'Đang kiểm tra...' : 'Tra Cứu Lịch Hẹn'}</span>
          </button>
        </form>

        {error && (
          <p role="alert" className="text-xs text-red-200 bg-heritage-oxbloodSoft border border-heritage-oxblood rounded-xl px-3.5 py-2.5">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-xs text-heritage-ivory bg-heritage-sageSoft border border-heritage-sage/40 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-heritage-sage shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </p>
        )}

        {result?.booking && (
          <div className="rounded-2xl bg-heritage-ink border border-heritage-brass/30 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-heritage-ivory/10">
              <div>
                <p className="font-mono text-sm font-bold text-heritage-brass">{result.booking.bookingCode}</p>
                <p className="text-sm font-bold text-heritage-ivory">{result.booking.customerName}</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-heritage-walnut border border-heritage-brass/30 font-mono text-xs font-bold text-heritage-ivory uppercase">
                {result.booking.status}
              </span>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-heritage-parchment">Chi nhánh</dt>
                <dd className="font-semibold text-heritage-ivory">{result.booking.branchName}</dd>
              </div>
              <div>
                <dt className="text-heritage-parchment">Lịch cắt</dt>
                <dd className="font-mono font-bold text-heritage-brass">
                  {result.booking.slotTime} · {result.booking.businessDate}
                </dd>
              </div>
              <div>
                <dt className="text-heritage-parchment">Dịch vụ</dt>
                <dd className="font-semibold text-heritage-ivory">{result.booking.serviceNameVi}</dd>
              </div>
              <div>
                <dt className="text-heritage-parchment">Tạm tính</dt>
                <dd className="font-mono font-bold text-heritage-ivory">
                  {formatVnd(Math.max(0, result.booking.servicePrice - result.booking.discountAmount))}
                </dd>
              </div>
            </dl>

            {result.loyalty && (
              <div className="p-3 rounded-xl bg-heritage-leather border border-heritage-brass/25 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-heritage-brass shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-heritage-ivory">Hạng {result.loyalty.tier}</p>
                    <p className="text-heritage-parchment">
                      {result.loyalty.visitsCount} lượt cắt đã hoàn thành
                      {result.loyalty.nextTierRemainingVisits > 0
                        ? ` · còn ${result.loyalty.nextTierRemainingVisits} lượt lên hạng`
                        : ' · Đặc quyền tối đa'}
                    </p>
                  </div>
                </div>
                <span className="font-mono font-bold text-heritage-brass shrink-0">
                  {formatVnd(result.loyalty.totalSpentVnd)}
                </span>
              </div>
            )}

            {(result.booking.status === 'confirmed' || result.booking.status === 'checked_in') && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRescheduleOpen((v) => !v)}
                    className="btn-tactile h-11 rounded-xl border border-heritage-brass/40 bg-heritage-walnut text-heritage-brass text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Đổi Giờ Cắt</span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleCancel()}
                    className="btn-tactile h-11 rounded-xl border border-heritage-oxblood bg-heritage-oxbloodSoft text-red-200 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hủy Lịch Hẹn</span>
                  </button>
                </div>

                {rescheduleOpen && (
                  <form onSubmit={handleReschedule} className="p-3 rounded-xl bg-heritage-leather border border-heritage-ivory/10 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-heritage-parchment mb-1 flex items-center gap-1">
                          <Calendar className="w-3 h-3" aria-hidden="true" /> Ngày mới
                        </label>
                        <select
                          value={newDate}
                          onChange={(e) => setNewDate(e.target.value)}
                          className="w-full h-10 px-2.5 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-xs font-mono text-heritage-ivory"
                        >
                          {nextDates.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-heritage-parchment mb-1 flex items-center gap-1">
                          <Clock className="w-3 h-3" aria-hidden="true" /> Giờ mới
                        </label>
                        <select
                          value={newSlot}
                          onChange={(e) => setNewSlot(e.target.value)}
                          className="w-full h-10 px-2.5 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-xs font-mono text-heritage-ivory"
                        >
                          {allSlots.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="btn-tactile w-full h-10 rounded-xl bg-heritage-brass text-heritage-ink text-xs font-bold"
                    >
                      Xác Nhận Đổi Lịch
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </PortalModal>
  );
};
