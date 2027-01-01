import React, { useState } from 'react';
import { CheckCircle2, Crown, Image as ImageIcon, Megaphone, MessageSquare, Sliders, Trash2 } from 'lucide-react';
import {
  Announcement,
  ArtShowcaseItem,
  AuthSession,
  FeedbackItem,
  HallOfFameState,
  Locale,
  ModuleSettings,
} from '../../core/types';
import {
  addArtShowcaseItem,
  deleteArtShowcaseItem,
  publishAnnouncement,
  resolveFeedbackItem,
  saveHallOfFame,
  saveModuleSettings,
} from '../../core/db';

interface HqBrandModulesTabProps {
  locale: Locale;
  session: AuthSession;
  modules: ModuleSettings;
  hallOfFame: HallOfFameState;
  artShowcase: ArtShowcaseItem[];
  announcements: Announcement[];
  feedbacks: FeedbackItem[];
  onDataChanged: () => void;
}

const MODULE_LABELS: Array<{ key: keyof ModuleSettings; vi: string; en: string }> = [
  { key: 'enableRadio', vi: 'Chicano Barber Radio (10 đài)', en: 'Chicano Barber Radio (10 stations)' },
  { key: 'enableLivingThemes', vi: '8 Giao Diện Sống Động', en: '8 Living Themes' },
  { key: 'enableDailyFortune', vi: 'Quẻ Đầu Ngày 3D (LIEM20K)', en: '3D Daily Fortune Card' },
  { key: 'enableLookbook', vi: 'Bộ Sưu Tập Tóc Lookbook', en: 'Editorial Lookbook Gallery' },
  { key: 'enableHallOfFame', vi: 'Bảng Vàng Vinh Danh', en: 'Hall Of Fame Spotlight' },
  { key: 'enableVipPerks', vi: 'Đặc Quyền Khách Hàng VIP', en: 'Guest VIP Perks' },
  { key: 'enableReviews', vi: 'Đánh Giá 5 Sao Khách Hàng', en: 'Verified 5-Star Reviews' },
  { key: 'allowCustomPricing', vi: 'Cho phép thợ nhập phụ thu tùy chỉnh', en: 'Allow custom POS line pricing' },
  { key: 'enableAcademy', vi: 'Học Viện Chicano Academy (Mở rộng)', en: 'Barber Academy (Optional)' },
  { key: 'enableCreatorStudio', vi: 'Creator Studio CapCut/Reel (Mở rộng)', en: 'Creator Studio (Optional)' },
];

export const HqBrandModulesTab: React.FC<HqBrandModulesTabProps> = ({
  locale,
  session,
  modules,
  hallOfFame,
  artShowcase,
  announcements,
  feedbacks,
  onDataChanged,
}) => {
  const [hofDraft, setHofDraft] = useState<HallOfFameState>(hallOfFame);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annImportant, setAnnImportant] = useState(true);
  const [artTitle, setArtTitle] = useState('');
  const [artAuthor, setArtAuthor] = useState('Nam Chicano · Quận 1');
  const [artImageUrl, setArtImageUrl] = useState('/media/lookbook-fade.webp');
  const [notice, setNotice] = useState<string | null>(null);

  const toggleModule = async (key: keyof ModuleSettings) => {
    const next = { ...modules, [key]: !modules[key] };
    await saveModuleSettings(next, session);
    setNotice(`Đã cập nhật phân hệ ${key}: ${next[key] ? 'BẬT' : 'TẮT'}.`);
    onDataChanged();
  };

  const handleSaveHof = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveHallOfFame(hofDraft, session);
    setNotice('Đã lưu Bảng Vàng Vinh Danh toàn chuỗi.');
    onDataChanged();
  };

  const handlePublishAnn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;
    await publishAnnouncement(annTitle, annContent, annImportant, session);
    setAnnTitle('');
    setAnnContent('');
    setNotice('Đã phát thông báo nóng tới toàn bộ màn hình POS.');
    onDataChanged();
  };

  const handleAddArt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artTitle.trim() || !artImageUrl.trim()) return;
    await addArtShowcaseItem(
      {
        title: artTitle.trim(),
        category: 'haircut',
        author: artAuthor.trim() || 'LIEM Barber',
        dateLabel: 'NEW LOOK',
        imageUrl: artImageUrl.trim(),
        description: 'Tác phẩm mới cập nhật từ trung tâm điều hành chuỗi.',
        serviceId: 'srv_signature',
      },
      session
    );
    setArtTitle('');
    setNotice('Đã thêm mẫu tóc mới vào Lookbook.');
    onDataChanged();
  };

  return (
    <div className="space-y-4">
      {notice && (
        <p role="status" className="text-xs rounded-xl px-3.5 py-2.5 bg-heritage-sageSoft border border-heritage-sage/40 text-heritage-ivory">
          {notice}
        </p>
      )}

      {/* 1. 10-Module Feature Toggles */}
      <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
        <h2 className="font-display text-lg font-bold text-heritage-ivory flex items-center gap-2">
          <Sliders className="w-5 h-5 text-heritage-brass" aria-hidden="true" />
          <span>{locale === 'vi' ? 'Bật / Tắt Phân Hệ Thông Minh (10 Mô-đun)' : 'Smart Module Toggles'}</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {MODULE_LABELS.map((m) => {
            const on = modules[m.key];
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => void toggleModule(m.key)}
                className={`btn-tactile p-3 rounded-xl border flex items-center justify-between gap-3 text-left ${
                  on ? 'bg-heritage-walnut border-heritage-brass/60' : 'bg-heritage-ink border-heritage-ivory/10'
                }`}
              >
                <span className="text-xs font-semibold text-heritage-ivory">{locale === 'vi' ? m.vi : m.en}</span>
                <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold shrink-0 ${
                  on ? 'bg-heritage-brass text-heritage-ink' : 'bg-heritage-leather text-heritage-parchment'
                }`}>
                  {on ? 'ON' : 'OFF'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Boss Announcements + Feedback Inbox */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
          <h3 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
            <span>{locale === 'vi' ? 'Phát Thông Báo Nội Bộ Tới 21 Tiệm' : 'Chain Announcements'}</span>
          </h3>
          <form onSubmit={handlePublishAnn} className="space-y-2.5">
            <input type="text" required value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Tiêu đề thông báo..." className="w-full h-10 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-xs text-heritage-ivory" />
            <textarea rows={2} required value={annContent} onChange={(e) => setAnnContent(e.target.value)} placeholder="Nội dung chỉ đạo / thưởng nóng..." className="w-full p-2.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-xs text-heritage-ivory" />
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs text-heritage-parchment cursor-pointer">
                <input type="checkbox" checked={annImportant} onChange={(e) => setAnnImportant(e.target.checked)} className="w-4 h-4 accent-[#C89D54]" />
                <span>Ghim thông báo ưu tiên</span>
              </label>
              <button type="submit" className="btn-tactile px-4 h-9 rounded-lg bg-heritage-brass text-heritage-ink text-xs font-bold">
                Phát Ngay
              </button>
            </div>
          </form>
          <ul className="space-y-2 max-h-48 overflow-y-auto pt-1">
            {announcements.map((a) => (
              <li key={a.id} className="p-2.5 rounded-xl bg-heritage-ink border border-heritage-ivory/10 text-xs">
                <p className="font-bold text-heritage-brass">{a.title}</p>
                <p className="text-heritage-parchment mt-0.5">{a.content}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
          <h3 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
            <span>{locale === 'vi' ? `Hộp Thư Góp Ý (${feedbacks.length})` : `Feedback Inbox (${feedbacks.length})`}</span>
          </h3>
          <ul className="space-y-2 max-h-72 overflow-y-auto">
            {feedbacks.map((fb) => (
              <li key={fb.id} className="p-3 rounded-xl bg-heritage-ink border border-heritage-ivory/10 space-y-1.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-heritage-ivory">{fb.title}</p>
                    <p className="text-[11px] text-heritage-brass">{fb.authorName} · {fb.category}</p>
                  </div>
                  {fb.status === 'open' ? (
                    <button
                      type="button"
                      onClick={() => void resolveFeedbackItem(fb.id, session).then(onDataChanged)}
                      className="btn-tactile inline-flex items-center gap-1 px-2.5 h-7 rounded-lg bg-heritage-sageSoft text-heritage-ivory text-[11px] font-bold shrink-0"
                    >
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      <span>Đã xử lý</span>
                    </button>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-heritage-leather text-heritage-sage text-[10px] font-mono">RESOLVED</span>
                  )}
                </div>
                <p className="text-heritage-parchment">{fb.content}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* 3. Hall of Fame & Lookbook Quick Manager */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
          <h3 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
            <Crown className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
            <span>Chỉnh Sửa Bảng Vàng Vinh Danh</span>
          </h3>
          <form onSubmit={handleSaveHof} className="space-y-2.5 text-xs">
            <input type="text" value={hofDraft.topBranchName} onChange={(e) => setHofDraft({ ...hofDraft, topBranchName: e.target.value })} placeholder="Chi nhánh dẫn đầu" className="w-full h-9 px-3 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory" />
            <input type="text" value={hofDraft.topBarberName} onChange={(e) => setHofDraft({ ...hofDraft, topBarberName: e.target.value })} placeholder="Nghệ nhân của tháng" className="w-full h-9 px-3 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory" />
            <input type="text" value={hofDraft.clientChoiceName} onChange={(e) => setHofDraft({ ...hofDraft, clientChoiceName: e.target.value })} placeholder="Được khách yêu thích" className="w-full h-9 px-3 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory" />
            <button type="submit" className="btn-tactile px-4 h-9 rounded-lg bg-heritage-brass text-heritage-ink font-bold">
              Lưu Bảng Vàng
            </button>
          </form>
        </section>

        <section className="bg-heritage-leather/95 border border-heritage-ivory/10 rounded-2xl p-4 space-y-3">
          <h3 className="font-display text-base font-bold text-heritage-ivory flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
            <span>Quản Lý Lookbook ({artShowcase.length} tác phẩm)</span>
          </h3>
          <form onSubmit={handleAddArt} className="space-y-2 text-xs">
            <input type="text" required value={artTitle} onChange={(e) => setArtTitle(e.target.value)} placeholder="Tên kiểu tóc mới..." className="w-full h-9 px-3 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" value={artAuthor} onChange={(e) => setArtAuthor(e.target.value)} placeholder="Nghệ nhân" className="h-9 px-3 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory" />
              <select value={artImageUrl} onChange={(e) => setArtImageUrl(e.target.value)} className="h-9 px-2 rounded-lg bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory">
                <option value="/media/lookbook-fade.webp">Ảnh Skin Fade</option>
                <option value="/media/lookbook-pompadour.webp">Ảnh Pompadour</option>
                <option value="/media/lookbook-premlock.webp">Ảnh Premlock</option>
                <option value="/media/shop-interior.webp">Ảnh Nội Thất</option>
              </select>
            </div>
            <button type="submit" className="btn-tactile px-4 h-9 rounded-lg bg-heritage-brass text-heritage-ink font-bold">
              Thêm Vào Lookbook
            </button>
          </form>
          <ul className="space-y-1.5 max-h-36 overflow-y-auto">
            {artShowcase.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-heritage-ink text-xs">
                <span className="truncate text-heritage-ivory">{a.title}</span>
                <button type="button" onClick={() => void deleteArtShowcaseItem(a.id, session).then(onDataChanged)} aria-label="Xóa tác phẩm" className="text-heritage-parchment hover:text-red-300 shrink-0">
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
