import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Lock, Package, Plus, Printer, RotateCcw, Unlock } from 'lucide-react';
import { AuthSession, CashShift, InventoryItem, Locale, PaymentMethod, PosTicket } from '../../core/types';
import { canSettleCashier } from '../../core/auth';
import { formatVnd } from '../../core/time';
import { t } from '../../core/i18n';

interface PosCashierDeskProps {
  locale: Locale;
  session: AuthSession;
  branchTickets: PosTicket[];
  todayPaidRevenue: number;
  billFilter: 'pending' | 'paid' | 'all';
  selectedMethod: PaymentMethod;
  splitCash: string;
  splitCard: string;
  isOnline: boolean;
  openShift: CashShift | null;
  branchInventory: InventoryItem[];
  onChangeFilter: (f: 'pending' | 'paid' | 'all') => void;
  onChangeMethod: (m: PaymentMethod) => void;
  onChangeSplitCash: (v: string) => void;
  onChangeSplitCard: (v: string) => void;
  onSettleTicket: (ticket: PosTicket) => void;
  onPrintTicket: (ticketId: string) => void;
  onRefundTicket: (ticket: PosTicket) => void;
  onOpenShift: (openingCash: number) => Promise<void>;
  onCloseShift: (shiftId: string, countedCash: number, note: string) => Promise<void>;
  onRestockItem: (inventoryId: string, addQty: number) => Promise<void>;
}

export const PosCashierDesk: React.FC<PosCashierDeskProps> = ({
  locale,
  session,
  branchTickets,
  todayPaidRevenue,
  billFilter,
  selectedMethod,
  splitCash,
  splitCard,
  isOnline,
  openShift,
  branchInventory,
  onChangeFilter,
  onChangeMethod,
  onChangeSplitCash,
  onChangeSplitCard,
  onSettleTicket,
  onPrintTicket,
  onRefundTicket,
  onOpenShift,
  onCloseShift,
  onRestockItem,
}) => {
  const [openingCashInput, setOpeningCashInput] = useState('1000000');
  const [countedCashInput, setCountedCashInput] = useState('');
  const [closeNote, setCloseNote] = useState('');
  const [shiftPanelOpen, setShiftPanelOpen] = useState(false);

  const canCashier = canSettleCashier(session);
  const canRefund = session.role === 'super_admin' || session.role === 'boss' || session.role === 'store_manager';

  const handleOpenShiftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.max(0, Number.parseInt(openingCashInput, 10) || 0);
    await onOpenShift(val);
    setShiftPanelOpen(false);
  };

  const handleCloseShiftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!openShift) return;
    const val = Math.max(0, Number.parseInt(countedCashInput, 10) || 0);
    await onCloseShift(openShift.id, val, closeNote);
    setCountedCashInput('');
    setCloseNote('');
    setShiftPanelOpen(false);
  };

  return (
    <div className="space-y-4">
      <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
              <span>{t(locale, 'posCashierTitle')}</span>
            </h2>
            <p className="text-xs text-heritage-parchment num-tabular">
              {t(locale, 'posTodayCollected')}: <strong className="font-mono text-heritage-sage">{formatVnd(todayPaidRevenue)}</strong>
            </p>
          </div>
          {canCashier && (
            <button
              type="button"
              onClick={() => setShiftPanelOpen((v) => !v)}
              className={`btn-tactile inline-flex items-center gap-1.5 px-3.5 h-11 rounded-xl border text-xs font-bold ${
                openShift
                  ? 'border-heritage-sage/50 bg-heritage-sageSoft/40 text-heritage-ivory'
                  : 'border-heritage-brass/40 bg-heritage-walnut text-heritage-brass'
              }`}
            >
              {openShift ? <Unlock className="w-3.5 h-3.5 text-heritage-sage" aria-hidden="true" /> : <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{openShift ? (locale === 'vi' ? 'Ca két đang mở' : 'Shift Open') : (locale === 'vi' ? 'Mở ca két tiền' : 'Open Shift')}</span>
            </button>
          )}
        </div>

        {/* Cash Shift Drawer Reconciliation Panel */}
        {shiftPanelOpen && canCashier && (
          <div className="p-3 rounded-xl bg-heritage-ink border border-heritage-brass/30 space-y-2.5">
            {!openShift ? (
              <form onSubmit={handleOpenShiftSubmit} className="space-y-2">
                <p className="text-xs font-bold text-heritage-ivory">
                  {locale === 'vi' ? 'Mở Ca Két Tiền Mặt Đầu Ca' : 'Open Cash Drawer Shift'}
                </p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={openingCashInput}
                    onChange={(e) => setOpeningCashInput(e.target.value)}
                    placeholder="Tiền mặt đầu ca (₫)"
                    className="flex-1 h-9 px-2.5 rounded-lg bg-heritage-leather border border-heritage-ivory/15 text-xs font-mono text-heritage-ivory"
                  />
                  <button type="submit" className="btn-tactile px-3 h-9 rounded-lg bg-heritage-brass text-heritage-ink text-xs font-bold">
                    {locale === 'vi' ? 'Mở Ca' : 'Open'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCloseShiftSubmit} className="space-y-2">
                <p className="text-xs font-bold text-heritage-ivory">
                  {locale === 'vi' ? 'Chốt Ca & Đối Soát Két Tiền' : 'Close & Reconcile Cash Drawer'}
                </p>
                <p className="text-[11px] text-heritage-parchment font-mono">
                  Đầu ca: {formatVnd(openShift.openingCashVnd)} · Mở lúc {new Date(openShift.openedAtIso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                </p>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  required
                  value={countedCashInput}
                  onChange={(e) => setCountedCashInput(e.target.value)}
                  placeholder={locale === 'vi' ? 'Nhập tiền mặt thực đếm trong két (₫)' : 'Counted cash in drawer (VND)'}
                  className="w-full h-9 px-2.5 rounded-lg bg-heritage-leather border border-heritage-ivory/15 text-xs font-mono text-heritage-ivory"
                />
                <input
                  type="text"
                  value={closeNote}
                  onChange={(e) => setCloseNote(e.target.value)}
                  placeholder={locale === 'vi' ? 'Ghi chú bàn giao ca (tùy chọn)' : 'Shift handover note'}
                  className="w-full h-9 px-2.5 rounded-lg bg-heritage-leather border border-heritage-ivory/15 text-xs text-heritage-ivory"
                />
                <button type="submit" className="btn-tactile w-full h-9 rounded-lg bg-heritage-brass text-heritage-ink text-xs font-bold">
                  {locale === 'vi' ? 'Xác Nhận Chốt Ca' : 'Confirm Close Shift'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Filter & Tender Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg bg-heritage-ink border border-heritage-ivory/10 p-0.5 text-xs">
            {([['pending', t(locale, 'posFilterPending')], ['paid', t(locale, 'posFilterPaid')], ['all', t(locale, 'posFilterAll')]] as const).map(([f, label]) => (
              <button
                key={f}
                type="button"
                onClick={() => onChangeFilter(f)}
                className={`px-3 h-10 rounded-lg font-semibold ${billFilter === f ? 'bg-heritage-brass text-heritage-ink' : 'text-heritage-parchment'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {([['vietqr', t(locale, 'posPayVietQr')], ['cash', t(locale, 'posPayCash')], ['card', t(locale, 'posPayCard')], ['split', t(locale, 'posPaySplit')]] as const).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeMethod(m)}
              className={`btn-tactile h-11 rounded-xl border text-xs font-semibold ${
                selectedMethod === m
                  ? 'bg-heritage-walnut border-heritage-brass text-heritage-brass'
                  : 'bg-heritage-ink border-heritage-ivory/10 text-heritage-parchment'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {selectedMethod === 'split' && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-heritage-parchment mb-1">{t(locale, 'posSplitCashLabel')}</label>
              <input type="number" min={0} step={10000} value={splitCash} onChange={(e) => onChangeSplitCash(e.target.value)} className="w-full h-9 px-2.5 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-xs font-mono text-heritage-ivory" />
            </div>
            <div>
              <label className="block text-[11px] text-heritage-parchment mb-1">{t(locale, 'posSplitCardLabel')}</label>
              <input type="number" min={0} step={10000} value={splitCard} onChange={(e) => onChangeSplitCard(e.target.value)} className="w-full h-9 px-2.5 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-xs font-mono text-heritage-ivory" />
            </div>
          </div>
        )}

        {!isOnline && (selectedMethod === 'vietqr' || selectedMethod === 'split') && (
          <p className="text-xs text-amber-200 bg-amber-950/40 border border-amber-500/40 rounded-xl px-3 py-2">
            {t(locale, 'posOfflineQrWarn')}
          </p>
        )}

        {/* Tickets List */}
        {branchTickets.length === 0 ? (
          <p className="text-xs text-heritage-parchment py-4 text-center">{t(locale, 'posNoBills')}</p>
        ) : (
          <ul className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {branchTickets.map((tk) => (
              <li key={tk.id} className="p-3 rounded-xl bg-heritage-ink border border-heritage-ivory/12 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-heritage-brass">{tk.receiptCode}</p>
                    <p className="text-xs font-bold text-heritage-ivory truncate">{tk.customerName}</p>
                    <p className="text-[11px] text-heritage-parchment truncate">
                      {tk.items.map((it) => it.nameVi).join(', ')}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-bold text-heritage-ivory num-tabular">{formatVnd(tk.totalAmount)}</p>
                    <span className={`inline-block text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                      tk.status === 'paid' ? 'bg-heritage-sageSoft text-heritage-sage' : tk.status === 'refunded' ? 'bg-heritage-oxbloodSoft text-red-200' : 'bg-heritage-walnut text-heritage-brass'
                    }`}>
                      {tk.status}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(tk.status === 'checkout_pending' || tk.status === 'payment_pending') && canCashier && (
                    <button
                      type="button"
                      onClick={() => onSettleTicket(tk)}
                      className="btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 h-11 px-3 rounded-xl bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t(locale, 'posConfirmCollect')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onPrintTicket(tk.id)}
                    className="btn-tactile inline-flex items-center justify-center gap-1 h-9 px-3 rounded-lg border border-heritage-ivory/15 bg-heritage-leather text-xs font-semibold text-heritage-ivory hover:border-heritage-brass"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t(locale, 'posPrintBill')}</span>
                  </button>
                  {tk.status === 'paid' && canRefund && (
                    <button
                      type="button"
                      onClick={() => onRefundTicket(tk)}
                      className="btn-tactile inline-flex items-center justify-center gap-1 h-9 px-2.5 rounded-lg border border-heritage-oxblood bg-heritage-oxbloodSoft text-xs font-semibold text-red-200"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t(locale, 'posRefund')}</span>
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Branch Retail Inventory Stock Widget */}
      <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-2.5">
        <h3 className="font-display text-sm font-bold text-heritage-ivory flex items-center gap-2">
          <Package className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
          <span>{locale === 'vi' ? 'Tồn Kho Mỹ Phẩm Tại Chi Nhánh (Tự Trừ Khi Thu)' : 'Branch Retail Stock (Auto-Deduct)'}</span>
        </h3>
        {branchInventory.length === 0 ? (
          <p className="text-xs text-heritage-parchment">Chưa có mã tồn kho cho chi nhánh này.</p>
        ) : (
          <ul className="space-y-2">
            {branchInventory.map((inv) => {
              const low = inv.qtyOnHand <= inv.lowStockThreshold;
              return (
                <li key={inv.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-heritage-ink border border-heritage-ivory/10">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-heritage-ivory truncate">{inv.skuName}</p>
                    <p className={`text-[11px] font-mono ${low ? 'text-red-300 font-bold' : 'text-heritage-parchment'}`}>
                      {locale === 'vi' ? 'Còn lại:' : 'On hand:'} {inv.qtyOnHand} {low ? '· SẮP HẾT' : ''}
                    </p>
                  </div>
                  {canCashier && (
                    <button
                      type="button"
                      onClick={() => void onRestockItem(inv.id, 5)}
                      className="btn-tactile inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-heritage-walnut border border-heritage-brass/30 text-xs font-bold text-heritage-brass shrink-0"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      <span>+5</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
