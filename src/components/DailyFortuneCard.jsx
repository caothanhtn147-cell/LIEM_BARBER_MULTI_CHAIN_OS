// src/components/DailyFortuneCard.jsx
// Thẻ Bài Bốc Quẻ May Mắn 3D Phong Cách Chicano Vintage Tattoo Art (Pure CSS GPU)

import React, { useState, useEffect } from 'react';
import { soundFX } from '../utils/soundFX';

const FORTUNE_LIST = [
  {
    id: 1,
    title: '👑 Quẻ Đại Cát: Phong Độ Hoàng Gia',
    quote: 'Mái tóc sắc bén là vũ khí của người đàn ông bản lĩnh.',
    voucher: 'GIAM15',
    discount: 'Giảm 15% Dịch Vụ Cắt + Gội Massage',
    codeText: 'LIEM15VIP',
    tag: 'TẶNG VOUCHER 15%'
  },
  {
    id: 2,
    title: '🔥 Quẻ Chiến Binh: Rực Rỡ Đột Phá',
    quote: 'Thay đổi kiểu tóc, khai mở vận may, tự tin chinh phục đỉnh cao.',
    voucher: 'FREE_SHAVE',
    discount: 'Tặng 01 Lần Cạo Râu & Khăn Nóng Hoàng Gia',
    codeText: 'FREESHAVE2026',
    tag: 'QUÀ TẶNG ĐẶC BIỆT'
  },
  {
    id: 3,
    title: '⚡ Quẻ Bá Vương: Đẳng Cấp Thượng Lưu',
    quote: 'Gọn gàng từ mái tóc, thần thái tự khắc thăng hoa.',
    voucher: 'GIAM20',
    discount: 'Ưu đãi 20% Dịch Vụ Uốn / Nhuộm Phong Cách Chicano',
    codeText: 'CHICANO20',
    tag: 'VOUCHER ĐỈNH CAO 20%'
  },
  {
    id: 4,
    title: '🌟 Quẻ Quý Nhân: Vạn Sự Hanh Thông',
    quote: 'Tâm an vạn sự an — Đầu tóc chỉn chu đón ngàn tài lộc.',
    voucher: 'GIAM10',
    discount: 'Giảm 10% Cho Toàn Bộ Hóa Đơn Hôm Nay',
    codeText: 'TAILOC10',
    tag: 'LỘC ĐẦU NGÀY'
  }
];

export default function DailyFortuneCard({ onApplyVoucher, role = 'customer' }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [fortune, setFortune] = useState(null);
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const saved = localStorage.getItem(`liem_fortune_${today}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setFortune(parsed);
        setIsFlipped(true);
      } catch (e) {
        pickRandomFortune(today);
      }
    } else {
      pickRandomFortune(today);
    }
  }, []);

  const pickRandomFortune = (todayStr) => {
    const idx = Math.floor(Math.random() * FORTUNE_LIST.length);
    const selected = FORTUNE_LIST[idx];
    setFortune(selected);
  };

  const handleFlip = () => {
    if (isFlipped) return;
    soundFX.playCardFlip();
    setIsFlipped(true);
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem(`liem_fortune_${today}`, JSON.stringify(fortune));
    setTimeout(() => {
      soundFX.playTingTing();
    }, 400);
  };

  const handleClaim = () => {
    if (applied) return;
    soundFX.playTingTing();
    setApplied(true);
    if (onApplyVoucher && fortune) {
      onApplyVoucher(fortune);
    }
  };

  if (!fortune) return null;

  return (
    <div className="w-full max-w-md mx-auto my-4 px-2">
      <div 
        onClick={handleFlip}
        className="relative w-full h-56 cursor-pointer select-none perspective-1000 group"
        style={{ perspective: '1000px' }}
      >
        <div 
          className={`relative w-full h-full duration-700 transform-gpu transition-transform rounded-2xl shadow-2xl ${
            isFlipped ? 'rotate-y-180' : ''
          }`}
          style={{
            transformStyle: 'preserve-3d',
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)'
          }}
        >
          {/* MẶT TRƯỚC: Thẻ bài úp viền Vàng Đồng Vintage */}
          <div 
            className="absolute inset-0 w-full h-full rounded-2xl bg-gradient-to-br from-neutral-900 via-stone-900 to-black border-2 border-amber-600/60 p-5 flex flex-col items-center justify-between overflow-hidden shadow-amber-900/30 shadow-2xl backface-hidden"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <div className="absolute -top-12 -left-12 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-all duration-500"></div>
            <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-amber-600/10 rounded-full blur-2xl"></div>

            <div className="flex items-center justify-between w-full border-b border-amber-600/30 pb-2">
              <span className="text-[10px] uppercase tracking-widest text-amber-500 font-bold">Liem Barber Shop Since 2015</span>
              <span className="text-xs text-amber-400 font-mono">🎴 DAILY TAROT</span>
            </div>

            <div className="text-center my-auto flex flex-col items-center">
              <div className="w-16 h-16 rounded-full border-2 border-dashed border-amber-500/50 flex items-center justify-center text-3xl mb-2 bg-amber-950/30 group-hover:scale-110 group-hover:border-amber-400 transition-all duration-300">
                ✨
              </div>
              <h4 className="text-base font-bold uppercase tracking-wider text-amber-300">Bốc Quẻ Vận May Đầu Ngày</h4>
              <p className="text-xs text-stone-400 mt-1">Chạm nhẹ để lật thẻ bài nhận lời chúc & quà tặng</p>
            </div>

            <div className="w-full bg-amber-950/50 border border-amber-500/40 rounded-lg py-1.5 text-center text-xs font-semibold text-amber-300 tracking-wider group-hover:bg-amber-600 group-hover:text-black transition-all">
              👉 CHẠM ĐỂ LẬT THẺ 3D
            </div>
          </div>

          {/* MẶT SAU: Thẻ bài ngửa hiện Quẻ & Voucher */}
          <div 
            className="absolute inset-0 w-full h-full rounded-2xl bg-gradient-to-br from-stone-950 via-neutral-900 to-amber-950/90 border-2 border-amber-400 p-5 flex flex-col justify-between overflow-hidden shadow-2xl backface-hidden"
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)'
            }}
          >
            <div className="flex items-center justify-between w-full border-b border-amber-500/40 pb-2">
              <span className="text-xs font-bold text-amber-400">{fortune.title}</span>
              <span className="text-[10px] bg-amber-500 text-black font-black px-2 py-0.5 rounded-full">{fortune.tag}</span>
            </div>

            <div className="my-auto py-1 text-center">
              <p className="text-xs italic text-stone-300 mb-2">"{fortune.quote}"</p>
              <div className="bg-black/60 border border-amber-500/40 rounded-xl p-2.5 shadow-inner">
                <div className="text-xs font-bold text-amber-300">{fortune.discount}</div>
                <div className="text-[11px] font-mono text-amber-500 mt-0.5 tracking-wider">MÃ: {fortune.codeText}</div>
              </div>
            </div>

            {role === 'customer' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleClaim();
                }}
                disabled={applied}
                className={`w-full py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-lg ${
                  applied
                    ? 'bg-stone-800 text-stone-400 border border-stone-700 cursor-default'
                    : 'bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 text-black hover:brightness-110 shadow-amber-500/30'
                }`}
              >
                {applied ? '✓ ĐÃ ÁP DỤNG VOUCHER' : '🎁 ÁP DỤNG NGAY KHI ĐẶT LỊCH'}
              </button>
            )}
            {role === 'stylist' && (
              <div className="text-center text-[11px] text-amber-400 font-semibold">
                ⭐ Chúc Sư Huynh ngày mới cắt đẹp & đón ngàn khách VIP!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
