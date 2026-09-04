import React, { useState } from 'react';
import { Trophy, Award, Sparkles, ChevronRight, X, Star } from 'lucide-react';

export function HallOfFameBanner({ hallOfFame, onOpenShowcase }) {
  const [isDismissed, setIsDismissed] = useState(false);
  if (!hallOfFame || isDismissed) return null;

  const topBranch = hallOfFame.topBranch;
  const topBarber = hallOfFame.topBarber;
  const clientChoice = hallOfFame.clientChoice;
  const breakthrough = hallOfFame.breakthrough;

  // Single ticker phrase chunk
  const renderTickerContent = () => (
    <div className="flex items-center gap-6 text-xs whitespace-nowrap px-4">
      {/* Top Branch */}
      <span className="flex items-center gap-1.5">
        <span className="text-sm">{topBranch?.avatar || '🏢'}</span>
        <span className="text-amber-400 font-bold uppercase tracking-wider text-[11px]">CHI NHÁNH VÔ ĐỊCH:</span>
        <b className="text-white font-extrabold">{topBranch?.branchName}</b>
        <span className="text-emerald-400 font-mono font-bold bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/40">
          {topBranch?.achievementRate || '100%'} KPI
        </span>
      </span>

      <span className="text-amber-500/60 text-sm">★</span>

      {/* Top Stylist - Golden Scissors */}
      <span className="flex items-center gap-1.5">
        <span className="text-sm">{topBarber?.avatar || '🧔‍♂️'}</span>
        <span className="text-amber-400 font-bold uppercase tracking-wider text-[11px]">BÀN TAY VÀNG:</span>
        <b className="text-amber-300 font-extrabold">{topBarber?.stylistName}</b>
        <span className="text-amber-400 font-mono font-bold bg-amber-500/20 px-2 py-0.5 rounded-full border border-amber-500/40">
          {topBarber?.haircutsCount || 100}+ Đầu Cắt (5.0 ⭐)
        </span>
      </span>

      <span className="text-amber-500/60 text-sm">★</span>

      {/* Client Choice Award */}
      <span className="flex items-center gap-1.5">
        <span className="text-sm">{clientChoice?.avatar || '💇‍♂️'}</span>
        <span className="text-amber-400 font-bold uppercase tracking-wider text-[11px]">KHÁCH YÊU THÍCH NHẤT:</span>
        <b className="text-white font-extrabold">{clientChoice?.stylistName}</b>
        <span className="text-cyan-400 font-mono text-[11px]">({clientChoice?.reviewsCount}+ Đánh Giá 5 Sao)</span>
      </span>

      <span className="text-amber-500/60 text-sm">★</span>

      {/* Breakthrough Branch */}
      <span className="flex items-center gap-1.5">
        <span className="text-sm">{breakthrough?.avatar || '🗼'}</span>
        <span className="text-amber-400 font-bold uppercase tracking-wider text-[11px]">TĂNG TRƯỞNG ĐỘT PHÁ:</span>
        <b className="text-white font-extrabold">{breakthrough?.branchName}</b>
        <span className="text-purple-400 font-mono font-bold bg-purple-500/20 px-2 py-0.5 rounded-full border border-purple-500/40">
          {breakthrough?.growthRate || '+100%'}
        </span>
      </span>

      <span className="text-amber-500/60 text-sm">★</span>
    </div>
  );

  return (
    <div className="bg-gradient-to-r from-[#1c1204] via-[#2a1b06] to-[#120e06] border-y border-amber-500/50 py-2 shadow-xl text-xs relative overflow-hidden group select-none">
      
      {/* Gold Ambient Shimmer */}
      <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 via-amber-400/15 to-amber-500/5 pointer-events-none" />

      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 px-3 md:px-6 relative z-10">
        
        {/* Left Static Badge */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 text-black font-black text-[10px] uppercase tracking-wider shrink-0 shadow-md">
          <Trophy className="w-3.5 h-3.5 fill-black" />
          <span>VINH DANH 24/7</span>
        </div>

        {/* Continuous Seamless Infinite Marquee Track (Double-Buffered) */}
        <div className="flex-1 overflow-hidden relative marquee-container cursor-pointer" onClick={onOpenShowcase}>
          <div className="flex marquee-track will-change-transform">
            {/* Stream 1 */}
            {renderTickerContent()}
            {/* Stream 2 (Seamless Infinite Loop) */}
            {renderTickerContent()}
          </div>
        </div>

        {/* Action Button & Dismiss */}
        <div className="flex items-center gap-1.5 shrink-0 pl-2">
          <button
            onClick={onOpenShowcase}
            className="flex items-center gap-1 px-2 sm:px-3 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black font-bold text-[10px] sm:text-[11px] border border-amber-500/40 transition shadow-sm"
          >
            <Sparkles className="w-3 h-3" />
            <span className="hidden xs:inline sm:inline">Xem Bảng Vàng</span>
            <span className="inline xs:hidden sm:hidden">Bảng Vàng</span>
            <ChevronRight className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
          </button>

          <button
            onClick={() => setIsDismissed(true)}
            className="p-1 text-slate-500 hover:text-slate-300 transition"
            title="Đóng thanh vinh danh"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

      {/* Pure CSS GPU 60fps Marquee Animation with Pause on Hover/Touch (75s Eye-Care Speed) */}
      <style>{`
        .marquee-container {
          mask-image: linear-gradient(to right, transparent, black 4%, black 96%, transparent);
          -webkit-mask-image: linear-gradient(to right, transparent, black 4%, black 96%, transparent);
          text-rendering: optimizeLegibility;
          -webkit-font-smoothing: subpixel-antialiased;
        }

        .marquee-track {
          display: flex;
          width: max-content;
          animation: marqueeScroll 75s linear infinite;
        }

        .marquee-container:hover .marquee-track,
        .marquee-container:active .marquee-track {
          animation-play-state: paused;
        }

        @keyframes marqueeScroll {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-50%, 0, 0);
          }
        }
      `}</style>
    </div>
  );
}
