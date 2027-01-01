import React, { useMemo, useState } from 'react';
import { Check, Clapperboard, Copy, Film } from 'lucide-react';
import { ArtShowcaseItem, Locale } from '../core/types';

interface CreatorStudioSurfaceProps {
  locale: Locale;
  artShowcase: ArtShowcaseItem[];
}

export const CreatorStudioSurface: React.FC<CreatorStudioSurfaceProps> = ({ locale, artShowcase }) => {
  const [selectedArtId, setSelectedArtId] = useState(artShowcase[0]?.id ?? '');
  const [barberHandle, setBarberHandle] = useState('@liembarbershop');
  const [branchLabel, setBranchLabel] = useState('Quận 1 — 51 Đặng Dung');
  const [copied, setCopied] = useState(false);

  const selectedArt = useMemo(
    () => artShowcase.find((a) => a.id === selectedArtId) ?? artShowcase[0],
    [artShowcase, selectedArtId]
  );

  const reelScript = useMemo(() => {
    const title = selectedArt?.title ?? 'Low Skin Fade Chicano';
    return [
      `[00:00 - 00:03] HOOK: Tóc vào form chuẩn Chicano trong 35 phút — ${title}`,
      `[00:03 - 00:10] DETAIL: Cận cảnh đi tông đơ 0.0mm mượt không ngấn & cạo khăn nóng tinh dầu`,
      `[00:10 - 00:15] REVEAL: Xoay ghế 360 độ góc mặt trước — nghiêng — gáy`,
      `[CTA] Đặt lịch giữ ghế 30 giây tại ${branchLabel} · Bảo hành chỉnh form 3 ngày 0đ.`,
      `Caption: ${title} thực hiện bởi ${barberHandle}. #LiemBarberShop #ChicanoStyle #SkinFade #BarberVietnam`,
    ].join('\n');
  }, [selectedArt, barberHandle, branchLabel]);

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(reelScript);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-5">
      <section className="bg-heritage-leather/95 border border-heritage-brass/30 rounded-2xl p-5 space-y-1.5">
        <p className="text-xs font-mono text-heritage-brass uppercase tracking-wider flex items-center gap-2">
          <Clapperboard className="w-4 h-4" aria-hidden="true" />
          <span>BARBER CREATOR STUDIO · TIKTOK / REELS</span>
        </p>
        <h1 className="font-display text-2xl font-bold text-heritage-ivory">
          {locale === 'vi' ? 'Trạm Dựng Kịch Bản & Caption Lookbook Cho Thợ' : 'Barber Reel & Caption Toolkit'}
        </h1>
        <p className="text-xs sm:text-sm text-heritage-parchment">
          {locale === 'vi'
            ? 'Tạo nhanh kịch bản quay 15 giây, caption và hashtag chuẩn nhận diện thương hiệu Liêm Barber cho TikTok / Reels / CapCut.'
            : 'Generate 15-second shot lists, captions, and hashtags aligned with Liem Barber brand guidelines.'}
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="lg:col-span-5 bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
          <h2 className="font-display text-base font-bold text-heritage-ivory">1. Chọn mẫu tham chiếu</h2>
          <div className="grid grid-cols-2 gap-2">
            {artShowcase.slice(0, 6).map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelectedArtId(art.id)}
                className={`text-left rounded-xl overflow-hidden border ${
                  art.id === selectedArt?.id ? 'border-heritage-brass ring-1 ring-heritage-brass' : 'border-heritage-ivory/10'
                }`}
              >
                <img src={art.imageUrl} alt={art.title} className="w-full h-24 object-cover" />
                <p className="p-2 text-[11px] font-semibold text-heritage-ivory truncate bg-heritage-ink">{art.title}</p>
              </button>
            ))}
          </div>
          <div className="space-y-2 pt-1">
            <input type="text" value={barberHandle} onChange={(e) => setBarberHandle(e.target.value)} placeholder="Kênh TikTok / Instagram thợ" className="w-full h-10 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-xs font-mono text-heritage-ivory" />
            <input type="text" value={branchLabel} onChange={(e) => setBranchLabel(e.target.value)} placeholder="Tên chi nhánh" className="w-full h-10 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-xs text-heritage-ivory" />
          </div>
        </section>

        <section className="lg:col-span-7 bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
              <Film className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
              <span>2. Kịch bản CapCut / TikTok 15 Giây</span>
            </h2>
            <button
              type="button"
              onClick={() => void handleCopyScript()}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-heritage-brass text-heritage-ink text-xs font-bold"
            >
              {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{copied ? 'Đã sao chép' : 'Sao chép kịch bản'}</span>
            </button>
          </div>
          <pre className="p-4 rounded-xl bg-heritage-ink border border-heritage-ivory/10 text-xs font-mono text-heritage-ivory whitespace-pre-wrap leading-relaxed">
            {reelScript}
          </pre>
        </section>
      </div>
    </div>
  );
};
