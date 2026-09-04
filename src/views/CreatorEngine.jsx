import React, { useState, useRef, useEffect } from 'react';
import { 
  Video, 
  Sparkles, 
  ExternalLink, 
  Copy, 
  Check, 
  Music, 
  Share2, 
  Download, 
  Play, 
  Pause,
  Layers,
  Flame,
  Camera,
  Image as ImageIcon
} from 'lucide-react';
import { CAPCUT_TEMPLATES, BRAND_CONFIG } from '../data/mockData';
import { t } from '../utils/security';

export function CreatorEngine({ clientContext, brandConfig = BRAND_CONFIG, lang = 'vi' }) {
  const [selectedTemplate, setSelectedTemplate] = useState(CAPCUT_TEMPLATES[0]);
  const [copiedKey, setCopiedKey] = useState(null);

  // In-App Reel Maker Studio State
  const [beforeImage, setBeforeImage] = useState('https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600');
  const [afterImage, setAfterImage] = useState('https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=600');
  const [isPlayingReel, setIsPlayingReel] = useState(false);
  const [sliderPosition, setSliderPosition] = useState(50);
  const [selectedSound, setSelectedSound] = useState('Phonk Brazil Trending (130 BPM)');

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleOpenCapCutDeepLink = () => {
    const textToCopy = `${selectedTemplate.hookText}\n\n${selectedTemplate.caption}\n\n${selectedTemplate.hashtags}`;
    navigator.clipboard.writeText(textToCopy);
    alert(`✨ Đã tự động copy Hook 3s, Caption & Hashtags!\n\nĐang mở thẳng Mẫu CapCut "${selectedTemplate.title}"...`);
    window.open(selectedTemplate.capcutDeepLink, '_blank');
  };

  // Auto-animate reel preview
  useEffect(() => {
    let interval;
    if (isPlayingReel) {
      interval = setInterval(() => {
        setSliderPosition(prev => {
          if (prev >= 100) return 0;
          return prev + 2;
        });
      }, 50);
    }
    return () => clearInterval(interval);
  }, [isPlayingReel]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#1c150c] via-[#121824] to-[#0a0d14] border border-amber-500/40 rounded-3xl p-6 shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-extrabold text-xs uppercase tracking-wider mb-2 border border-amber-500/30">
            <Flame className="w-3.5 h-3.5 text-amber-400" /> Cỗ Máy Biến Thợ Thành Creator Triệu View
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white">
            CapCut Creator & In-App Transformation Studio 🎬
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Mở thẳng Template CapCut chuẩn đích HOẶC tạo video biến hình Before/After ngay trong app không cần kỹ năng dựng!
          </p>
        </div>

        <button
          onClick={handleOpenCapCutDeepLink}
          className="px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs shadow-xl shadow-amber-500/20 transition flex items-center gap-2"
        >
          <ExternalLink className="w-4 h-4" />
          <span>Mở Mẫu CapCut & Copy Kịch Bản (1 Chạm)</span>
        </button>
      </div>

      {/* Main Studio Grid: In-App Reel Maker (Left) vs CapCut Viral Library (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: In-App Video Reel Maker Studio (6 Cols) */}
        <div className="lg:col-span-6 bg-[#121824] border border-amber-500/30 rounded-3xl p-6 space-y-5 shadow-2xl">
          
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-black text-white text-base flex items-center gap-1.5">
                <span>⚡</span> Trình Tạo Video Biến Hình Trực Tiếp (In-App)
              </h3>
              <p className="text-[11px] text-slate-400">Nạp 1 ảnh Trước + 1 ảnh Sau để xem màn biến hình giật giật</p>
            </div>
            <button
              onClick={() => setIsPlayingReel(!isPlayingReel)}
              className="px-3 py-1.5 rounded-xl bg-amber-500 text-black font-bold text-xs flex items-center gap-1.5 shadow-md"
            >
              {isPlayingReel ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlayingReel ? 'Tạm Dừng' : 'Chạy Video'}</span>
            </button>
          </div>

          {/* Interactive Split-Screen Transformation Canvas */}
          <div 
            className="relative w-full aspect-[9/12] max-h-[380px] bg-black rounded-2xl overflow-hidden border-2 border-amber-500/50 shadow-2xl mx-auto cursor-ew-resize touch-none select-none"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const pos = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
              setSliderPosition(pos);
            }}
            onMouseMove={(e) => {
              if (e.buttons === 1) {
                const rect = e.currentTarget.getBoundingClientRect();
                const pos = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                setSliderPosition(pos);
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length > 0) {
                const rect = e.currentTarget.getBoundingClientRect();
                const pos = Math.max(0, Math.min(100, ((e.touches[0].clientX - rect.left) / rect.width) * 100));
                setSliderPosition(pos);
              }
            }}
          >
            
            {/* After Image (Background) */}
            <img
              src={afterImage}
              alt="After Haircut"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute top-3 right-3 px-2 py-1 rounded-lg bg-black/70 text-amber-300 font-extrabold text-[10px] border border-amber-500/40">
              ✨ AFTER (CHUẨN CHICANO)
            </div>

            {/* Before Image (Foreground Clipped) */}
            <div
              className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-white"
              style={{ width: `${sliderPosition}%` }}
            >
              <img
                src={beforeImage}
                alt="Before Haircut"
                className="absolute inset-0 w-full h-full object-cover max-w-none"
                style={{ width: '100%', height: '100%' }}
              />
              <div className="absolute top-3 left-3 px-2 py-1 rounded-lg bg-black/70 text-slate-300 font-bold text-[10px] border border-slate-700">
                ⚠️ BEFORE
              </div>
            </div>

            {/* Center Slider Handle */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-amber-500 text-black font-black text-xs flex items-center justify-center shadow-2xl border-2 border-white cursor-ew-resize pointer-events-none"
              style={{ left: `${sliderPosition}%` }}
            >
              ↔
            </div>

            {/* Liem Barber Watermark */}
            <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end bg-gradient-to-t from-black/90 via-black/40 to-transparent p-2 rounded-xl">
              <div>
                <div className="text-[11px] font-black text-white tracking-wider">{brandConfig.name}</div>
                <div className="text-[9px] text-amber-400 font-semibold">{brandConfig.tagline}</div>
              </div>
              <span className="text-[9px] text-slate-300 font-mono">🎵 {selectedSound}</span>
            </div>

          </div>

          {/* Interactive Controls for Photos & Music */}
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-slate-400 block mb-1">Link Ảnh Trước (Before):</label>
                <input
                  value={beforeImage}
                  onChange={e => setBeforeImage(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-white outline-none focus:border-amber-400 text-[11px]"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Link Ảnh Sau (After):</label>
                <input
                  value={afterImage}
                  onChange={e => setAfterImage(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-white outline-none focus:border-amber-400 text-[11px]"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => alert("🎉 Đã render và lưu video biến hình MP4 vào thư viện máy!")}
                className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs shadow-md flex items-center justify-center gap-1.5 transition"
              >
                <Download className="w-4 h-4" />
                <span>Xuất Video Biến Hình (1080p 60fps)</span>
              </button>

              <button
                onClick={() => window.open(selectedTemplate.soundUrl, '_blank')}
                className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 flex items-center gap-1.5 transition"
              >
                <Music className="w-4 h-4 text-amber-400" />
                <span>Mở Nhạc TikTok</span>
              </button>
            </div>
          </div>

        </div>

        {/* Right Column: CapCut Template Deep-Links & Storyboard Teleprompter (6 Cols) */}
        <div className="lg:col-span-6 space-y-4">
          
          <div className="font-extrabold text-xs text-slate-300 uppercase tracking-wider flex items-center justify-between">
            <span>Kho Mẫu CapCut Triệu View Được Chọn Lọc:</span>
            <span className="text-amber-400 font-mono">{CAPCUT_TEMPLATES.length} Mẫu VIP</span>
          </div>

          <div className="space-y-3">
            {CAPCUT_TEMPLATES.map(tmpl => (
              <div
                key={tmpl.id}
                onClick={() => setSelectedTemplate(tmpl)}
                className={`p-4 rounded-2xl border transition cursor-pointer ${
                  selectedTemplate.id === tmpl.id
                    ? 'bg-amber-500/15 border-amber-500 shadow-lg shadow-amber-500/10'
                    : 'bg-[#121824] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-500 text-black uppercase">
                    {tmpl.badge}
                  </span>
                  <span className="text-xs font-mono text-slate-400">⏱ {tmpl.durationSec}s</span>
                </div>

                <h4 className="font-bold text-white text-sm mt-2">{tmpl.title}</h4>

                {/* Hook Teleprompter */}
                <div className="bg-slate-900/90 rounded-xl p-3 border border-slate-800 mt-2.5 text-xs space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-amber-400 font-bold flex items-center gap-1 text-[11px]">
                      <Flame className="w-3.5 h-3.5" /> Hook 3 Giây Đầu Giữ Chân Khách:
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        copyText(tmpl.hookText, tmpl.id + '_hook');
                      }}
                      className="text-[10px] text-slate-400 hover:text-amber-400 flex items-center gap-0.5"
                    >
                      {copiedKey === tmpl.id + '_hook' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === tmpl.id + '_hook' ? 'Đã copy' : 'Copy Hook'}</span>
                    </button>
                  </div>
                  <p className="italic text-slate-200 text-[11px] leading-relaxed">{tmpl.hookText}</p>
                </div>

                {/* Storyboard Camera Angles */}
                <div className="mt-2.5 text-[11px] text-slate-400 space-y-1">
                  <span className="font-bold text-slate-300 block">🎬 Storyboard Góc Quay Chuẩn:</span>
                  {tmpl.storyboard.map((step, sIdx) => (
                    <div key={sIdx} className="pl-2 border-l-2 border-amber-500/40 text-[10px] text-slate-300">
                      {step}
                    </div>
                  ))}
                </div>

                {/* Direct Action Button */}
                <div className="mt-3 pt-2.5 border-t border-slate-800 flex justify-between items-center">
                  <span className="text-[10px] text-slate-500 font-mono">🎵 {tmpl.soundTitle}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(tmpl.capcutDeepLink, '_blank');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-black text-slate-200 text-xs font-bold transition flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Mở Template CapCut</span>
                  </button>
                </div>

              </div>
            ))}
          </div>

        </div>

      </div>

    </div>
  );
}
