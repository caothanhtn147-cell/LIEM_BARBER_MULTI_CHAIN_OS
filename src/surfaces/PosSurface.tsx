import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Plus,
  Printer,
  RotateCcw,
  Scissors,
  Send,
  ShieldCheck,
  Timer,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  AuthSession,
  Booking,
  Branch,
  ChairState,
  Locale,
  PaymentMethod,
  PosTicket,
  ServiceItem,
  StaffAccount,
  TaxpayerEntity,
} from '../core/types';
import {
  db,
  incrementReceiptReprint,
  refundPaidTicketAtomic,
  seatClientOnChair,
  settlePaymentAtomic,
  submitChairToCashier,
} from '../core/db';
import { canAccessBranch, canSettleCashier } from '../core/auth';
import { formatVnd, generateUniqueId, getVnBusinessDate } from '../core/time';
import { buildReceiptDocument } from '../core/thermalPrint';
import { t } from '../core/i18n';
import { tactileAudio } from '../core/audio';
import { PortalModal } from '../components/PortalModal';
import { ReceiptPrintModal } from '../components/ReceiptPrintModal';

interface PosSurfaceProps {
  locale: Locale;
  session: AuthSession;
  branches: Branch[];
  taxpayers: TaxpayerEntity[];
  staff: StaffAccount[];
  services: ServiceItem[];
  chairs: ChairState[];
  bookings: Booking[];
  tickets: PosTicket[];
  isOnline: boolean;
  onDataChanged: () => void;
}

const TIP_PRESETS = [0, 20000, 50000, 100000] as const;

export const PosSurface: React.FC<PosSurfaceProps> = ({
  locale,
  session,
  branches,
  taxpayers,
  staff,
  services,
  chairs,
  bookings,
  tickets,
  isOnline,
  onDataChanged,
}) => {
  const allowedBranches = useMemo(
    () => branches.filter((b) => canAccessBranch(session, b.id)),
    [branches, session]
  );

  const [activeBranchId, setActiveBranchId] = useState<string>(allowedBranches[0]?.id ?? 'b_q1');
  const activeBranch = useMemo(
    () => allowedBranches.find((b) => b.id === activeBranchId) ?? allowedBranches[0],
    [allowedBranches, activeBranchId]
  );

  const branchChairs = useMemo(
    () =>
      chairs
        .filter((c) => c.branchId === activeBranch?.id)
        .sort((a, b) => a.chairNumber - b.chairNumber),
    [chairs, activeBranch]
  );

  const [selectedChairId, setSelectedChairId] = useState<string>('');
  const selectedChair = useMemo(
    () => branchChairs.find((c) => c.id === selectedChairId) ?? branchChairs[0] ?? null,
    [branchChairs, selectedChairId]
  );

  const branchStylists = useMemo(
    () =>
      staff.filter(
        (s) =>
          s.active &&
          (s.branchId === activeBranch?.id || s.branchId === 'all') &&
          (s.role === 'stylist' || s.role === 'color_perm_master' || s.role === 'store_manager' || s.role === 'boss')
      ),
    [staff, activeBranch]
  );

  const today = getVnBusinessDate();
  const waitingBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.branchId === activeBranch?.id &&
          b.businessDate === today &&
          (b.status === 'confirmed' || b.status === 'checked_in')
      ),
    [bookings, activeBranch, today]
  );

  const [billFilter, setBillFilter] = useState<'pending' | 'paid' | 'all'>('pending');
  const branchTickets = useMemo(() => {
    const scoped = tickets
      .filter((tk) => tk.branchId === activeBranch?.id && tk.businessDate === today)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    if (billFilter === 'pending') return scoped.filter((tk) => tk.status === 'checkout_pending' || tk.status === 'payment_pending');
    if (billFilter === 'paid') return scoped.filter((tk) => tk.status === 'paid');
    return scoped;
  }, [tickets, activeBranch, today, billFilter]);

  const todayPaidRevenue = useMemo(
    () =>
      tickets
        .filter((tk) => tk.branchId === activeBranch?.id && tk.businessDate === today && tk.status === 'paid')
        .reduce((sum, tk) => sum + tk.totalAmount, 0),
    [tickets, activeBranch, today]
  );

  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInServiceId, setWalkInServiceId] = useState(services[0]?.id ?? 'srv_signature');
  const [walkInStylistId, setWalkInStylistId] = useState(branchStylists[0]?.id ?? session.staffId);
  const [walkInWarranty, setWalkInWarranty] = useState(false);

  useEffect(() => {
    if (!branchStylists.some((s) => s.id === walkInStylistId)) {
      setWalkInStylistId(branchStylists[0]?.id ?? session.staffId);
    }
  }, [branchStylists, walkInStylistId, session.staffId]);

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('vietqr');
  const [splitCash, setSplitCash] = useState('0');
  const [splitCard, setSplitCard] = useState('0');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [printTicketId, setPrintTicketId] = useState<string | null>(null);

  const showToast = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorNotice(msg);
      setStatusNotice(null);
    } else {
      setStatusNotice(msg);
      setErrorNotice(null);
    }
  };

  const handleSeatBooking = async (bk: Booking) => {
    const freeChair = branchChairs.find((c) => c.status === 'available');
    if (!freeChair) {
      showToast('Tất cả ghế đang phục vụ — hãy giải phóng 1 ghế trước.', true);
      return;
    }
    const stylistId = bk.preferredStylistId ?? branchStylists[0]?.id ?? session.staffId;
    try {
      await seatClientOnChair(freeChair.id, stylistId, bk, null, session);
      setSelectedChairId(freeChair.id);
      tactileAudio.playSuccess();
      showToast(`Đã mời ${bk.customerName} vào Ghế ${freeChair.chairNumber}.`);
      onDataChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xếp ghế.', true);
    }
  };

  const handleAddWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const freeChair =
      selectedChair?.status === 'available'
        ? selectedChair
        : branchChairs.find((c) => c.status === 'available');
    if (!freeChair) {
      showToast('Không còn ghế trống tại chi nhánh này.', true);
      return;
    }
    const svc = services.find((s) => s.id === walkInServiceId) ?? services[0];
    if (!svc) return;
    try {
      await seatClientOnChair(
        freeChair.id,
        walkInStylistId || session.staffId,
        null,
        {
          customerName: walkInName.trim() || 'Khách vãng lai',
          customerPhone: walkInPhone.trim(),
          service: svc,
          isWarranty: walkInWarranty,
        },
        session
      );
      setSelectedChairId(freeChair.id);
      setWalkInOpen(false);
      setWalkInName('');
      setWalkInPhone('');
      setWalkInWarranty(false);
      tactileAudio.playSuccess();
      showToast(`Đã tiếp nhận khách vào Ghế ${freeChair.chairNumber}.`);
      onDataChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo phiếu ghế.', true);
    }
  };

  const updateSelectedChair = async (patch: Partial<ChairState>) => {
    if (!selectedChair) return;
    await db.chairs.put({ ...selectedChair, ...patch });
    onDataChanged();
  };

  const handleAddItemToChair = async (svc: ServiceItem) => {
    if (!selectedChair || (selectedChair.status !== 'serving' && selectedChair.status !== 'chemical_processing')) return;
    const nextItem = {
      id: generateUniqueId('it'),
      serviceId: svc.id,
      nameVi: svc.nameVi,
      category: svc.category,
      unitPrice: svc.price,
      qty: 1,
      performerStaffId: selectedChair.stylistId ?? session.staffId,
      assistantStaffId: null,
    };
    await updateSelectedChair({ items: [...selectedChair.items, nextItem] });
    tactileAudio.playTick();
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!selectedChair || selectedChair.items.length <= 1) return;
    await updateSelectedChair({ items: selectedChair.items.filter((i) => i.id !== itemId) });
  };

  const handleAssistantChange = async (itemId: string, assistantId: string) => {
    if (!selectedChair) return;
    const next = selectedChair.items.map((it) =>
      it.id === itemId ? { ...it, assistantStaffId: assistantId || null } : it
    );
    await updateSelectedChair({ items: next });
  };

  const handleStartChemicalTimer = async () => {
    if (!selectedChair) return;
    const endIso = new Date(Date.now() + 40 * 60_000).toISOString();
    await updateSelectedChair({ status: 'chemical_processing', chemicalEndsAtIso: endIso });
    showToast(`Ghế ${selectedChair.chairNumber} chuyển trạng thái ủ thuốc 40 phút.`);
  };

  const handleSendToCashier = async () => {
    if (!selectedChair) return;
    try {
      const createdTicket = await submitChairToCashier(selectedChair.id, session);
      setBillFilter('pending');
      tactileAudio.playSuccess();
      showToast(`Đã chốt phiếu ${createdTicket.receiptCode} sang Thu Ngân.`);
      onDataChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể chuyển thu ngân.', true);
    }
  };

  const handleSettleTicket = async (ticket: PosTicket) => {
    if (!canSettleCashier(session)) {
      showToast('Chỉ Thu Ngân / Quản Lý / Chủ chuỗi mới được xác nhận thu tiền.', true);
      return;
    }
    try {
      const cashNum = selectedMethod === 'split' ? Math.max(0, Number.parseInt(splitCash, 10) || 0) : undefined;
      const cardNum = selectedMethod === 'split' ? Math.max(0, Number.parseInt(splitCard, 10) || 0) : undefined;
      const transferNum =
        selectedMethod === 'split' ? Math.max(0, ticket.totalAmount - (cashNum ?? 0) - (cardNum ?? 0)) : undefined;

      const settled = await settlePaymentAtomic(
        {
          ticketId: ticket.id,
          paymentMethod: selectedMethod,
          cashPart: cashNum,
          transferPart: transferNum,
          cardPart: cardNum ?? 0,
          isOffline: !isOnline,
        },
        session
      );
      tactileAudio.playSuccess();
      showToast(`Đã thu thành công ${settled.receiptCode} (${formatVnd(settled.totalAmount)}).`);
      setPrintTicketId(settled.id);
      onDataChanged();
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'OFFLINE_VIETQR_CONFIRM_BLOCKED') {
        showToast(t(locale, 'posOfflineQrWarn'), true);
      } else {
        showToast(code || 'Lỗi xác nhận thanh toán.', true);
      }
    }
  };

  const handleRefundTicket = async (ticket: PosTicket) => {
    try {
      await refundPaidTicketAtomic(ticket.id, 'Hoàn hủy theo yêu cầu quản lý', session);
      showToast(`Đã hoàn tiền và đảo bút toán hoa hồng cho ${ticket.receiptCode}.`);
      onDataChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể hoàn tiền.', true);
    }
  };

  const printTicket = useMemo(
    () => tickets.find((tk) => tk.id === printTicketId) ?? null,
    [tickets, printTicketId]
  );

  const receiptDoc = useMemo(() => {
    if (!printTicket) return null;
    const branch = branches.find((b) => b.id === printTicket.branchId) ?? activeBranch;
    if (!branch) return null;
    const taxpayer = taxpayers.find((tp) => tp.id === branch.taxpayerId) ?? taxpayers[0];
    if (!taxpayer) return null;
    const stylistName = staff.find((s) => s.id === printTicket.primaryStylistId)?.name ?? 'Barber';
    return buildReceiptDocument(printTicket, branch, taxpayer, stylistName);
  }, [printTicket, branches, activeBranch, taxpayers, staff]);

  const chairSubtotal = selectedChair
    ? selectedChair.isWarranty
      ? 0
      : selectedChair.items.reduce((s, it) => s + it.unitPrice * it.qty, 0)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-4 space-y-4">
      {/* Compact POS Operational Top Bar (fits 1024x768 with 0px horizontal overflow) */}
      <div className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <h1 className="font-display text-lg font-bold text-heritage-ivory">{t(locale, 'posTitle')}</h1>
          <label htmlFor="pos-branch-select" className="sr-only">
            {t(locale, 'posBranchSelect')}
          </label>
          <select
            id="pos-branch-select"
            value={activeBranch?.id ?? ''}
            onChange={(e) => {
              setActiveBranchId(e.target.value);
              setSelectedChairId('');
            }}
            className="h-10 px-3 rounded-xl bg-heritage-ink border border-heritage-brass/30 text-sm text-heritage-ivory font-medium max-w-full"
          >
            {allowedBranches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.shortName} ({b.chairsCount} ghế)
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3 py-1.5 rounded-xl bg-heritage-ink border border-heritage-sage/40 text-xs">
            <span className="text-heritage-parchment mr-1.5">{t(locale, 'posTodayCollected')}:</span>
            <span className="font-mono font-bold text-heritage-sage num-tabular">
              {formatVnd(todayPaidRevenue)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setWalkInOpen(true)}
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>{t(locale, 'posAddWalkIn')}</span>
          </button>
        </div>
      </div>

      {statusNotice && (
        <div role="status" className="px-4 py-2.5 rounded-xl bg-heritage-sageSoft border border-heritage-sage text-sm text-heritage-ivory">
          {statusNotice}
        </div>
      )}
      {errorNotice && (
        <div role="alert" className="px-4 py-2.5 rounded-xl bg-heritage-oxbloodSoft border border-heritage-oxblood text-sm text-red-200">
          {errorNotice}
        </div>
      )}

      {/* 3-Column Bento POS Workspace (Landscape Tablet 1024px+ fits cleanly side-by-side) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Column 1 (4 cols): Branch Chair Grid + Today Queue */}
        <section className="lg:col-span-4 space-y-4">
          <div className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4">
            <h2 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2 mb-3">
              <Scissors className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
              <span>
                {t(locale, 'posChairsTitle')} ({branchChairs.length})
              </span>
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              {branchChairs.map((ch) => {
                const selected = ch.id === selectedChair?.id;
                const active = ch.status === 'serving' || ch.status === 'chemical_processing';
                const total = ch.isWarranty
                  ? 0
                  : ch.items.reduce((s, i) => s + i.unitPrice * i.qty, 0) + ch.tipAmount;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setSelectedChairId(ch.id);
                      tactileAudio.playTick();
                    }}
                    className={`btn-tactile text-left p-3 rounded-xl border min-h-[96px] flex flex-col justify-between ${
                      selected
                        ? 'bg-heritage-walnut border-heritage-brass'
                        : 'bg-heritage-ink border-heritage-ivory/10 hover:border-heritage-brass/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-sm font-bold text-heritage-ivory whitespace-nowrap">
                        Ghế {ch.chairNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold whitespace-nowrap ${
                          ch.status === 'available'
                            ? 'bg-heritage-sageSoft text-heritage-sage'
                            : ch.status === 'chemical_processing'
                              ? 'bg-heritage-oxbloodSoft text-red-200'
                              : 'bg-heritage-brass/20 text-heritage-brass'
                        }`}
                      >
                        {ch.status === 'available'
                          ? locale === 'vi' ? 'Trống' : 'Open'
                          : ch.status === 'chemical_processing'
                            ? locale === 'vi' ? 'Ủ thuốc' : 'Timer'
                            : locale === 'vi' ? 'Đang cắt' : 'Active'}
                      </span>
                    </div>

                    {active ? (
                      <div className="mt-2">
                        <p className="text-xs font-semibold text-heritage-ivory truncate">{ch.clientName}</p>
                        <p className="font-mono text-xs font-bold text-heritage-brass num-tabular mt-0.5">
                          {formatVnd(total)}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-heritage-parchment mt-2">Sẵn sàng đón khách</p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Waiting Queue & Confirmed Bookings */}
          <div className="bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4">
            <h2 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
              <span>
                {t(locale, 'posQueueTitle')} ({waitingBookings.length})
              </span>
            </h2>
            {waitingBookings.length === 0 ? (
              <p className="text-xs text-heritage-parchment">Chưa có lịch hẹn chờ tại cơ sở này.</p>
            ) : (
              <ul className="space-y-2">
                {waitingBookings.map((bk) => (
                  <li
                    key={bk.id}
                    className="p-3 rounded-xl bg-heritage-ink border border-heritage-ivory/10 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-heritage-ivory truncate">{bk.customerName}</p>
                      <p className="text-xs text-heritage-parchment truncate">
                        <span className="font-mono text-heritage-brass">{bk.slotTime}</span> · {bk.serviceNameVi}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSeatBooking(bk)}
                      className="btn-tactile shrink-0 px-3 h-10 rounded-lg bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover"
                    >
                      {t(locale, 'posSeatOnChair')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Column 2 (4 cols): Active Chair Ticket & Client DNA */}
        <section className="lg:col-span-4 bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4">
          {!selectedChair || selectedChair.status === 'available' ? (
            <div className="py-10 text-center space-y-3">
              <Scissors className="w-8 h-8 mx-auto text-heritage-parchment" aria-hidden="true" />
              <p className="text-sm text-heritage-parchment">{t(locale, 'posNoChairSelected')}</p>
              <button
                type="button"
                onClick={() => setWalkInOpen(true)}
                className="btn-tactile inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-sm font-bold"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>{t(locale, 'posAddWalkIn')}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-heritage-ivory/10">
                <div>
                  <h2 className="font-display text-lg font-bold text-heritage-ivory">
                    Ghế {selectedChair.chairNumber} — {selectedChair.clientName}
                  </h2>
                  <p className="text-xs text-heritage-parchment font-mono">
                    {selectedChair.clientPhone || 'Khách vãng lai'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void updateSelectedChair({ isVip: !selectedChair.isVip })}
                    className={`btn-tactile px-2.5 h-9 rounded-lg text-xs font-semibold border ${
                      selectedChair.isVip
                        ? 'bg-heritage-brass text-heritage-ink border-heritage-brass'
                        : 'bg-heritage-ink text-heritage-parchment border-heritage-ivory/15'
                    }`}
                  >
                    VIP
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateSelectedChair({ isWarranty: !selectedChair.isWarranty })}
                    className={`btn-tactile px-2.5 h-9 rounded-lg text-xs font-semibold border ${
                      selectedChair.isWarranty
                        ? 'bg-heritage-sageSoft text-heritage-sage border-heritage-sage'
                        : 'bg-heritage-ink text-heritage-parchment border-heritage-ivory/15'
                    }`}
                  >
                    0₫
                  </button>
                </div>
              </div>

              {/* Client DNA Notes */}
              <div>
                <label htmlFor="pos-crm-note" className="block text-xs font-medium text-heritage-parchment mb-1">
                  {t(locale, 'posClientDna')}
                </label>
                <textarea
                  id="pos-crm-note"
                  rows={2}
                  value={selectedChair.crmNote}
                  onChange={(e) => void updateSelectedChair({ crmNote: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
                />
              </div>

              {/* Itemized Ticket Lines + Assistant Split */}
              <div className="space-y-2">
                {selectedChair.items.map((it) => (
                  <div
                    key={it.id}
                    className="p-2.5 rounded-xl bg-heritage-ink border border-heritage-ivory/10 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-heritage-ivory">{it.nameVi}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono text-xs font-bold text-heritage-brass num-tabular">
                          {formatVnd(selectedChair.isWarranty ? 0 : it.unitPrice * it.qty)}
                        </span>
                        {selectedChair.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveItem(it.id)}
                            aria-label="Xóa món"
                            className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-heritage-parchment hover:text-red-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label htmlFor={`assist-${it.id}`} className="text-xs text-heritage-parchment shrink-0">
                        {t(locale, 'posAssistantLabel')}:
                      </label>
                      <select
                        id={`assist-${it.id}`}
                        value={it.assistantStaffId ?? ''}
                        onChange={(e) => void handleAssistantChange(it.id, e.target.value)}
                        className="flex-1 h-8 px-2 rounded-lg bg-heritage-walnut border border-heritage-ivory/10 text-xs text-heritage-ivory"
                      >
                        <option value="">{t(locale, 'posNoneAssistant')}</option>
                        {branchStylists
                          .filter((s) => s.id !== it.performerStaffId)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Upsell Add-on */}
              <div>
                <p className="text-xs font-medium text-heritage-parchment mb-1.5">{t(locale, 'posAddService')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {services.map((srv) => (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => void handleAddItemToChair(srv)}
                      className="btn-tactile inline-flex items-center gap-1 px-2.5 h-9 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-xs text-heritage-ivory hover:border-heritage-brass"
                    >
                      <Plus className="w-3.5 h-3.5 text-heritage-brass" aria-hidden="true" />
                      <span className="truncate max-w-[140px]">{srv.nameVi.split('(')[0].trim()}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Chemical Processing Timer */}
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-heritage-ink border border-heritage-ivory/10">
                <div className="flex items-center gap-2 text-xs text-heritage-parchment">
                  <Timer className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
                  <span>
                    {selectedChair.status === 'chemical_processing'
                      ? 'Đang ủ thuốc (40 phút)'
                      : 'Chế độ ủ uốn/nhuộm'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleStartChemicalTimer()}
                  className="btn-tactile px-3 h-9 rounded-lg bg-heritage-walnut border border-heritage-brass/30 text-xs font-semibold text-heritage-brass"
                >
                  {t(locale, 'posChemicalTimer')}
                </button>
              </div>

              {/* Tip Selector — Strictly Defaults to 0 VND */}
              <div>
                <p className="text-xs font-medium text-heritage-parchment mb-1.5">{t(locale, 'posTipLabel')}</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {TIP_PRESETS.map((tip) => (
                    <button
                      key={tip}
                      type="button"
                      onClick={() => void updateSelectedChair({ tipAmount: tip })}
                      className={`btn-tactile h-10 rounded-lg border text-xs font-mono font-semibold num-tabular ${
                        selectedChair.tipAmount === tip
                          ? 'bg-heritage-brass text-heritage-ink border-heritage-brass'
                          : 'bg-heritage-ink text-heritage-ivory border-heritage-ivory/15'
                      }`}
                    >
                      {tip === 0 ? '0₫' : `${tip / 1000}k`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Checkout Action */}
              <div className="pt-3 border-t border-heritage-ivory/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-heritage-parchment">Tổng phiếu ghế:</span>
                  <span className="font-mono text-xl font-bold text-heritage-brass num-tabular">
                    {formatVnd(chairSubtotal + selectedChair.tipAmount)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSendToCashier()}
                  className="btn-tactile w-full h-12 rounded-xl bg-heritage-brass text-heritage-ink font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-heritage-brassHover"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{t(locale, 'posSendCashier')}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Column 3 (4 cols): Branch Cashier & Settlement Ledger */}
        <section className="lg:col-span-4 bg-heritage-leather border border-heritage-ivory/10 rounded-2xl p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
              <span>{t(locale, 'posCashierTitle')}</span>
            </h2>
          </div>

          {/* Filter Tabs */}
          <div className="grid grid-cols-3 gap-1.5 bg-heritage-ink p-1 rounded-xl border border-heritage-ivory/10">
            {(
              [
                ['pending', t(locale, 'posFilterPending')],
                ['paid', t(locale, 'posFilterPaid')],
                ['all', t(locale, 'posFilterAll')],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setBillFilter(k)}
                className={`btn-tactile h-9 rounded-lg text-xs font-semibold ${
                  billFilter === k
                    ? 'bg-heritage-brass text-heritage-ink'
                    : 'text-heritage-parchment hover:text-heritage-ivory'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Tender Selector for Pending Settlements */}
          <div className="p-3 rounded-xl bg-heritage-ink border border-heritage-ivory/10 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['vietqr', t(locale, 'posPayVietQr')],
                  ['cash', t(locale, 'posPayCash')],
                  ['card', t(locale, 'posPayCard')],
                  ['split', t(locale, 'posPaySplit')],
                ] as const
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMethod(m)}
                  className={`btn-tactile h-9 rounded-lg border text-xs font-semibold ${
                    selectedMethod === m
                      ? 'bg-heritage-walnut border-heritage-brass text-heritage-brass'
                      : 'bg-heritage-leather border-heritage-ivory/10 text-heritage-parchment'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            {selectedMethod === 'split' && (
              <div className="space-y-2">
                <div>
                  <label htmlFor="pos-split-cash" className="block text-xs text-heritage-parchment mb-1">
                    {t(locale, 'posSplitCashLabel')}
                  </label>
                  <input
                    id="pos-split-cash"
                    type="number"
                    min={0}
                    step={10000}
                    value={splitCash}
                    onChange={(e) => setSplitCash(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-heritage-walnut border border-heritage-ivory/15 font-mono text-sm text-heritage-ivory"
                  />
                </div>
                <div>
                  <label htmlFor="pos-split-card" className="block text-xs text-heritage-parchment mb-1">
                    {t(locale, 'posSplitCardLabel')}
                  </label>
                  <input
                    id="pos-split-card"
                    type="number"
                    min={0}
                    step={10000}
                    value={splitCard}
                    onChange={(e) => setSplitCard(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-heritage-walnut border border-heritage-ivory/15 font-mono text-sm text-heritage-ivory"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Branch Ticket Cards */}
          {branchTickets.length === 0 ? (
            <p className="text-xs text-heritage-parchment py-6 text-center">{t(locale, 'posNoBills')}</p>
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-0.5">
              {branchTickets.map((tk) => {
                const stylist = staff.find((s) => s.id === tk.primaryStylistId)?.name ?? 'Barber';
                return (
                  <article
                    key={tk.id}
                    className="p-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/10 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-semibold text-heritage-brass">{tk.receiptCode}</p>
                        <p className="text-sm font-bold text-heritage-ivory truncate">{tk.customerName}</p>
                        <p className="text-xs text-heritage-parchment truncate">
                          {stylist} · {tk.items.length} món
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-base font-bold text-heritage-ivory num-tabular">
                          {formatVnd(tk.totalAmount)}
                        </p>
                        <span
                          className={`inline-block mt-0.5 px-2 py-0.5 rounded text-xs font-semibold ${
                            tk.status === 'paid'
                              ? 'bg-heritage-sageSoft text-heritage-sage'
                              : tk.status === 'refunded'
                                ? 'bg-heritage-oxbloodSoft text-red-200'
                                : 'bg-heritage-brass/20 text-heritage-brass'
                          }`}
                        >
                          {tk.status === 'paid'
                            ? 'Đã thu'
                            : tk.status === 'refunded'
                              ? 'Đã hoàn'
                              : 'Chờ thu'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setPrintTicketId(tk.id)}
                        className="btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 px-3 h-10 rounded-lg border border-heritage-ivory/20 bg-heritage-walnut text-xs font-semibold text-heritage-ivory hover:border-heritage-brass"
                      >
                        <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t(locale, 'posPrintBill')}</span>
                      </button>

                      {tk.status !== 'paid' && tk.status !== 'refunded' && (
                        <button
                          type="button"
                          onClick={() => void handleSettleTicket(tk)}
                          className="btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 px-3 h-10 rounded-lg bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t(locale, 'posConfirmCollect')}</span>
                        </button>
                      )}

                      {tk.status === 'paid' && (session.role === 'super_admin' || session.role === 'boss' || session.role === 'store_manager') && (
                        <button
                          type="button"
                          onClick={() => void handleRefundTicket(tk)}
                          className="btn-tactile inline-flex items-center justify-center gap-1 px-2.5 h-10 rounded-lg border border-heritage-oxblood bg-heritage-oxbloodSoft text-xs font-semibold text-red-200"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t(locale, 'posRefund')}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Walk-In Client Modal (Portal to document.body) */}
      <PortalModal
        open={walkInOpen}
        title={t(locale, 'posAddWalkIn')}
        onClose={() => setWalkInOpen(false)}
      >
        <form onSubmit={handleAddWalkIn} className="space-y-4">
          <div>
            <label htmlFor="wi-name" className="block text-sm font-medium text-heritage-ivory mb-1">
              Tên khách hàng
            </label>
            <input
              id="wi-name"
              type="text"
              required
              value={walkInName}
              onChange={(e) => setWalkInName(e.target.value)}
              placeholder="Ví dụ: Anh Hoàng Nam"
              className="w-full h-12 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory"
            />
          </div>
          <div>
            <label htmlFor="wi-phone" className="block text-sm font-medium text-heritage-ivory mb-1">
              Số điện thoại (tùy chọn)
            </label>
            <input
              id="wi-phone"
              type="tel"
              value={walkInPhone}
              onChange={(e) => setWalkInPhone(e.target.value)}
              placeholder="09xx xxx xxx"
              className="w-full h-12 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory font-mono"
            />
          </div>
          <div>
            <label htmlFor="wi-service" className="block text-sm font-medium text-heritage-ivory mb-1">
              Dịch vụ chính
            </label>
            <select
              id="wi-service"
              value={walkInServiceId}
              onChange={(e) => setWalkInServiceId(e.target.value)}
              className="w-full h-12 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory"
            >
              {services
                .filter((s) => s.category !== 'retail')
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameVi} — {formatVnd(s.price)}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label htmlFor="wi-stylist" className="block text-sm font-medium text-heritage-ivory mb-1">
              Thợ cắt phụ trách
            </label>
            <select
              id="wi-stylist"
              value={walkInStylistId}
              onChange={(e) => setWalkInStylistId(e.target.value)}
              className="w-full h-12 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory"
            >
              {branchStylists.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2.5 text-sm text-heritage-ivory cursor-pointer">
            <input
              type="checkbox"
              checked={walkInWarranty}
              onChange={(e) => setWalkInWarranty(e.target.checked)}
              className="w-4 h-4 accent-[#C89D54]"
            />
            <ShieldCheck className="w-4 h-4 text-heritage-sage" aria-hidden="true" />
            <span>Áp dụng Bảo hành 3 ngày (0₫)</span>
          </label>

          <button
            type="submit"
            className="btn-tactile w-full h-12 rounded-xl bg-heritage-brass text-heritage-ink font-bold text-sm"
          >
            Mời Khách Vào Ghế Trống
          </button>
        </form>
      </PortalModal>

      {/* Thermal Receipt & EMVCo VietQR Portal Modal */}
      <ReceiptPrintModal
        open={Boolean(receiptDoc)}
        locale={locale}
        doc={receiptDoc}
        onClose={() => setPrintTicketId(null)}
        onPrinted={() => {
          if (printTicketId) {
            void incrementReceiptReprint(printTicketId, session).then(onDataChanged);
          }
        }}
      />
    </div>
  );
};
