import React, { useMemo, useState } from 'react';
import { Check, Gift, RotateCw, Sparkles } from 'lucide-react';
import { Locale } from '../core/types';
import { getVnBusinessDate } from '../core/time';

interface DailyFortuneCard3DProps {
  locale: Locale;
  applied: boolean;
  disabled?: boolean;
  onApplyVoucher: (code: string) => void;
}

const FORTUNES = [
  {
    titleVi: 'Quẻ Đại Cát — Phong Độ Lên Hương',
    titleEn: 'Prime Fortune — Sharp Presence',
    quoteVi: 'Một đường Fade chuẩn chỉnh mở đầu tuần mới thuận lợi, gặp quý nhân và chốt việc gọn gàng.',
    quoteEn: 'A crisp fade opens doors with quiet confidence and sharp momentum all week.',
  },
  {
    titleVi: 'Quẻ Huynh Đệ — Tín Nghĩa Vững Bền',
    titleEn: 'Brotherhood — Loyalty & Respect',
    quoteVi: 'Giữ tâm vững, giữ dáng gọn. Đường tóc sạch sẽ mang lại năng lượng tích cực cho mọi cuộc hẹn.',
    quoteEn: 'Respect the craft, hold your ground. A clean cut brings calm command to every meeting.',
  },
  {
    titleVi: 'Quẻ Tài Lộc — Cắt Tóc Đổi Vận',
    titleEn: 'Prosperity — Fresh Cut Momentum',
    quoteVi: 'Gội sạch bụi đường bằng khăn nóng tinh dầu, đón vận khí mới hanh thông và bứt phá.',
    quoteEn: 'Wash off yesterday with a hot-towel finish and step into fresh momentum.',
  },
  {
    titleVi: 'Quẻ Đỉnh Phong — Bàn Tay Nghệ Nhân',
    titleEn: 'Craft Peak — Artisan Precision',
    quoteVi: 'Sự chỉn chu ở từng đường kẻ nhỏ nhất tạo nên khí chất khác biệt của người đàn ông bản lĩnh.',
    quoteEn: 'Precision in the smallest line separates ordinary from unmistakable presence.',
  },
];

export const DailyFortuneCard3D: React.FC<DailyFortuneCard3DProps> = ({
  locale,
  applied,
  disabled,
  onApplyVoucher,
}) => {
  const today = getVnBusinessDate();
  const [flipped, setFlipped] = useState(applied);

  const fortune = useMemo(() => {
    const seed = today.split('-').reduce((acc, part) => acc + Number.parseInt(part, 10), 0);
    return FORTUNES[seed % FORTUNES.length] ?? FORTUNES[0];
  }, [today]);

  const handleFlip = () => {
    if (disabled || flipped) return;
    setFlipped(true);
    onApplyVoucher('LIEM20K');
  };

  return (
    <div style={{ perspective: '1000px' }} className="w-full">
      <div
        style={{
          transformStyle: 'preserve-3d',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          transition: 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="relative w-full min-h-[118px]"
      >
        {/* Front Face */}
        <div
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          className="w-full rounded-2xl border border-heritage-brass/35 bg-heritage-ink/95 p-3.5 flex flex-col justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-heritage-brass/15 border border-heritage-brass/40 text-heritage-brass flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-heritage-ivory leading-snug">
                {locale === 'vi' ? 'Rút Quẻ Đầu Ngày — Giảm 20.000₫' : 'Daily Fortune — 20,000 VND Off'}
              </p>
              <p className="text-xs text-heritage-parchment mt-0.5">
                {locale === 'vi'
                  ? 'Áp mã LIEM20K (tối đa 1 lần / SĐT / ngày).'
                  : 'Auto-applies LIEM20K (1 redemption per phone/day).'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={disabled || flipped}
            onClick={handleFlip}
            className="btn-tactile w-full inline-flex items-center justify-center gap-2 px-4 h-11 rounded-xl bg-heritage-walnut border border-heritage-brass/50 text-heritage-brass text-xs font-bold hover:bg-heritage-brass hover:text-heritage-ink disabled:opacity-40"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            <span>{locale === 'vi' ? 'Lật Quẻ Nhận Ưu Đãi' : 'Flip Card For Discount'}</span>
          </button>
        </div>

        {/* Back Face (3D Rotated) */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
          className="absolute inset-0 rounded-2xl border border-heritage-brass/60 bg-gradient-to-br from-heritage-walnut via-heritage-leather to-heritage-ink p-3.5 flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-heritage-brass min-w-0">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-display text-xs font-bold truncate">
                {locale === 'vi' ? fortune.titleVi : fortune.titleEn}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-heritage-sageSoft border border-heritage-sage/40 text-heritage-sage font-mono text-[11px] font-bold shrink-0">
              <Check className="w-3 h-3" aria-hidden="true" />
              <span>LIEM20K</span>
            </span>
          </div>
          <p className="text-xs text-heritage-parchment leading-relaxed line-clamp-3">
            {locale === 'vi' ? fortune.quoteVi : fortune.quoteEn}
          </p>
        </div>
      </div>
    </div>
  );
};
