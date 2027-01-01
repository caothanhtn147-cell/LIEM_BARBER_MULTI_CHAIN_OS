import React, { useMemo, useState } from 'react';
import { Award, Calendar, Crown, ExternalLink, Image as ImageIcon, ShieldCheck, Star } from 'lucide-react';
import { ArtShowcaseItem, HallOfFameState, Locale, ModuleSettings } from '../../core/types';
import { BRAND_PROFILE, SEED_REVIEWS, SEED_VIP_PERKS } from '../../core/seedData';
import { PortalModal } from '../../components/PortalModal';

interface ExploreHeritageTabProps {
  locale: Locale;
  artShowcase: ArtShowcaseItem[];
  hallOfFame: HallOfFameState;
  modules: ModuleSettings;
  onBookStyle: (serviceId?: string | null) => void;
}

type GalleryFilter = 'all' | 'haircut' | 'branch' | 'memory';

export const ExploreHeritageTab: React.FC<ExploreHeritageTabProps> = ({
  locale,
  artShowcase,
  hallOfFame,
  modules,
  onBookStyle,
}) => {
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [lightboxItem, setLightboxItem] = useState<ArtShowcaseItem | null>(null);

  const visibleArt = useMemo(
    () => (filter === 'all' ? artShowcase : artShowcase.filter((a) => a.category === filter)),
    [artShowcase, filter]
  );

  return (
    <div className="space-y-8">
      {/* Hall of Fame Spotlight */}
      {modules.enableHallOfFame && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-heritage-brass">
                {locale === 'vi' ? 'Bảng Vàng Vinh Danh' : 'Hall Of Fame'} · {hallOfFame.period}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-heritage-ivory">
                {locale === 'vi' ? 'Gương Mặt & Chi Nhánh Tiêu Biểu' : 'Featured Craftsmen & Flagship Branch'}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <article className="bg-heritage-leather/95 border border-heritage-brass/30 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-heritage-brass text-xs font-bold uppercase tracking-wide">
                <Crown className="w-4 h-4" aria-hidden="true" />
                <span>{locale === 'vi' ? 'Chi nhánh dẫn đầu' : 'Top Branch'}</span>
              </div>
              <h3 className="font-display text-base font-bold text-heritage-ivory">{hallOfFame.topBranchName}</h3>
              <p className="text-xs text-heritage-parchment leading-relaxed">{hallOfFame.topBranchNote}</p>
            </article>

            <article className="bg-heritage-leather/95 border border-heritage-brass/30 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-heritage-brass text-xs font-bold uppercase tracking-wide">
                <Award className="w-4 h-4" aria-hidden="true" />
                <span>{locale === 'vi' ? 'Nghệ nhân của tháng' : 'Barber Of The Month'}</span>
              </div>
              <h3 className="font-display text-base font-bold text-heritage-ivory">
                {hallOfFame.topBarberName}{' '}
                <span className="text-xs font-normal text-heritage-parchment">· {hallOfFame.topBarberBranch}</span>
              </h3>
              <p className="text-xs text-heritage-parchment leading-relaxed">{hallOfFame.topBarberNote}</p>
            </article>

            <article className="bg-heritage-leather/95 border border-heritage-brass/30 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-heritage-brass text-xs font-bold uppercase tracking-wide">
                <Star className="w-4 h-4" aria-hidden="true" />
                <span>{locale === 'vi' ? 'Được khách yêu thích' : 'Client Choice'}</span>
              </div>
              <h3 className="font-display text-base font-bold text-heritage-ivory">{hallOfFame.clientChoiceName}</h3>
              <p className="text-xs text-heritage-parchment leading-relaxed">{hallOfFame.clientChoiceNote}</p>
            </article>
          </div>
        </section>
      )}

      {/* Editorial Lookbook & Heritage Gallery */}
      {modules.enableLookbook && (
        <section className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-heritage-ivory flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-heritage-brass" aria-hidden="true" />
                <span>{locale === 'vi' ? 'Bộ Sưu Tập Tóc & Không Gian Di Sản' : 'Editorial Lookbook & Heritage'}</span>
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', locale === 'vi' ? 'Tất cả' : 'All'],
                  ['haircut', locale === 'vi' ? 'Mẫu tóc' : 'Haircuts'],
                  ['branch', locale === 'vi' ? 'Không gian' : 'Shops'],
                  ['memory', locale === 'vi' ? 'Di sản 2015' : 'Heritage'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`btn-tactile px-3 h-9 rounded-lg text-xs font-semibold ${
                    filter === key
                      ? 'bg-heritage-brass text-heritage-ink'
                      : 'bg-heritage-leather border border-heritage-ivory/15 text-heritage-parchment hover:text-heritage-ivory'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleArt.map((item) => (
              <article
                key={item.id}
                className="group bg-heritage-leather/95 border border-heritage-ivory/12 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-heritage-brass/50 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  className="text-left block w-full focus-visible:outline-none"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-heritage-ink relative">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-heritage-ink/85 border border-heritage-brass/40 text-[10px] font-mono font-bold text-heritage-brass">
                      {item.dateLabel}
                    </span>
                  </div>
                  <div className="p-4 pb-2 space-y-1">
                    <h3 className="font-display text-base font-bold text-heritage-ivory leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-heritage-brass font-medium">{item.author}</p>
                    <p className="text-xs text-heritage-parchment leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                </button>

                <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    className="text-xs font-semibold text-heritage-parchment hover:text-heritage-ivory"
                  >
                    {locale === 'vi' ? 'Xem ảnh lớn' : 'Inspect'}
                  </button>
                  {item.serviceId && (
                    <button
                      type="button"
                      onClick={() => onBookStyle(item.serviceId)}
                      className="btn-tactile inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover"
                    >
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{locale === 'vi' ? 'Đặt mẫu này' : 'Book this cut'}</span>
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* VIP Perks */}
      {modules.enableVipPerks && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-heritage-ivory flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-heritage-sage" aria-hidden="true" />
            <span>{locale === 'vi' ? 'Đặc Quyền Khách Hàng Tại 21 Chi Nhánh' : 'Guest Privileges Across 21 Shops'}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {SEED_VIP_PERKS.map((perk) => (
              <div key={perk.titleVi} className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4">
                <h3 className="text-sm font-bold text-heritage-ivory mb-1">
                  {locale === 'vi' ? perk.titleVi : perk.titleEn}
                </h3>
                <p className="text-xs text-heritage-parchment leading-relaxed">
                  {locale === 'vi' ? perk.descVi : perk.descEn}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Verified 5-Star Reviews */}
      {modules.enableReviews && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-heritage-ivory">
            {locale === 'vi' ? 'Cảm Nhận Từ Quý Ông Liêm Barber' : 'Verified Guest Reviews'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {SEED_REVIEWS.map((rev, idx) => (
              <blockquote
                key={`${rev.author}-${idx}`}
                className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-0.5 text-heritage-brass" aria-label={`${rev.rating} sao`}>
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <p className="text-xs text-heritage-ivory leading-relaxed">“{rev.text}”</p>
                </div>
                <footer className="text-xs text-heritage-parchment border-t border-heritage-ivory/10 pt-2">
                  <strong className="text-heritage-ivory">{rev.author}</strong> · {rev.branch}
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      {/* Brand Heritage Story */}
      <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-5">
        <img
          src={BRAND_PROFILE.founderUrl}
          alt={BRAND_PROFILE.founderName}
          loading="lazy"
          className="md:col-span-2 w-full h-64 md:h-full object-cover object-top"
        />
        <div className="md:col-span-3 p-5 sm:p-6 flex flex-col justify-center space-y-3">
          <p className="text-xs font-mono text-heritage-brass uppercase tracking-wider">
            {BRAND_PROFILE.since} · 21 CHI NHÁNH BẮC – NAM
          </p>
          <h2 className="font-display text-2xl font-bold text-heritage-ivory">
            {locale === 'vi' ? 'Di Sản Thủ Công Chicano Của Người Việt' : 'Vietnamese Chicano Craft Heritage'}
          </h2>
          <p className="text-sm text-heritage-parchment leading-relaxed">
            {locale === 'vi'
              ? 'Bắt đầu từ ghế cắt đầu tiên tại Sài Gòn năm 2015, Liêm Barber Shop bền bỉ giữ chuẩn kéo thủ công, khăn nóng tinh dầu và tinh thần Respect & Loyalty trên toàn chuỗi 21 chi nhánh.'
              : 'Founded in Saigon in 2015, Liem Barber Shop preserves straight-razor hot-towel craft and Chicano brotherhood across 21 shops nationwide.'}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={BRAND_PROFILE.website}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg border border-heritage-brass/40 text-xs font-semibold text-heritage-brass hover:bg-heritage-walnut"
            >
              <span>liembarbershop.com</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      <PortalModal
        open={Boolean(lightboxItem)}
        title={lightboxItem?.title ?? 'Lookbook'}
        maxWidthClass="max-w-3xl"
        onClose={() => setLightboxItem(null)}
      >
        {lightboxItem && (
          <div className="space-y-4">
            <img
              src={lightboxItem.imageUrl}
              alt={lightboxItem.title}
              className="w-full max-h-[65vh] object-contain rounded-xl bg-heritage-ink"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-heritage-brass">{lightboxItem.author} · {lightboxItem.dateLabel}</p>
                <p className="text-sm text-heritage-parchment mt-1">{lightboxItem.description}</p>
              </div>
              {lightboxItem.serviceId && (
                <button
                  type="button"
                  onClick={() => {
                    const sid = lightboxItem.serviceId;
                    setLightboxItem(null);
                    onBookStyle(sid);
                  }}
                  className="btn-tactile inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-xs font-bold hover:bg-heritage-brassHover"
                >
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  <span>{locale === 'vi' ? 'Đặt Lịch Mẫu Này Ngay' : 'Book This Style Now'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </PortalModal>
    </div>
  );
};
