import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { Branch, Locale } from '../core/types';
import { submitFeedbackLocal } from '../core/db';
import { pushPublicFeedbackToCloud } from '../core/cloudSync';
import { PortalModal } from './PortalModal';

interface FeedbackModalProps {
  open: boolean;
  locale: Locale;
  branches: Branch[];
  defaultAuthorName?: string;
  defaultAuthorRole?: string;
  onClose: () => void;
  onSubmitted?: () => void;
}

const CATEGORIES = [
  'Góp ý chất lượng cắt & phục vụ',
  'Khen thưởng thợ / nhân viên',
  'Đề xuất tính năng hệ thống',
  'Báo lỗi kỹ thuật',
];

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  open,
  locale,
  branches,
  defaultAuthorName = '',
  defaultAuthorRole = 'customer',
  onClose,
  onSubmitted,
}) => {
  const [branchId, setBranchId] = useState(branches[0]?.id ?? 'all');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        branchId,
        category,
        authorName: authorName.trim() || (locale === 'vi' ? 'Khách hàng ẩn danh' : 'Guest'),
        authorRole: defaultAuthorRole,
        title: title.trim(),
        content: content.trim(),
      };
      await submitFeedbackLocal(payload);
      void pushPublicFeedbackToCloud(payload);
      setSent(true);
      setTitle('');
      setContent('');
      onSubmitted?.();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalModal
      open={open}
      title={locale === 'vi' ? 'Hộp Thư Góp Ý Trực Tiếp Tới Chủ Chuỗi' : 'Direct Feedback To Leadership'}
      onClose={() => {
        setSent(false);
        onClose();
      }}
    >
      {sent ? (
        <div className="py-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-heritage-sageSoft text-heritage-sage flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="font-display text-lg font-bold text-heritage-ivory">
            {locale === 'vi' ? 'Đã gửi thẳng tới Hộp Thư HQ' : 'Delivered to HQ Inbox'}
          </p>
          <p className="text-xs text-heritage-parchment">
            {locale === 'vi'
              ? 'Cảm ơn ý kiến đóng góp của bạn. Ban quản trị sẽ tiếp nhận và phản hồi sớm nhất.'
              : 'Thank you for your note. Our leadership team reviews every entry.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              onClose();
            }}
            className="btn-tactile px-5 h-11 rounded-xl bg-heritage-brass text-heritage-ink text-sm font-bold"
          >
            {locale === 'vi' ? 'Đóng' : 'Close'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="fb-branch" className="block text-xs font-medium text-heritage-parchment mb-1">
                {locale === 'vi' ? 'Chi nhánh liên quan' : 'Branch'}
              </label>
              <select
                id="fb-branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
              >
                <option value="all">{locale === 'vi' ? 'Toàn hệ thống' : 'All branches'}</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fb-cat" className="block text-xs font-medium text-heritage-parchment mb-1">
                {locale === 'vi' ? 'Phân loại' : 'Category'}
              </label>
              <select
                id="fb-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="fb-author" className="block text-xs font-medium text-heritage-parchment mb-1">
              {locale === 'vi' ? 'Tên của bạn (tùy chọn)' : 'Your name (optional)'}
            </label>
            <input
              id="fb-author"
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder={locale === 'vi' ? 'Ví dụ: Anh Quốc Bảo' : 'e.g. David Nguyen'}
              className="w-full h-11 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
            />
          </div>

          <div>
            <label htmlFor="fb-title" className="block text-xs font-medium text-heritage-parchment mb-1">
              {locale === 'vi' ? 'Tiêu đề ngắn' : 'Subject'}
            </label>
            <input
              id="fb-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={locale === 'vi' ? 'Tóm tắt góp ý...' : 'Short summary...'}
              className="w-full h-11 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
            />
          </div>

          <div>
            <label htmlFor="fb-content" className="block text-xs font-medium text-heritage-parchment mb-1">
              {locale === 'vi' ? 'Nội dung chi tiết' : 'Details'}
            </label>
            <textarea
              id="fb-content"
              rows={3}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={locale === 'vi' ? 'Chia sẻ trải nghiệm hoặc đề xuất cải thiện...' : 'Share your experience or suggestion...'}
              className="w-full p-3 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-tactile w-full h-12 rounded-xl bg-heritage-brass text-heritage-ink font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-heritage-brassHover disabled:opacity-50"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{locale === 'vi' ? 'Gửi Góp Ý Ngay' : 'Send Feedback'}</span>
          </button>
        </form>
      )}
    </PortalModal>
  );
};
