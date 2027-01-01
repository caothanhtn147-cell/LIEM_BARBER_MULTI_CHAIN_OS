import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  RotateCcw,
  Scissors,
  Search,
  Ticket,
  User,
} from 'lucide-react';
import {
  ArtShowcaseItem,
  Booking,
  Branch,
  CityKey,
  HallOfFameState,
  Locale,
  ModuleSettings,
  ServiceItem,
  StaffAccount,
} from '../core/types';
import { BRAND_PROFILE, BRANCH_AMENITIES_DEFAULT, CANONICAL_ORIGIN } from '../core/seedData';
import {
  createBookingTransactional,
  loadLastRebookPreset,
  saveLastRebookPreset,
} from '../core/db';
import { formatVnd, generateBookingSlots, getNextVnDates, getVnBusinessDate, getVnClockTime } from '../core/time';
import { t } from '../core/i18n';
import { tactileAudio } from '../core/audio';
import { DailyFortuneCard3D } from '../components/DailyFortuneCard3D';
import { ExploreHeritageTab } from './booking/ExploreHeritageTab';

interface BookingSurfaceProps {
  locale: Locale;
  branches: Branch[];
  services: ServiceItem[];
  staff: StaffAccount[];
  bookings: Booking[];
  artShowcase: ArtShowcaseItem[];
  hallOfFame: HallOfFameState;
  modules: ModuleSettings;
  initialBranchId?: string;
  onOpenFeedback: () => void;
  onDataChanged: () => void;
}

const DAILY_VOUCHER_CODE = 'LIEM20K';
const DAILY_VOUCHER_VALUE = 20000;

export const BookingSurface: React.FC<BookingSurfaceProps> = ({
  locale,
  branches,
  services,
  staff,
  bookings,
  artShowcase,
  hallOfFame,
  modules,
  initialBranchId,
  onOpenFeedback,
  onDataChanged,
}) => {
  const [surfaceTab, setSurfaceTab] = useState<'book' | 'explore'>('book');
  const [serviceCatFilter, setServiceCatFilter] = useState<'all' | 'haircut' | 'chemical' | 'warranty'>('all');
  const [branchQuery, setBranchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState<'all' | CityKey>('all');

  const bookableServices = useMemo(() => services.filter((s) => s.category !== 'retail'), [services]);
  const visibleServices = useMemo(() => {
    if (serviceCatFilter === 'all') return bookableServices;
    if (serviceCatFilter === 'haircut') return bookableServices.filter((s) => s.category === 'haircut' || s.category === 'spa');
    return bookableServices.filter((s) => s.category === serviceCatFilter);
  }, [bookableServices, serviceCatFilter]);

  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    initialBranchId && branches.some((b) => b.id === initialBranchId)
      ? initialBranchId
      : branches[0]?.id ?? 'b_q1'
  );
  const [selectedServiceId, setSelectedServiceId] = useState<string>(bookableServices[0]?.id ?? 'srv_signature');

  const nextDates = useMemo(() => getNextVnDates(5), []);
  const allSlots = useMemo(() => generateBookingSlots(), []);
  const vnToday = getVnBusinessDate();
  const vnNowHm = getVnClockTime();
  const isSlotPast = (dateStr: string, slot: string): boolean =>
    dateStr < vnToday || (dateStr === vnToday && slot <= vnNowHm);

  const firstOpenDate = useMemo(() => {
    const todayHasOpen = allSlots.some((s) => !isSlotPast(nextDates[0] ?? vnToday, s));
    return todayHasOpen ? (nextDates[0] ?? vnToday) : (nextDates[1] ?? nextDates[0] ?? vnToday);
  }, [allSlots, nextDates, vnToday, vnNowHm]);

  const [selectedDate, setSelectedDate] = useState<string>(firstOpenDate);
  const [selectedSlot, setSelectedSlot] = useState<string>(() => allSlots.find((s) => !isSlotPast(firstOpenDate, s)) ?? '09:00');
  const [preferredStylistId, setPreferredStylistId] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [note, setNote] = useState('');
  const [voucherApplied, setVoucherApplied] = useState(false);
  const [consentProfile, setConsentProfile] = useState(false);
  const [consentGallery, setConsentGallery] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [manualCopyUrl, setManualCopyUrl] = useState<string | null>(null);

  const rebookPreset = useMemo(() => loadLastRebookPreset(), [confirmedBooking]);

  useEffect(() => {
    if (isSlotPast(selectedDate, selectedSlot)) {
      const nextValid = allSlots.find((s) => !isSlotPast(selectedDate, s));
      if (nextValid) setSelectedSlot(nextValid);
    }
  }, [selectedDate, selectedSlot, allSlots]);

  useEffect(() => {
    if (initialBranchId && branches.some((b) => b.id === initialBranchId)) {
      setSelectedBranchId(initialBranchId);
    }
  }, [initialBranchId, branches]);

  const filteredBranches = useMemo(() => {
    const q = branchQuery.trim().toLowerCase();
    return branches.filter((b) => {
      if (cityFilter !== 'all' && b.city !== cityFilter) return false;
      if (!q) return true;
      return b.name.toLowerCase().includes(q) || b.address.toLowerCase().includes(q) || b.shortName.toLowerCase().includes(q);
    });
  }, [branches, cityFilter, branchQuery]);

  const selectedBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) ?? filteredBranches[0] ?? branches[0],
    [branches, filteredBranches, selectedBranchId]
  );

  const selectedService = useMemo(
    () => bookableServices.find((s) => s.id === selectedServiceId) ?? bookableServices[0],
    [bookableServices, selectedServiceId]
  );

  const branchStylists = useMemo(
    () =>
      staff.filter(
        (s) =>
          s.active &&
          s.branchId === selectedBranch?.id &&
          (s.role === 'stylist' || s.role === 'color_perm_master' || s.role === 'store_manager')
      ),
    [staff, selectedBranch]
  );

  const slotOccupancy = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bookings) {
      if (b.branchId === selectedBranch?.id && b.businessDate === selectedDate && b.status !== 'cancelled' && b.status !== 'no_show') {
        map.set(b.slotTime, (map.get(b.slotTime) ?? 0) + 1);
      }
    }
    return map;
  }, [bookings, selectedBranch, selectedDate]);

  const slotGroups = useMemo(
    () => [
      { id: 'morning', label: locale === 'vi' ? 'Sáng (08:30 – 11:30)' : 'Morning', slots: allSlots.filter((s) => s < '12:00') },
      { id: 'afternoon', label: locale === 'vi' ? 'Chiều (12:00 – 17:30)' : 'Afternoon', slots: allSlots.filter((s) => s >= '12:00' && s < '18:00') },
      { id: 'evening', label: locale === 'vi' ? 'Tối (18:00 – 20:00)' : 'Evening', slots: allSlots.filter((s) => s >= '18:00') },
    ],
    [allSlots, locale]
  );

  const rawPrice = selectedService?.price ?? 0;
  const discountAmount = voucherApplied && rawPrice > 0 ? Math.min(DAILY_VOUCHER_VALUE, rawPrice) : 0;
  const finalEstimate = Math.max(0, rawPrice - discountAmount);

  const applyOneTapRebook = () => {
    if (!rebookPreset) return;
    if (branches.some((b) => b.id === rebookPreset.branchId)) setSelectedBranchId(rebookPreset.branchId);
    if (bookableServices.some((s) => s.id === rebookPreset.serviceId)) setSelectedServiceId(rebookPreset.serviceId);
    if (rebookPreset.preferredStylistId) setPreferredStylistId(rebookPreset.preferredStylistId);
    setCustomerName(rebookPreset.customerName);
    setCustomerPhone(rebookPreset.customerPhone);
    tactileAudio.playSuccess();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!customerName.trim()) { setErrorMsg(t(locale, 'errName')); return; }
    const cleanPhone = customerPhone.replace(/[\s.-]/g, '');
    if (!/^0\d{8,10}$/.test(cleanPhone)) { setErrorMsg(t(locale, 'errPhone')); return; }
    if (!consentProfile) { setErrorMsg(t(locale, 'errConsent')); return; }
    if (!selectedBranch || !selectedService) return;

    setSubmitting(true);
    try {
      const created = await createBookingTransactional({
        branchId: selectedBranch.id,
        businessDate: selectedDate,
        slotTime: selectedSlot,
        serviceId: selectedService.id,
        preferredStylistId: preferredStylistId || null,
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        note,
        voucherCode: discountAmount > 0 ? DAILY_VOUCHER_CODE : null,
        discountAmount,
        consentServiceProfile: consentProfile,
        consentPublicGallery: consentGallery,
        source: 'web_booking',
      });
      saveLastRebookPreset({
        branchId: selectedBranch.id,
        serviceId: selectedService.id,
        preferredStylistId: preferredStylistId || null,
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        note: note.trim(),
      });
      tactileAudio.playSuccess();
      setConfirmedBooking(created);
      onDataChanged();
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'SLOT_FULL') setErrorMsg(t(locale, 'errSlotFull'));
      else if (code === 'SLOT_STYLIST_TAKEN') setErrorMsg(t(locale, 'errStylistTaken'));
      else if (code === 'PAST_TIME_SLOT') setErrorMsg(t(locale, 'errPastSlot'));
      else if (code === 'PDPL_CONSENT_REQUIRED') setErrorMsg(t(locale, 'errConsent'));
      else if (code === 'INVALID_PHONE') setErrorMsg(t(locale, 'errPhone'));
      else setErrorMsg(code || 'Không thể đặt lịch lúc này.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyBranchLink = async (branchId: string) => {
    const shareUrl = `${CANONICAL_ORIGIN}/book?branch=${encodeURIComponent(branchId)}`;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareUrl);
        setLinkCopied(true);
        setManualCopyUrl(null);
        window.setTimeout(() => setLinkCopied(false), 2000);
      } else {
        setManualCopyUrl(shareUrl);
      }
    } catch {
      setManualCopyUrl(shareUrl);
    }
  };

  const branchAmenities = selectedBranch?.amenities?.length ? selectedBranch.amenities : BRANCH_AMENITIES_DEFAULT;

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 pt-4 pb-28 sm:pb-12">
      {/* Compact Hero + 2-Tab Customer Navigation */}
      <section className="mb-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-heritage-ivory leading-tight">
              {t(locale, 'bookHeroTitle')}
            </h1>
            <p className="mt-1 text-sm sm:text-base text-heritage-parchment max-w-2xl">
              {t(locale, 'bookHeroSub')}
            </p>
          </div>
          {selectedBranch && surfaceTab === 'book' && (
            <a
              href={selectedBranch.googleMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-tactile inline-flex items-center gap-1.5 self-start sm:self-auto px-3 h-10 rounded-xl border border-heritage-brass/30 bg-heritage-leather/95 text-xs font-semibold text-heritage-brass hover:bg-heritage-walnut shrink-0"
            >
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>{t(locale, 'openMap')}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </div>

        {/* 2 Clear Tabs: Fast Booking vs Explore & Heritage */}
        <div className="inline-flex rounded-xl bg-heritage-leather/95 border border-heritage-ivory/12 p-1 gap-1">
          <button
            type="button"
            onClick={() => setSurfaceTab('book')}
            className={`btn-tactile inline-flex items-center gap-2 px-4 h-10 rounded-lg text-xs sm:text-sm font-bold ${
              surfaceTab === 'book' ? 'bg-heritage-brass text-heritage-ink' : 'text-heritage-parchment hover:text-heritage-ivory'
            }`}
          >
            <Calendar className="w-4 h-4" aria-hidden="true" />
            <span>{locale === 'vi' ? 'Đặt Lịch Nhanh (30s)' : 'Quick Booking'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSurfaceTab('explore')}
            className={`btn-tactile inline-flex items-center gap-2 px-4 h-10 rounded-lg text-xs sm:text-sm font-bold ${
              surfaceTab === 'explore' ? 'bg-heritage-brass text-heritage-ink' : 'text-heritage-parchment hover:text-heritage-ivory'
            }`}
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>{locale === 'vi' ? 'Khám Phá, Lookbook & Di Sản' : 'Explore & Heritage'}</span>
          </button>
        </div>
      </section>

      {surfaceTab === 'explore' ? (
        <ExploreHeritageTab
          locale={locale}
          artShowcase={artShowcase}
          hallOfFame={hallOfFame}
          modules={modules}
          onBookStyle={(serviceId) => {
            if (serviceId && bookableServices.some((s) => s.id === serviceId)) {
              setSelectedServiceId(serviceId);
            }
            setSurfaceTab('book');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : confirmedBooking && selectedBranch ? (
        <section aria-live="polite" className="mb-8 bg-heritage-leather/95 border border-heritage-brass/40 rounded-2xl p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-dashed border-heritage-brass/30">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-heritage-brass text-heritage-ink flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-heritage-ivory">{t(locale, 'ticketTitle')}</h2>
                <p className="font-mono text-sm font-semibold text-heritage-brass">{confirmedBooking.bookingCode}</p>
              </div>
            </div>
            <span className="heritage-stamp inline-flex items-center px-3 py-1 rounded-md border-2 border-heritage-brass text-xs font-bold tracking-wider text-heritage-brass">
              {t(locale, 'ticketStamp')}
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-4 text-sm">
            <div>
              <dt className="text-xs text-heritage-parchment">{t(locale, 'stepBranch')}</dt>
              <dd className="font-semibold text-heritage-ivory">{selectedBranch.name}</dd>
              <dd className="text-xs text-heritage-parchment">{selectedBranch.address}</dd>
            </div>
            <div>
              <dt className="text-xs text-heritage-parchment">{t(locale, 'stepSchedule')}</dt>
              <dd className="font-mono font-semibold text-heritage-brass num-tabular">
                {confirmedBooking.slotTime} · {confirmedBooking.businessDate}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-heritage-parchment">{t(locale, 'stepService')}</dt>
              <dd className="font-semibold text-heritage-ivory">{confirmedBooking.serviceNameVi}</dd>
            </div>
            <div>
              <dt className="text-xs text-heritage-parchment">{t(locale, 'totalEstimate')}</dt>
              <dd className="font-mono font-bold text-base text-heritage-ivory num-tabular">
                {formatVnd(Math.max(0, confirmedBooking.servicePrice - confirmedBooking.discountAmount))}
                {confirmedBooking.voucherCode && <span className="ml-2 text-xs text-heritage-sage">({confirmedBooking.voucherCode})</span>}
              </dd>
            </div>
          </dl>

          {manualCopyUrl && (
            <div className="mb-3 p-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15">
              <label htmlFor="manual-share-url" className="block text-xs text-heritage-parchment mb-1">Sao chép thủ công:</label>
              <input id="manual-share-url" type="text" readOnly value={manualCopyUrl} onFocus={(e) => e.currentTarget.select()} className="w-full h-10 px-2.5 rounded-lg bg-heritage-walnut text-xs font-mono text-heritage-ivory" />
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button type="button" onClick={() => void handleCopyBranchLink(selectedBranch.id)} className="btn-tactile inline-flex items-center gap-2 px-4 h-11 rounded-xl border border-heritage-ivory/20 bg-heritage-walnut text-sm font-semibold text-heritage-ivory hover:border-heritage-brass">
              {linkCopied ? <Check className="w-4 h-4 text-heritage-sage" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              <span>{linkCopied ? t(locale, 'ticketCopied') : t(locale, 'ticketCopyLink')}</span>
            </button>
            <button type="button" onClick={() => { setConfirmedBooking(null); setCustomerName(''); setCustomerPhone(''); setNote(''); }} className="btn-tactile inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-sm font-bold hover:bg-heritage-brassHover">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>{t(locale, 'ticketNewBooking')}</span>
            </button>
          </div>
        </section>
      ) : (
        <form id="liem-booking-form" onSubmit={handleSubmit} className="space-y-5">
          {/* Squire-inspired One-Tap Rebook Banner */}
          {rebookPreset && (
            <div className="bg-heritage-walnut/90 border border-heritage-brass/40 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <RotateCcw className="w-4 h-4 text-heritage-brass shrink-0" aria-hidden="true" />
                <p className="text-xs sm:text-sm text-heritage-ivory truncate">
                  {locale === 'vi'
                    ? `Đặt nhanh lại như lần trước cho ${rebookPreset.customerName}?`
                    : `One-tap rebook for ${rebookPreset.customerName}?`}
                </p>
              </div>
              <button
                type="button"
                onClick={applyOneTapRebook}
                className="btn-tactile px-3.5 h-9 rounded-lg bg-heritage-brass text-heritage-ink text-xs font-bold shrink-0"
              >
                {locale === 'vi' ? 'Điền Nhanh 1 Chạm' : 'One-Tap Fill'}
              </button>
            </div>
          )}

          {/* Step 1: Branch + Search + Amenities */}
          <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-heritage-ivory flex items-center gap-2">
                <MapPin className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
                <span>{t(locale, 'stepBranch')}</span>
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {([['all', t(locale, 'cityAll')], ['hcm', t(locale, 'cityHcm')], ['hanoi', t(locale, 'cityHanoi')], ['bienhoa', t(locale, 'cityBienHoa')]] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setCityFilter(key);
                      const first = key === 'all' ? branches[0] : branches.find((b) => b.city === key);
                      if (first) setSelectedBranchId(first.id);
                      setPreferredStylistId('');
                    }}
                    className={`btn-tactile px-3 h-9 rounded-lg text-xs font-semibold ${
                      cityFilter === key ? 'bg-heritage-brass text-heritage-ink' : 'bg-heritage-ink border border-heritage-ivory/15 text-heritage-parchment hover:text-heritage-ivory'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-heritage-parchment absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <label htmlFor="booking-branch-search" className="sr-only">Tìm nhanh chi nhánh</label>
                <input
                  id="booking-branch-search"
                  type="search"
                  value={branchQuery}
                  onChange={(e) => setBranchQuery(e.target.value)}
                  placeholder={locale === 'vi' ? 'Tìm quận / tên đường...' : 'Search district / street...'}
                  className="w-full h-12 pl-9 pr-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="booking-branch-select" className="sr-only">{t(locale, 'stepBranch')}</label>
                <select
                  id="booking-branch-select"
                  value={selectedBranch?.id ?? ''}
                  onChange={(e) => { setSelectedBranchId(e.target.value); setPreferredStylistId(''); }}
                  className="w-full h-12 px-3.5 rounded-xl bg-heritage-ink border border-heritage-brass/30 text-heritage-ivory text-base font-medium"
                >
                  {filteredBranches.map((b) => (
                    <option key={b.id} value={b.id}>{b.shortName} — {b.address}</option>
                  ))}
                </select>
              </div>
            </div>

            {selectedBranch && (
              <div className="space-y-2 pt-1">
                <p className="text-xs text-heritage-parchment flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>{selectedBranch.address}</span>
                  <span className="num-tabular">{selectedBranch.openingHours} · {selectedBranch.chairsCount} {t(locale, 'chairsLabel')}</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {branchAmenities.map((am) => (
                    <span key={am} className="px-2.5 py-0.5 rounded-md bg-heritage-ink border border-heritage-ivory/10 text-[11px] text-heritage-parchment">
                      {am}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Step 2: Services with Category Filter + Quick Lookbook Link */}
          <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-heritage-ivory flex items-center gap-2">
                <Scissors className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
                <span>{t(locale, 'stepService')}</span>
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                {([['all', locale === 'vi' ? 'Tất cả' : 'All'], ['haircut', locale === 'vi' ? 'Cắt & Cạo' : 'Cuts'], ['chemical', locale === 'vi' ? 'Uốn / Nhuộm' : 'Chemical'], ['warranty', locale === 'vi' ? 'Bảo hành 0đ' : 'Warranty']] as const).map(([cat, label]) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setServiceCatFilter(cat)}
                    className={`px-2.5 h-8 rounded-lg text-xs font-semibold ${
                      serviceCatFilter === cat ? 'bg-heritage-brass text-heritage-ink' : 'bg-heritage-ink border border-heritage-ivory/10 text-heritage-parchment'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                {modules.enableLookbook && (
                  <button
                    type="button"
                    onClick={() => setSurfaceTab('explore')}
                    className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-heritage-brass/40 text-xs font-semibold text-heritage-brass hover:bg-heritage-walnut"
                  >
                    <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{locale === 'vi' ? 'Xem mẫu tóc' : 'Lookbook'}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {visibleServices.map((srv) => {
                const active = srv.id === selectedServiceId;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => { setSelectedServiceId(srv.id); tactileAudio.playTick(); }}
                    aria-pressed={active}
                    className={`btn-tactile text-left p-3.5 rounded-xl border flex flex-col justify-between gap-2 ${
                      active ? 'bg-heritage-walnut border-heritage-brass' : 'bg-heritage-ink border-heritage-ivory/10 hover:border-heritage-brass/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-sm text-heritage-ivory leading-snug">{locale === 'vi' ? srv.nameVi : srv.nameEn}</span>
                      {srv.category === 'warranty' ? (
                        <span className="shrink-0 px-2 py-0.5 rounded bg-heritage-sageSoft text-heritage-ivory text-xs font-semibold">{t(locale, 'warrantyBadge')}</span>
                      ) : srv.popular ? (
                        <span className="shrink-0 px-2 py-0.5 rounded bg-heritage-brass/20 text-heritage-brass text-xs font-semibold">{t(locale, 'popularBadge')}</span>
                      ) : null}
                    </div>
                    <p className="text-xs text-heritage-parchment line-clamp-2">{locale === 'vi' ? srv.descriptionVi : srv.descriptionEn}</p>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-heritage-ivory/10">
                      <span className="text-heritage-parchment num-tabular">{srv.durationMin} {t(locale, 'durationMin')}</span>
                      <span className="font-mono font-bold text-sm text-heritage-brass num-tabular">{formatVnd(srv.price)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3: Schedule Grouped Morning / Afternoon / Evening */}
          <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 sm:p-5 space-y-3.5">
            <h2 className="font-display text-lg font-bold text-heritage-ivory flex items-center gap-2">
              <Clock className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
              <span>{t(locale, 'stepSchedule')}</span>
            </h2>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {nextDates.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  className={`btn-tactile shrink-0 px-3.5 h-11 rounded-xl border text-xs font-mono font-semibold num-tabular ${
                    d === selectedDate ? 'bg-heritage-brass text-heritage-ink border-heritage-brass' : 'bg-heritage-ink text-heritage-ivory border-heritage-ivory/15 hover:border-heritage-brass/40'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {slotGroups.map((grp) => (
                <div key={grp.id}>
                  <p className="text-xs font-semibold text-heritage-parchment mb-1.5">{grp.label}</p>
                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                    {grp.slots.map((slot) => {
                      const used = slotOccupancy.get(slot) ?? 0;
                      const past = isSlotPast(selectedDate, slot);
                      const full = selectedBranch ? used >= selectedBranch.chairsCount : false;
                      const disabled = past || full;
                      const active = selectedSlot === slot && !disabled;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={disabled}
                          onClick={() => setSelectedSlot(slot)}
                          className={`btn-tactile h-10 rounded-xl border text-xs font-mono font-semibold num-tabular ${
                            disabled
                              ? 'bg-heritage-ink/50 border-heritage-ivory/5 text-heritage-muted line-through cursor-not-allowed'
                              : active
                                ? 'bg-heritage-brass text-heritage-ink border-heritage-brass'
                                : 'bg-heritage-ink text-heritage-ivory border-heritage-ivory/15 hover:border-heritage-brass/40'
                          }`}
                        >
                          {full ? t(locale, 'slotFullLabel') : past ? t(locale, 'slotPassedLabel') : slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label htmlFor="booking-stylist-select" className="block text-sm font-medium text-heritage-ivory mb-1.5">
                {t(locale, 'stylistOptional')}
              </label>
              <select
                id="booking-stylist-select"
                value={preferredStylistId}
                onChange={(e) => setPreferredStylistId(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory text-sm"
              >
                <option value="">{t(locale, 'anyStylist')}</option>
                {branchStylists.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} — {locale === 'vi' ? s.titleVi : s.titleEn}</option>
                ))}
              </select>
            </div>
          </section>

          {/* Step 4: Customer Info + Daily Fortune Card 3D + PDPL Consent */}
          <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 sm:p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-heritage-ivory flex items-center gap-2">
              <User className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
              <span>{t(locale, 'stepDetails')}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="booking-name" className="block text-sm font-medium text-heritage-ivory mb-1.5">{t(locale, 'fullNameLabel')}</label>
                <input id="booking-name" type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder={t(locale, 'fullNamePlaceholder')} className="w-full h-12 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory text-base" />
              </div>
              <div>
                <label htmlFor="booking-phone" className="block text-sm font-medium text-heritage-ivory mb-1.5">{t(locale, 'phoneLabel')}</label>
                <input id="booking-phone" type="tel" inputMode="tel" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder={t(locale, 'phonePlaceholder')} className="w-full h-12 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory text-base font-mono" />
              </div>
            </div>

            <div>
              <label htmlFor="booking-note" className="block text-sm font-medium text-heritage-ivory mb-1.5">{t(locale, 'noteLabel')}</label>
              <input id="booking-note" type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t(locale, 'notePlaceholder')} className="w-full h-12 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory text-base" />
            </div>

            {modules.enableDailyFortune && (
              <DailyFortuneCard3D
                locale={locale}
                applied={voucherApplied}
                disabled={rawPrice === 0}
                onApplyVoucher={() => {
                  setVoucherApplied(true);
                  tactileAudio.playSuccess();
                }}
              />
            )}

            <div className="space-y-2.5 text-xs text-heritage-parchment">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input type="checkbox" checked={consentProfile} onChange={(e) => setConsentProfile(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#C89D54] shrink-0" />
                <span>{t(locale, 'consentProfile')}</span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input type="checkbox" checked={consentGallery} onChange={(e) => setConsentGallery(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#C89D54] shrink-0" />
                <span>{t(locale, 'consentGallery')}</span>
              </label>
            </div>

            {errorMsg && (
              <p role="alert" className="text-sm text-red-200 bg-heritage-oxbloodSoft border border-heritage-oxblood rounded-xl px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            <div className="hidden sm:flex items-center justify-between gap-4 pt-3 border-t border-heritage-ivory/10">
              <div>
                <span className="block text-xs text-heritage-parchment">{t(locale, 'totalEstimate')}</span>
                <span className="font-mono text-2xl font-bold text-heritage-brass num-tabular">{formatVnd(finalEstimate)}</span>
              </div>
              <button type="submit" disabled={submitting} className="btn-tactile px-6 h-12 rounded-xl bg-heritage-brass text-heritage-ink font-bold text-sm hover:bg-heritage-brassHover disabled:opacity-50">
                {submitting ? t(locale, 'bookingSubmitting') : t(locale, 'bookNowCta')}
              </button>
            </div>
          </section>
        </form>
      )}

      {/* Heritage Footer: Hotlines, Social Links, Email, Direct Feedback */}
      <footer className="mt-10 bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 text-xs text-heritage-parchment">
          <p className="font-display text-sm font-bold text-heritage-ivory">
            {BRAND_PROFILE.name} · {BRAND_PROFILE.since}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-heritage-ivory">
            <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-heritage-brass" aria-hidden="true" /> HCM: {BRAND_PROFILE.hotlineHCM}</span>
            <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-heritage-brass" aria-hidden="true" /> HN: {BRAND_PROFILE.hotlineHN}</span>
            <a href={`mailto:${BRAND_PROFILE.email}`} className="inline-flex items-center gap-1 hover:text-heritage-brass"><Mail className="w-3.5 h-3.5 text-heritage-brass" aria-hidden="true" /> {BRAND_PROFILE.email}</a>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a href={BRAND_PROFILE.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-heritage-brass underline">Facebook</a>
            <a href={BRAND_PROFILE.tiktok} target="_blank" rel="noopener noreferrer" className="hover:text-heritage-brass underline">TikTok</a>
            <a href={BRAND_PROFILE.website} target="_blank" rel="noopener noreferrer" className="hover:text-heritage-brass underline">Website</a>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenFeedback}
          className="btn-tactile inline-flex items-center justify-center gap-2 px-4 h-11 rounded-xl border border-heritage-brass/40 bg-heritage-walnut text-xs font-bold text-heritage-brass hover:bg-heritage-espresso shrink-0"
        >
          <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
          <span>{locale === 'vi' ? 'Gửi Góp Ý Tới Chủ Chuỗi' : 'Send Feedback'}</span>
        </button>
      </footer>

      {/* Mobile Sticky CTA Bar */}
      {surfaceTab === 'book' && !confirmedBooking && (
        <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-heritage-leather border-t border-heritage-brass/30 px-4 pt-2.5 pb-safe flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-xs text-heritage-parchment">{t(locale, 'totalEstimate')}</span>
            <span className="font-mono text-lg font-bold text-heritage-brass num-tabular">{formatVnd(finalEstimate)}</span>
          </div>
          <button type="submit" form="liem-booking-form" disabled={submitting} className="btn-tactile px-5 h-12 rounded-xl bg-heritage-brass text-heritage-ink font-bold text-sm shrink-0 disabled:opacity-50">
            {submitting ? t(locale, 'bookingSubmitting') : t(locale, 'bookNowCta')}
          </button>
        </div>
      )}
    </div>
  );
};
