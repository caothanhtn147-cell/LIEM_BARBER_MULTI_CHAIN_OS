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
    if (disabled) return;
    setFlipped(true);
    onApplyVoucher('LIEM20K');
  };

  return (
    <div className="rounded-2xl border border-heritage-brass/35 bg-heritage-ink/90 overflow-hidden">
      {!flipped ? (
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-heritage-brass/15 border border-heritage-brass/40 text-heritage-brass flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-base font-bold text-heritage-ivory">
                {locale === 'vi' ? 'Rút Quẻ Đầu Ngày — Nhận Lì Xì 20.000₫' : 'Daily Heritage Fortune — 20,000 VND Courtesy'}
              </p>
              <p className="text-xs text-heritage-parchment mt-0.5">
                {locale === 'vi'
                  ? 'Lật thẻ nhận lời chúc Chicano hôm nay và tự áp mã ưu đãi LIEM20K.'
                  : 'Flip your daily card for today’s message and automatic LIEM20K discount.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={handleFlip}
            className="btn-tactile shrink-0 inline-flex items-center justify-center gap-2 px-4 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover disabled:opacity-40"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            <span>{locale === 'vi' ? 'Lật Quẻ Ngay' : 'Flip Card'}</span>
          </button>
        </div>
      ) : (
        <div className="p-4 bg-gradient-to-br from-heritage-walnut via-heritage-leather to-heritage-ink space-y-2.5 transition-all duration-300">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-heritage-brass">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span className="font-display text-sm font-bold">
                {locale === 'vi' ? fortune.titleVi : fortune.titleEn}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-heritage-sageSoft border border-heritage-sage/40 text-heritage-sage font-mono text-xs font-bold">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>LIEM20K (-20.000₫)</span>
            </span>
          </div>
          <p className="text-xs text-heritage-parchment leading-relaxed">
            {locale === 'vi' ? fortune.quoteVi : fortune.quoteEn}
          </p>
        </div>
      )}
    </div>
  );
};
