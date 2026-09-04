import React, { useState } from 'react';
import { MessageSquarePlus, X, Send, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

export function FeedbackModal({ isOpen, onClose, onAddFeedback, currentUser }) {
  const [category, setCategory] = useState('Góp Ý Tính Năng Mới');
  const [authorName, setAuthorName] = useState(currentUser?.name || '');
  const [authorRole, setAuthorRole] = useState(currentUser?.role || 'stylist');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [cooldownMsg, setCooldownMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      return alert("Vui lòng nhập đầy đủ tiêu đề và nội dung góp ý!");
    }

    // 30s Anti-Spam Rate Limiting Check
    const lastSubmitTime = parseInt(localStorage.getItem('LIEM_LAST_FEEDBACK_TIME') || '0');
    const now = Date.now();
    const elapsedSec = Math.round((now - lastSubmitTime) / 1000);

    if (elapsedSec < 30) {
      setCooldownMsg(`⚠️ Vui lòng đợi ${30 - elapsedSec} giây trước khi gửi ý kiến tiếp theo để chống spam.`);
      return;
    }

    const newFeedback = {
      id: 'fb_' + Date.now(),
      date: new Date().toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }),
      author: authorName || 'Thành Viên Ẩn Danh',
      role: authorRole,
      category: category,
      title: title.trim(),
      content: content.trim(),
      status: 'pending',
      architectNote: 'Đang tiếp nhận và phân tích phương án nâng cấp.'
    };

    localStorage.setItem('LIEM_LAST_FEEDBACK_TIME', now.toString());
    onAddFeedback(newFeedback);
    setIsSuccess(true);
    setCooldownMsg('');

    setTimeout(() => {
      setIsSuccess(false);
      setTitle('');
      setContent('');
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#121824] border border-amber-500/40 rounded-3xl p-6 max-w-lg w-full shadow-2xl text-white relative">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>

        {isSuccess ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/40">
              <CheckCircle2 className="w-8 h-8 stroke-[2.5]" />
            </div>
            <h3 className="text-xl font-bold text-white">Đã Gửi Ý Kiến Thành Công!</h3>
            <p className="text-xs text-slate-300 max-w-sm mx-auto">
              Cảm ơn bạn! Ý kiến đóng góp đã được gửi trực tiếp về <b>Sư Phụ JCT Software Studio</b> để phân tích và nâng cấp hệ thống.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-extrabold text-xs uppercase tracking-wider mb-2 border border-amber-500/30">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Hòm Thư Góp Ý & Đề Xuất Nâng Cấp
              </div>
              <h3 className="text-xl font-black text-white">
                Gửi Ý Kiến Tới Ban Quản Trị & Kiến Trúc Sư Sư Phụ JCT
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Mọi đề xuất, báo lỗi hay gợi ý tính năng mới sẽ được xem xét và nâng cấp bảo trì liên tục.
              </p>
            </div>

            {cooldownMsg && (
              <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{cooldownMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Loại Ý Kiến:</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                >
                  <option value="Góp Ý Tính Năng Mới">💡 Góp Ý Tính Năng Mới</option>
                  <option value="Báo Lỗi Hệ Thống">🐞 Báo Lỗi / Cần Sửa Chữa</option>
                  <option value="Tối Ưu Trải Nghiệm Thao Tác">⚡ Tối Ưu Thao Tác Nhanh</option>
                  <option value="Trải Nghiệm Khách Hàng">🌟 Ý Kiến Từ Khách Hàng</option>
                  <option value="Đề Xuất Kinh Doanh & Doanh Thu">📈 Đề Xuất Vận Hành Salon</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Họ Tên Của Bạn:</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Nam Barber (Ghế 2) hoặc Khách hàng"
                  value={authorName}
                  onChange={e => setAuthorName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 font-semibold block mb-1">Tóm Tắt Tiêu Đề:</label>
              <input
                type="text"
                required
                placeholder="VD: Đề xuất thêm nút tính tip tự động theo %"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400 text-xs font-bold"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400 font-semibold block mb-1">Nội Dung Chi Tiết:</label>
              <textarea
                required
                rows={4}
                placeholder="Mô tả chi tiết những điểm cần bổ sung, cần bỏ đi hoặc cần thay đổi..."
                value={content}
                onChange={e => setContent(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white outline-none focus:border-amber-400 text-xs leading-relaxed"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Gửi Ý Kiến Ngay</span>
            </button>

          </form>
        )}

      </div>
    </div>
  );
}
