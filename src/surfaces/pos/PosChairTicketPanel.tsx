import React, { useState } from 'react';
import { Camera, Plus, Send, ShieldCheck, Timer, Trash2 } from 'lucide-react';
import { ChairState, Locale, ServiceItem, StaffAccount } from '../../core/types';
import { compactHaircutPhoto } from '../../core/imageCompactor';
import { formatVnd } from '../../core/time';
import { t } from '../../core/i18n';

interface PosChairTicketPanelProps {
  locale: Locale;
  selectedChair: ChairState | null;
  services: ServiceItem[];
  branchStylists: StaffAccount[];
  allowCustomPricing: boolean;
  hideHeading?: boolean;
  onUpdateChair: (patch: Partial<ChairState>) => Promise<void>;
  onAddItem: (service: ServiceItem) => Promise<void>;
  onAddCustomItem: (nameVi: string, price: number) => Promise<void>;
  onRemoveItem: (itemId: string) => Promise<void>;
  onAssistantChange: (itemId: string, assistantId: string) => Promise<void>;
  onStartChemicalTimer: () => Promise<void>;
  onSendToCashier: () => Promise<void>;
  onOpenWalkIn: () => void;
}

const TIP_PRESETS = [0, 20000, 50000, 100000] as const;

export const PosChairTicketPanel: React.FC<PosChairTicketPanelProps> = ({
  locale,
  selectedChair,
  services,
  branchStylists,
  allowCustomPricing,
  hideHeading = false,
  onUpdateChair,
  onAddItem,
  onAddCustomItem,
  onRemoveItem,
  onAssistantChange,
  onStartChemicalTimer,
  onSendToCashier,
  onOpenWalkIn,
}) => {
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);

  if (!selectedChair) {
    return (
      <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-6 text-center text-sm text-heritage-parchment">
        {t(locale, 'posNoChairSelected')}
      </section>
    );
  }

  const isActive = selectedChair.status === 'serving' || selectedChair.status === 'chemical_processing';
  const chairSubtotal = selectedChair.isWarranty
    ? 0
    : selectedChair.items.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);

  const handlePhotoUpload = async (slot: 'beforePhotoUrl' | 'afterPhotoUrl', file?: File | null) => {
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await compactHaircutPhoto(file, 720, 0.78);
      await onUpdateChair({ [slot]: dataUrl });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleAddCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number.parseInt(customPrice, 10);
    if (!customName.trim() || !Number.isFinite(price) || price < 0) return;
    await onAddCustomItem(customName.trim(), price);
    setCustomName('');
    setCustomPrice('');
  };

  return (
    <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-heritage-ivory/10">
        <div>
          {!hideHeading && (
            <h2 className="font-display text-lg font-bold text-heritage-ivory">
              {locale === 'vi' ? `Ghế #${selectedChair.chairNumber}` : `Chair #${selectedChair.chairNumber}`}
              {selectedChair.clientName ? ` — ${selectedChair.clientName}` : ''}
            </h2>
          )}
          <p className="text-xs text-heritage-parchment font-mono">
            {selectedChair.clientPhone
              ? selectedChair.clientPhone
              : isActive
                ? (locale === 'vi' ? 'Khách vãng lai · Chưa ghi SĐT' : 'Walk-in · No phone')
                : (locale === 'vi' ? 'Chưa có khách trên ghế' : 'Available chair')}
          </p>
        </div>
        {isActive && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void onUpdateChair({ isVip: !selectedChair.isVip })}
              className={`btn-tactile px-3 h-11 rounded-xl text-xs font-bold border ${
                selectedChair.isVip
                  ? 'bg-heritage-brass text-heritage-ink border-heritage-brass'
                  : 'bg-heritage-ink text-heritage-parchment border-heritage-ivory/15'
              }`}
            >
              {t(locale, 'posVipToggle')}
            </button>
            <button
              type="button"
              onClick={() => void onUpdateChair({ isWarranty: !selectedChair.isWarranty })}
              className={`btn-tactile inline-flex items-center gap-1 px-3 h-11 rounded-xl text-xs font-bold border ${
                selectedChair.isWarranty
                  ? 'bg-heritage-sageSoft text-heritage-ivory border-heritage-sage'
                  : 'bg-heritage-ink text-heritage-parchment border-heritage-ivory/15'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t(locale, 'posWarrantyToggle')}</span>
            </button>
          </div>
        )}
      </div>

      {!isActive ? (
        <div className="py-8 text-center space-y-3">
          <p className="text-sm text-heritage-parchment">
            {locale === 'vi'
              ? 'Ghế đang trống. Chọn khách từ hàng chờ bên trái hoặc tiếp khách vãng lai ngay.'
              : 'Chair is ready. Seat a waiting booking or add a walk-in client.'}
          </p>
          <button
            type="button"
            onClick={onOpenWalkIn}
            className="btn-tactile px-5 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-sm font-bold hover:bg-heritage-brassHover"
          >
            {t(locale, 'posAddWalkIn')}
          </button>
        </div>
      ) : (
        <>
          {/* Client DNA & Before/After Haircut Photos */}
          <div className="space-y-2.5">
            <label htmlFor={hideHeading ? 'pos-crm-note-mobile' : 'pos-crm-note'} className="block text-xs font-semibold text-heritage-parchment">
              {t(locale, 'posClientDna')}
            </label>
            <input
              id={hideHeading ? 'pos-crm-note-mobile' : 'pos-crm-note'}
              name="crmNote"
              type="text"
              value={selectedChair.crmNote}
              onChange={(e) => void onUpdateChair({ crmNote: e.target.value })}
              placeholder={locale === 'vi' ? 'Chất tóc, độ fade, hướng xoáy, nước uống...' : 'Hair texture, fade guard, drink...'}
              className="w-full h-10 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-xs text-heritage-ivory"
            />

            {/* Before / After Haircut Photos (WebP Compacted in IndexedDB) */}
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ['beforePhotoUrl', locale === 'vi' ? 'Ảnh Trước Cắt' : 'Before Photo'],
                  ['afterPhotoUrl', locale === 'vi' ? 'Ảnh Sau Cắt' : 'After Photo'],
                ] as const
              ).map(([field, label]) => {
                const src = selectedChair[field];
                return (
                  <label
                    key={field}
                    className="relative flex flex-col items-center justify-center h-24 rounded-xl border border-dashed border-heritage-ivory/20 bg-heritage-ink overflow-hidden cursor-pointer hover:border-heritage-brass/60"
                  >
                    {src ? (
                      <img src={src} alt={label} className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-heritage-parchment">
                        <Camera className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
                        <span className="text-[11px] font-medium">{photoBusy ? '...' : label}</span>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="sr-only"
                      onChange={(e) => void handlePhotoUpload(field, e.target.files?.[0])}
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {/* Ticket Line Items + Assistant 30% Split */}
          <div className="space-y-2">
            {selectedChair.items.map((item) => (
              <div key={item.id} className="p-2.5 rounded-xl bg-heritage-ink border border-heritage-ivory/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-heritage-ivory truncate">{item.nameVi}</p>
                    <p className="font-mono text-xs text-heritage-brass num-tabular">
                      {selectedChair.isWarranty ? '0 ₫ (Bảo hành)' : formatVnd(item.unitPrice * item.qty)}
                    </p>
                  </div>
                  {selectedChair.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => void onRemoveItem(item.id)}
                      aria-label="Xóa mục"
                      className="w-8 h-8 rounded-lg text-heritage-parchment hover:text-red-300 hover:bg-heritage-oxbloodSoft inline-flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
                  <label htmlFor={`${hideHeading ? 'm-' : ''}pos-asst-${item.id}`} className="text-xs text-heritage-parchment shrink-0">
                    {t(locale, 'posAssistantLabel')}:
                  </label>
                  <select
                    id={`${hideHeading ? 'm-' : ''}pos-asst-${item.id}`}
                    name={`assistant-${item.id}`}
                    value={item.assistantStaffId ?? ''}
                    onChange={(e) => void onAssistantChange(item.id, e.target.value)}
                    className="w-full sm:flex-1 min-w-0 h-11 pl-2.5 pr-8 truncate rounded-xl bg-heritage-leather border border-heritage-ivory/15 text-xs text-heritage-ivory"
                  >
                    <option value="">{t(locale, 'posNoneAssistant')}</option>
                    {branchStylists
                      .filter((s) => s.id !== item.performerStaffId)
                      .map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                  </select>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Add Service / Retail Chips */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-heritage-parchment">{t(locale, 'posAddService')}</p>
            <div className="flex flex-wrap gap-1.5">
              {services.map((srv) => (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => void onAddItem(srv)}
                  className="btn-tactile inline-flex items-center gap-1 px-3 h-11 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-xs text-heritage-ivory hover:border-heritage-brass"
                >
                  <Plus className="w-3 h-3 text-heritage-brass" aria-hidden="true" />
                  <span>{srv.nameVi}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Price Item (when enabled in HQ Module Toggles) */}
          {allowCustomPricing && (
            <form onSubmit={handleAddCustomSubmit} className="grid grid-cols-12 gap-2 pt-1">
              <input
                id={`${hideHeading ? 'm-' : ''}pos-custom-name`}
                name="customServiceName"
                aria-label={locale === 'vi' ? 'Tên dịch vụ hoặc phụ thu tùy chỉnh' : 'Custom service name'}
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={locale === 'vi' ? 'Dịch vụ / Phụ thu tùy chỉnh...' : 'Custom add-on...'}
                className="col-span-6 h-9 px-2.5 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-xs text-heritage-ivory"
              />
              <input
                id={`${hideHeading ? 'm-' : ''}pos-custom-price`}
                name="customServicePrice"
                aria-label={locale === 'vi' ? 'Giá dịch vụ tùy chỉnh' : 'Custom service price'}
                type="number"
                min={0}
                step={10000}
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                placeholder="Giá (₫)"
                className="col-span-4 h-9 px-2.5 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-xs font-mono text-heritage-ivory"
              />
              <button
                type="submit"
                className="col-span-2 h-9 rounded-lg bg-heritage-walnut border border-heritage-brass/40 text-xs font-bold text-heritage-brass hover:bg-heritage-espresso"
              >
                +
              </button>
            </form>
          )}

          {/* Tip Presets */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-heritage-parchment">{t(locale, 'posTipLabel')}</p>
            <div className="grid grid-cols-4 gap-1.5">
              {TIP_PRESETS.map((tip) => (
                <button
                  key={tip}
                  type="button"
                  onClick={() => void onUpdateChair({ tipAmount: tip })}
                  className={`btn-tactile h-11 rounded-xl border text-xs font-mono font-semibold num-tabular ${
                    selectedChair.tipAmount === tip
                      ? 'bg-heritage-brass text-heritage-ink border-heritage-brass'
                      : 'bg-heritage-ink text-heritage-ivory border-heritage-ivory/15'
                  }`}
                >
                  {tip === 0 ? '0₫' : `+${tip / 1000}k`}
                </button>
              ))}
            </div>
          </div>

          {/* Chair Total + Sticky Actions (always reachable without scrolling) */}
          <div className="sticky bottom-0 -mx-4 px-4 pt-3 pb-1 bg-heritage-leather/98 backdrop-blur-md border-t border-heritage-ivory/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-heritage-parchment">{t(locale, 'totalEstimate')}</span>
              <span className="font-mono text-xl font-bold text-heritage-brass num-tabular">
                {formatVnd(chairSubtotal + selectedChair.tipAmount)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void onStartChemicalTimer()}
                className="btn-tactile inline-flex items-center justify-center gap-1.5 h-11 rounded-xl border border-amber-400/40 bg-amber-950/30 text-xs font-bold text-amber-200"
              >
                <Timer className="w-4 h-4" aria-hidden="true" />
                <span>{t(locale, 'posChemicalTimer')}</span>
              </button>
              <button
                type="button"
                onClick={() => void onSendToCashier()}
                className="btn-tactile inline-flex items-center justify-center gap-1.5 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{t(locale, 'posSendCashier')}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
