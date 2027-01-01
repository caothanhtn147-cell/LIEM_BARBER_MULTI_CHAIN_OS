import React, { useEffect, useMemo, useState } from 'react';
import { Megaphone, MessageSquarePlus, RefreshCw, UserPlus } from 'lucide-react';
import {
  Announcement,
  AuthSession,
  Booking,
  Branch,
  CashShift,
  ChairState,
  InventoryItem,
  Locale,
  ModuleSettings,
  PaymentMethod,
  PosTicket,
  ServiceItem,
  StaffAccount,
  TaxpayerEntity,
} from '../core/types';
import {
  closeCashShiftAtomic,
  db,
  incrementReceiptReprint,
  openCashShiftAtomic,
  refundPaidTicketAtomic,
  restockInventoryItem,
  seatClientOnChair,
  settlePaymentAtomic,
  submitChairToCashier,
} from '../core/db';
import { pullStaffStateFromCloud, pushShiftOperation } from '../core/cloudSync';
import { canAccessBranch, canSettleCashier } from '../core/auth';
import { formatVnd, generateUniqueId, getVnBusinessDate } from '../core/time';
import { buildReceiptDocument } from '../core/thermalPrint';
import { t } from '../core/i18n';
import { tactileAudio } from '../core/audio';
import { PortalModal } from '../components/PortalModal';
import { ReceiptPrintModal } from '../components/ReceiptPrintModal';
import { PosChairGrid } from './pos/PosChairGrid';
import { PosChairTicketPanel } from './pos/PosChairTicketPanel';
import { PosCashierDesk } from './pos/PosCashierDesk';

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
  shifts: CashShift[];
  inventory: InventoryItem[];
  announcements: Announcement[];
  modules: ModuleSettings;
  isOnline: boolean;
  onOpenFeedback: () => void;
  onDataChanged: () => void;
}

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
  shifts,
  inventory,
  announcements,
  modules,
  isOnline,
  onOpenFeedback,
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
    () => chairs.filter((c) => c.branchId === activeBranch?.id).sort((a, b) => a.chairNumber - b.chairNumber),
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
        (b) => b.branchId === activeBranch?.id && b.businessDate === today && (b.status === 'confirmed' || b.status === 'checked_in')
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
    () => tickets.filter((tk) => tk.branchId === activeBranch?.id && tk.businessDate === today && tk.status === 'paid').reduce((s, tk) => s + tk.totalAmount, 0),
    [tickets, activeBranch, today]
  );

  const openShift = useMemo(
    () => shifts.find((s) => s.branchId === activeBranch?.id && s.status === 'open') ?? null,
    [shifts, activeBranch]
  );

  const branchInventory = useMemo(
    () => inventory.filter((i) => i.branchId === activeBranch?.id),
    [inventory, activeBranch]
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
  const [syncingPull, setSyncingPull] = useState(false);
  const [mobileChairSheetOpen, setMobileChairSheetOpen] = useState(false);

  const showToast = (msg: string, isErr = false) => {
    setErrorNotice(isErr ? msg : null);
    setStatusNotice(isErr ? null : msg);
  };

  const handleManualPull = async () => {
    if (!activeBranch) return;
    setSyncingPull(true);
    try {
      const ok = await pullStaffStateFromCloud(activeBranch.id);
      showToast(ok ? 'Đã đồng bộ dữ liệu hai chiều từ Cloudflare D1.' : 'Đang hoạt động ngoại tuyến hoặc chưa có phiên Cloud JWT.');
      onDataChanged();
    } finally {
      setSyncingPull(false);
    }
  };

  const openChairSheetIfCompact = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileChairSheetOpen(true);
    }
  };

  const handleSeatBooking = async (bk: Booking) => {
    const freeChair = branchChairs.find((c) => c.status === 'available');
    if (!freeChair) { showToast('Tất cả ghế đang phục vụ — hãy chốt 1 ghế trước.', true); return; }
    try {
      await seatClientOnChair(freeChair.id, bk.preferredStylistId ?? branchStylists[0]?.id ?? session.staffId, bk, null, session);
      setSelectedChairId(freeChair.id);
      openChairSheetIfCompact();
      tactileAudio.playSuccess();
      showToast(`Đã mời ${bk.customerName} vào Ghế ${freeChair.chairNumber}.`);
      onDataChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xếp ghế.', true);
    }
  };

  const handleAddWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const freeChair = selectedChair?.status === 'available' ? selectedChair : branchChairs.find((c) => c.status === 'available');
    if (!freeChair) { showToast('Không còn ghế trống tại chi nhánh này.', true); return; }
    const svc = services.find((s) => s.id === walkInServiceId) ?? services[0];
    if (!svc) return;
    try {
      await seatClientOnChair(freeChair.id, walkInStylistId || session.staffId, null, { customerName: walkInName.trim() || 'Khách vãng lai', customerPhone: walkInPhone.trim(), service: svc, isWarranty: walkInWarranty }, session);
      setSelectedChairId(freeChair.id);
      openChairSheetIfCompact();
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

  const handleAddItem = async (svc: ServiceItem) => {
    if (!selectedChair) return;
    await updateSelectedChair({
      items: [
        ...selectedChair.items,
        { id: generateUniqueId('it'), serviceId: svc.id, nameVi: svc.nameVi, category: svc.category, unitPrice: svc.price, qty: 1, performerStaffId: selectedChair.stylistId ?? session.staffId, assistantStaffId: null },
      ],
    });
    tactileAudio.playTick();
  };

  const handleAddCustomItem = async (nameVi: string, price: number) => {
    if (!selectedChair) return;
    await updateSelectedChair({
      items: [
        ...selectedChair.items,
        { id: generateUniqueId('it'), serviceId: 'custom_addon', nameVi, category: 'haircut', unitPrice: price, qty: 1, performerStaffId: selectedChair.stylistId ?? session.staffId, assistantStaffId: null },
      ],
    });
    tactileAudio.playTick();
  };

  const handleSettleTicket = async (ticket: PosTicket) => {
    if (!canSettleCashier(session)) { showToast('Chỉ Thu Ngân / Quản Lý / Chủ chuỗi mới được thu tiền.', true); return; }
    try {
      const cashNum = selectedMethod === 'split' ? Math.max(0, Number.parseInt(splitCash, 10) || 0) : undefined;
      const cardNum = selectedMethod === 'split' ? Math.max(0, Number.parseInt(splitCard, 10) || 0) : undefined;
      const transferNum = selectedMethod === 'split' ? Math.max(0, ticket.totalAmount - (cashNum ?? 0) - (cardNum ?? 0)) : undefined;
      const settled = await settlePaymentAtomic({ ticketId: ticket.id, paymentMethod: selectedMethod, cashPart: cashNum, transferPart: transferNum, cardPart: cardNum ?? 0, isOffline: !isOnline }, session);
      tactileAudio.playSuccess();
      showToast(`Đã thu ${settled.receiptCode} (${formatVnd(settled.totalAmount)}).`);
      setPrintTicketId(settled.id);
      onDataChanged();
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      showToast(code === 'OFFLINE_VIETQR_CONFIRM_BLOCKED' ? t(locale, 'posOfflineQrWarn') : code || 'Lỗi thanh toán.', true);
    }
  };

  const printTicket = useMemo(() => tickets.find((tk) => tk.id === printTicketId) ?? null, [tickets, printTicketId]);
  const receiptDoc = useMemo(() => {
    if (!printTicket) return null;
    const branch = branches.find((b) => b.id === printTicket.branchId) ?? activeBranch;
    const taxpayer = taxpayers.find((tp) => tp.id === branch?.taxpayerId) ?? taxpayers[0];
    if (!branch || !taxpayer) return null;
    const stylistName = staff.find((s) => s.id === printTicket.primaryStylistId)?.name ?? 'Barber';
    return buildReceiptDocument(printTicket, branch, taxpayer, stylistName);
  }, [printTicket, branches, activeBranch, taxpayers, staff]);

  const topAnnouncement = announcements[0];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-4 space-y-4">
      {topAnnouncement && (
        <div className="bg-heritage-walnut/90 border border-heritage-brass/40 rounded-2xl px-4 py-2.5 flex items-center gap-2.5 text-xs">
          <Megaphone className="w-4 h-4 text-heritage-brass shrink-0" aria-hidden="true" />
          <p className="text-heritage-ivory min-w-0 truncate">
            <strong className="text-heritage-brass mr-1.5">[{topAnnouncement.title}]</strong>
            {topAnnouncement.content}
          </p>
        </div>
      )}

      {/* Compact POS Top Bar */}
      <div className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-lg font-bold text-heritage-ivory">{t(locale, 'posTitle')}</h1>
          <select
            aria-label={t(locale, 'posBranchSelect')}
            value={activeBranch?.id ?? ''}
            onChange={(e) => { setActiveBranchId(e.target.value); setSelectedChairId(''); }}
            className="h-11 pl-3 pr-9 truncate max-w-full rounded-xl bg-heritage-ink border border-heritage-brass/30 text-sm text-heritage-ivory font-medium"
          >
            {allowedBranches.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.shortName}</option>)}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void handleManualPull()} disabled={syncingPull} className="btn-tactile inline-flex items-center gap-1.5 px-3.5 h-11 rounded-xl border border-heritage-ivory/15 bg-heritage-ink text-xs font-semibold text-heritage-ivory hover:border-heritage-brass">
            <RefreshCw className={`w-3.5 h-3.5 ${syncingPull ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{locale === 'vi' ? 'Đồng bộ D1' : 'Sync D1'}</span>
          </button>
          <button type="button" onClick={onOpenFeedback} className="btn-tactile inline-flex items-center gap-1.5 px-3.5 h-11 rounded-xl border border-heritage-ivory/15 bg-heritage-ink text-xs font-semibold text-heritage-parchment hover:text-heritage-ivory">
            <MessageSquarePlus className="w-3.5 h-3.5 text-heritage-brass" aria-hidden="true" />
            <span>{locale === 'vi' ? 'Góp ý' : 'Feedback'}</span>
          </button>
          <button type="button" onClick={() => setWalkInOpen(true)} className="btn-tactile inline-flex items-center gap-1.5 px-4 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover">
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>{t(locale, 'posAddWalkIn')}</span>
          </button>
        </div>
      </div>

      {(statusNotice || errorNotice) && (
        <p role="status" className={`text-xs rounded-xl px-3.5 py-2.5 border ${errorNotice ? 'bg-heritage-oxbloodSoft border-heritage-oxblood text-red-200' : 'bg-heritage-sageSoft border-heritage-sage/40 text-heritage-ivory'}`}>
          {errorNotice ?? statusNotice}
        </p>
      )}

      {/* 3-Column Operational Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-4">
          <PosChairGrid
            locale={locale}
            branchChairs={branchChairs}
            selectedChairId={selectedChair?.id ?? ''}
            waitingBookings={waitingBookings}
            staff={staff}
            onSelectChair={(id) => {
              setSelectedChairId(id);
              openChairSheetIfCompact();
            }}
            onSeatBooking={(bk) => void handleSeatBooking(bk)}
          />
        </div>
        <div className="hidden lg:block lg:col-span-4">
          <PosChairTicketPanel
            locale={locale}
            selectedChair={selectedChair}
            services={services}
            branchStylists={branchStylists}
            allowCustomPricing={modules.allowCustomPricing}
            hideHeading
            onUpdateChair={updateSelectedChair}
            onAddItem={handleAddItem}
            onAddCustomItem={handleAddCustomItem}
            onRemoveItem={async (id) => {
              if (!selectedChair || selectedChair.items.length <= 1) return;
              await updateSelectedChair({ items: selectedChair.items.filter((i) => i.id !== id) });
            }}
            onAssistantChange={async (itemId, assistantId) => {
              if (!selectedChair) return;
              await updateSelectedChair({ items: selectedChair.items.map((it) => it.id === itemId ? { ...it, assistantStaffId: assistantId || null } : it) });
            }}
            onStartChemicalTimer={async () => {
              if (!selectedChair) return;
              await updateSelectedChair({ status: 'chemical_processing', chemicalEndsAtIso: new Date(Date.now() + 40 * 60_000).toISOString() });
              showToast(`Ghế ${selectedChair.chairNumber} chuyển trạng thái ủ thuốc 40 phút.`);
            }}
            onSendToCashier={async () => {
              if (!selectedChair) return;
              try {
                const tk = await submitChairToCashier(selectedChair.id, session);
                setBillFilter('pending');
                setMobileChairSheetOpen(false);
                tactileAudio.playSuccess();
                showToast(`Đã chốt ${tk.receiptCode} sang Thu Ngân.`);
                onDataChanged();
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'Lỗi chốt ghế.', true);
              }
            }}
            onOpenWalkIn={() => setWalkInOpen(true)}
          />
        </div>
        <div className="lg:col-span-4">
          <PosCashierDesk
            locale={locale}
            session={session}
            branchTickets={branchTickets}
            todayPaidRevenue={todayPaidRevenue}
            billFilter={billFilter}
            selectedMethod={selectedMethod}
            splitCash={splitCash}
            splitCard={splitCard}
            isOnline={isOnline}
            openShift={openShift}
            branchInventory={branchInventory}
            onChangeFilter={setBillFilter}
            onChangeMethod={setSelectedMethod}
            onChangeSplitCash={setSplitCash}
            onChangeSplitCard={setSplitCard}
            onSettleTicket={(tk) => void handleSettleTicket(tk)}
            onPrintTicket={(id) => setPrintTicketId(id)}
            onRefundTicket={(tk) => void refundPaidTicketAtomic(tk.id, 'Hoàn hủy theo yêu cầu quản lý', session).then(() => { showToast(`Đã hoàn tiền ${tk.receiptCode}.`); onDataChanged(); }).catch((e) => showToast(e instanceof Error ? e.message : 'Lỗi hoàn tiền.', true))}
            onOpenShift={async (cash) => {
              if (!activeBranch) return;
              try {
                await openCashShiftAtomic(activeBranch.id, cash, session);
                void pushShiftOperation({ action: 'open', branchId: activeBranch.id, openingCashVnd: cash });
                showToast(`Đã mở ca két tiền đầu ca ${formatVnd(cash)}.`);
                onDataChanged();
              } catch (e) { showToast(e instanceof Error ? e.message : 'Không thể mở ca.', true); }
            }}
            onCloseShift={async (shiftId, counted, note) => {
              if (!activeBranch) return;
              try {
                const closed = await closeCashShiftAtomic(shiftId, counted, note, session);
                void pushShiftOperation({ action: 'close', branchId: activeBranch.id, shiftId, countedCashVnd: counted, note });
                showToast(`Đã chốt ca két tiền (Chênh lệch: ${formatVnd(closed.varianceVnd ?? 0)}).`);
                onDataChanged();
              } catch (e) { showToast(e instanceof Error ? e.message : 'Không thể chốt ca.', true); }
            }}
            onRestockItem={async (invId, qty) => {
              try {
                await restockInventoryItem(invId, qty, session);
                showToast('Đã nhập thêm +5 sản phẩm vào tồn kho chi nhánh.');
                onDataChanged();
              } catch (e) { showToast(e instanceof Error ? e.message : 'Lỗi nhập kho.', true); }
            }}
          />
        </div>
      </div>

      {/* Mobile Chair Ticket Bottom Sheet (< 1024px ONLY: never portals onto Desktop 3-col POS) */}
      <PortalModal
        open={mobileChairSheetOpen && Boolean(selectedChair) && (typeof window === 'undefined' || window.innerWidth < 1024)}
        title={selectedChair ? `Ghế #${selectedChair.chairNumber}${selectedChair.clientName ? ` — ${selectedChair.clientName}` : ''}` : 'Chi tiết ghế'}
        onClose={() => setMobileChairSheetOpen(false)}
        maxWidthClass="max-w-lg"
      >
          <PosChairTicketPanel
            locale={locale}
            selectedChair={selectedChair}
            services={services}
            branchStylists={branchStylists}
            allowCustomPricing={modules.allowCustomPricing}
            hideHeading
            onUpdateChair={updateSelectedChair}
            onAddItem={handleAddItem}
            onAddCustomItem={handleAddCustomItem}
            onRemoveItem={async (id) => {
              if (!selectedChair || selectedChair.items.length <= 1) return;
              await updateSelectedChair({ items: selectedChair.items.filter((i) => i.id !== id) });
            }}
            onAssistantChange={async (itemId, assistantId) => {
              if (!selectedChair) return;
              await updateSelectedChair({ items: selectedChair.items.map((it) => it.id === itemId ? { ...it, assistantStaffId: assistantId || null } : it) });
            }}
            onStartChemicalTimer={async () => {
              if (!selectedChair) return;
              await updateSelectedChair({ status: 'chemical_processing', chemicalEndsAtIso: new Date(Date.now() + 40 * 60_000).toISOString() });
              showToast(`Ghế ${selectedChair.chairNumber} chuyển trạng thái ủ thuốc 40 phút.`);
            }}
            onSendToCashier={async () => {
              if (!selectedChair) return;
              try {
                const tk = await submitChairToCashier(selectedChair.id, session);
                setBillFilter('pending');
                setMobileChairSheetOpen(false);
                tactileAudio.playSuccess();
                showToast(`Đã chốt ${tk.receiptCode} sang Thu Ngân.`);
                onDataChanged();
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'Lỗi chốt ghế.', true);
              }
            }}
            onOpenWalkIn={() => {
              setMobileChairSheetOpen(false);
              setWalkInOpen(true);
            }}
          />
        </PortalModal>

      {/* Walk-In Modal */}
      <PortalModal open={walkInOpen} title={t(locale, 'posAddWalkIn')} onClose={() => setWalkInOpen(false)}>
        <form onSubmit={handleAddWalkIn} className="space-y-3">
          <input id="walkin-name" name="walkInName" aria-label="Tên khách vãng lai" type="text" value={walkInName} onChange={(e) => setWalkInName(e.target.value)} placeholder="Tên khách vãng lai (để trống = Khách vãng lai)" className="w-full h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory" />
          <input id="walkin-phone" name="walkInPhone" aria-label="Số điện thoại khách vãng lai" type="tel" value={walkInPhone} onChange={(e) => setWalkInPhone(e.target.value)} placeholder="SĐT (tùy chọn)" className="w-full h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm font-mono text-heritage-ivory" />
          <select id="walkin-service" name="walkInService" aria-label="Chọn dịch vụ" value={walkInServiceId} onChange={(e) => setWalkInServiceId(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory">
            {services.map((s) => <option key={s.id} value={s.id}>{s.nameVi} ({formatVnd(s.price)})</option>)}
          </select>
          <select id="walkin-stylist" name="walkInStylist" aria-label="Chọn thợ cắt" value={walkInStylistId} onChange={(e) => setWalkInStylistId(e.target.value)} className="w-full h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory">
            {branchStylists.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <label className="flex items-center gap-2 text-xs text-heritage-parchment cursor-pointer">
            <input type="checkbox" checked={walkInWarranty} onChange={(e) => setWalkInWarranty(e.target.checked)} className="w-4 h-4 accent-[#C89D54]" />
            <span>Phiếu bảo hành chỉnh form 3 ngày — 0₫</span>
          </label>
          <button type="submit" className="btn-tactile w-full h-11 rounded-xl bg-heritage-brass text-heritage-ink text-sm font-bold hover:bg-heritage-brassHover">
            {t(locale, 'posSeatOnChair')}
          </button>
        </form>
      </PortalModal>

      <ReceiptPrintModal
        open={Boolean(receiptDoc)}
        locale={locale}
        doc={receiptDoc}
        onClose={() => setPrintTicketId(null)}
        onPrinted={() => {
          if (printTicket) {
            void incrementReceiptReprint(printTicket.id, session).then(onDataChanged);
          }
        }}
      />
    </div>
  );
};
