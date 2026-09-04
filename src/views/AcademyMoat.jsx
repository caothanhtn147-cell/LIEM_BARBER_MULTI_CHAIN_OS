import React, { useState } from 'react';
import { 
  GraduationCap, 
  Lock, 
  Sparkles, 
  Crown, 
  CheckCircle2, 
  Flame, 
  Users, 
  Award, 
  Phone, 
  MessageSquare, 
  ShieldAlert,
  ArrowRight,
  X,
  BookOpen
} from 'lucide-react';
import { ACADEMY_VAULT_ITEMS } from '../data/mockData';

export function AcademyMoat() {
  const [selectedVaultItem, setSelectedVaultItem] = useState(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Academy Hero */}
      <div className="bg-gradient-to-r from-[#1b150c] via-[#2a1d0d] to-[#121824] border border-amber-500/40 rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-extrabold text-xs mb-3 uppercase tracking-wider border border-amber-500/30">
              <Crown className="w-3.5 h-3.5 text-amber-400" /> Sư Phụ JCT Master Barber Academy
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white">
              Kho Bí Pháp & Chiến Lược Vận Hành Chuỗi Độc Quyền 💎
            </h2>
            <p className="text-slate-300 text-xs md:text-sm mt-1 max-w-2xl leading-relaxed">
              Các công thức tối mật về kỹ thuật Fade 4K, hóa chất nhuộm không xót và tâm lý chốt combo tiền triệu chỉ dành riêng cho học viên chính quy của Sư Phụ JCT.
            </p>
          </div>

          <button
            onClick={() => setShowRegisterModal(true)}
            className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 hover:from-amber-400 hover:to-yellow-200 text-black font-extrabold text-xs md:text-sm shadow-xl shadow-amber-500/20 transition flex items-center gap-2 whitespace-nowrap active:scale-95"
          >
            <Sparkles className="w-4 h-4" />
            <span>Đăng Ký Khóa Học Sư Phụ JCT</span>
          </button>
        </div>

        {/* 3 Pillars of Academy */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pt-5 border-t border-amber-500/20">
          <div className="bg-black/40 rounded-2xl p-3.5 border border-amber-500/20">
            <div className="text-amber-400 font-bold text-xs">🎓 Đào Tạo 1-Kèm-1 Thực Chiến</div>
            <p className="text-[11px] text-slate-400 mt-1">Cầm tay chỉ việc trực tiếp trên mẫu thật đến khi thành thạo 100%.</p>
          </div>
          <div className="bg-black/40 rounded-2xl p-3.5 border border-amber-500/20">
            <div className="text-amber-400 font-bold text-xs">🚀 Chuyển Giao Công Nghệ SaaS</div>
            <p className="text-[11px] text-slate-400 mt-1">Tặng trọn bộ hệ điều hành BARBERPRO OS quản lý salon chống thất thoát.</p>
          </div>
          <div className="bg-black/40 rounded-2xl p-3.5 border border-amber-500/20">
            <div className="text-amber-400 font-bold text-xs">💰 Cam Kết Thu Nhập & Đầu Ra</div>
            <p className="text-[11px] text-slate-400 mt-1">Bao việc làm tại chuỗi salon BARBERPRO hoặc hỗ trợ mở tiệm riêng.</p>
          </div>
        </div>
      </div>

      {/* Secret Vault Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-amber-400" />
              <span>Kho Công Thức Bí Truyền (Bản Quyền Đã Khóa)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Bấm vào từng module để xem lợi ích và mở khóa đặc quyền học viên</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ACADEMY_VAULT_ITEMS.map((item) => (
            <div
              key={item.id}
              onClick={() => setSelectedVaultItem(item)}
              className="bg-[#121824] border border-slate-800 hover:border-amber-500/40 rounded-3xl p-5 cursor-pointer transition-all duration-200 group relative overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20">
                    {item.category}
                  </span>
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20">
                    <Lock className="w-3 h-3" />
                    <span>{item.level}</span>
                  </div>
                </div>

                <h4 className="text-base font-bold text-white group-hover:text-amber-300 transition">
                  {item.title}
                </h4>

                <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                  {item.summary}
                </p>

                {/* Benefits Pills */}
                <div className="space-y-1.5 mt-3">
                  {item.benefits.map((b, i) => (
                    <div key={i} className="flex items-center gap-2 text-[11px] text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{b}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-amber-400 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  <span>Mở khóa bí quyết</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
                <span className="text-[10px] text-slate-500">Bản quyền Sư Phụ JCT</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Testimonials */}
      <div className="bg-[#121824] border border-slate-800 rounded-3xl p-6">
        <h3 className="text-base font-bold text-white flex items-center gap-2 mb-4">
          <Award className="w-5 h-5 text-amber-400" />
          <span>Cảm Nhận Từ Học Viên Thành Đạt Của Sư Phụ JCT</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800">
            <div className="text-amber-400 mb-2">⭐⭐⭐⭐⭐</div>
            <p className="text-slate-300 italic mb-3 leading-relaxed">
              "Trước khi học Sư Phụ, mình cắt 1 đầu fade mất 45 phút mà hay bị ngấn. Sau khóa 1-kèm-1, mình fade chỉ 12 phút, độ mịn chuẩn 4K, tháng vừa rồi thu nhập đạt 42 triệu!"
            </p>
            <div className="font-bold text-white">Trần Văn Hùng</div>
            <div className="text-[10px] text-slate-400">Chủ tiệm Hùng Barber Q.3</div>
          </div>

          <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800">
            <div className="text-amber-400 mb-2">⭐⭐⭐⭐⭐</div>
            <p className="text-slate-300 italic mb-3 leading-relaxed">
              "Bí pháp phối màu khói trắng không xót da đầu của Sư Phụ thật sự là đỉnh cao! Khách tẩy xong không rát tí nào, bo tiền tip đều đặn."
            </p>
            <div className="font-bold text-white">Nguyễn Minh Quân</div>
            <div className="text-[10px] text-slate-400">Top Stylist BarberPro Q.1</div>
          </div>

          <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800">
            <div className="text-amber-400 mb-2">⭐⭐⭐⭐⭐</div>
            <p className="text-slate-300 italic mb-3 leading-relaxed">
              "Hệ thống quy trình chuỗi và phần mềm BarberPro OS giúp mình mở liền 2 chi nhánh mà không cần túc trực ở tiệm cả ngày. Đỉnh chóp!"
            </p>
            <div className="font-bold text-white">Lê Hoàng Nam</div>
            <div className="text-[10px] text-slate-400">CEO Nam Barber Chain</div>
          </div>
        </div>
      </div>

      {/* Secret Vault Detail & Gating Modal */}
      {selectedVaultItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-lg bg-[#121824] border border-amber-500/40 rounded-3xl p-6 md:p-8 shadow-2xl text-white relative">
            <button
              onClick={() => setSelectedVaultItem(null)}
              className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-500/20">
                <Lock className="w-8 h-8" />
              </div>
              <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 uppercase">
                BẢN QUYỀN ĐỘC QUYỀN ĐÃ KHÓA
              </span>
              <h3 className="text-xl font-extrabold mt-2 text-white">{selectedVaultItem.title}</h3>
              <p className="text-xs text-slate-400 mt-1">{selectedVaultItem.category}</p>
            </div>

            <div className="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 space-y-3 text-xs mb-6">
              <div className="text-slate-300 leading-relaxed font-medium">
                {selectedVaultItem.summary}
              </div>

              <div className="pt-2 border-t border-slate-800">
                <div className="font-bold text-amber-400 mb-1.5">Giá trị nhận được khi hoàn tất khóa học:</div>
                <div className="space-y-1.5">
                  {selectedVaultItem.benefits.map((b, i) => (
                    <div key={i} className="flex items-center gap-2 text-slate-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{b}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => {
                  setSelectedVaultItem(null);
                  setShowRegisterModal(true);
                }}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 text-black font-extrabold text-sm shadow-xl shadow-amber-500/20 transition flex items-center justify-center gap-2 active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                <span>Đăng Ký Mở Khóa Bí Quyết Trực Tiếp Với Sư Phụ</span>
              </button>
              <button
                onClick={() => setSelectedVaultItem(null)}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition"
              >
                Để Sau
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Registration Funnel Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md bg-[#121824] border border-amber-500/40 rounded-3xl p-6 shadow-2xl text-white relative">
            <button
              onClick={() => setShowRegisterModal(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="text-center mb-5">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-2 border border-amber-500/30">
                <Crown className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold">Đăng Ký Khóa Học Sư Phụ JCT</h3>
              <p className="text-xs text-slate-400">Đào tạo trực tiếp 1-kèm-1 tại Học Viện BARBERPRO</p>
            </div>

            <div className="space-y-3 text-xs mb-5">
              <div>
                <label className="text-[11px] text-slate-400 font-semibold">Họ và tên của bạn:</label>
                <input 
                  type="text" 
                  defaultValue="Nguyễn Hữu Tài" 
                  className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-semibold">Số điện thoại Zalo:</label>
                <input 
                  type="tel" 
                  defaultValue="0988 123 456" 
                  className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-semibold">Khóa học mong muốn:</label>
                <select className="w-full mt-1 bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white outline-none focus:border-amber-400">
                  <option>Khóa Master Barber Toàn Diện (Fade + Hóa Chất + Tẩy Nhuộm)</option>
                  <option>Khóa Chuyên Sâu Tẩy Nhuộm Không Xót Da Đầu</option>
                  <option>Khóa Vận Hành & Nhân Bản Chuỗi Salon Cho Chủ Tiệm</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => {
                alert("🎉 Đăng ký thành công! Trợ lý Sư Phụ JCT sẽ liên hệ Zalo với bạn trong vòng 15 phút!");
                setShowRegisterModal(false);
              }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 text-black font-extrabold text-sm shadow-xl shadow-amber-500/20 transition active:scale-95 flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4" />
              <span>Gửi Đăng Ký Trực Tiếp Đến Sư Phụ</span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
