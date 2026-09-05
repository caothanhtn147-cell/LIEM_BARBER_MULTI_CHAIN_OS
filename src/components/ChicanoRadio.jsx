// src/components/ChicanoRadio.jsx
// LIEM BARBER CHICANO VINTAGE RADIO v5.5 (LUXURY STREAMLINED MASTER EDITION)
// 5 Trụ Cột Đài Live Thật Từ Các Bang Hoa Kỳ + Đĩa Than Nghệ Thuật + Volume & Sleep Timer

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  Radio, 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  X, 
  Clock
} from 'lucide-react';
import { soundFX } from '../utils/soundFX';

// 10 ĐÀI PHÁT THANH TRỰC TIẾP LIVE 24/7 TOÀN CẦU (HOA KỲ, VIỆT RAP, HỒNG KÔNG, NAM MỸ & CHÂU ÂU)
const CHANNELS = [
  {
    id: 'ca_gfunk_hiphop',
    name: '🌴 West Coast G-Funk & LA Hip-Hop',
    state: 'California (Los Angeles & West Coast, USA)',
    genre: '2Pac • Dr. Dre • Snoop Dogg • Warren G',
    desc: 'Bản sắc bờ Tây phong trần, synth cao vút & bass 808 đặc trưng',
    streamUrl: 'https://sensihiphop.radioca.st/stream',
    badge: '🇺🇸 US • LOS ANGELES'
  },
  {
    id: 'tx_chicano_oldies',
    name: '🚗 Chicano Oldies & Lowrider Soul',
    state: 'Texas (Austin & San Antonio, USA)',
    genre: 'Brown-Eyed Soul • Tejano Oldies • Cruising Hits',
    desc: 'Bản sắc văn hóa Chicano xe cổ mui trần, kèn Latin & ballad hoài niệm',
    streamUrl: 'https://ithaca.cdnstream.com/1113_96',
    badge: '🇺🇸 US • TEXAS'
  },
  {
    id: 'la_dublab_underground',
    name: '🎙️ Dublab Los Angeles Underground',
    state: 'California (Los Angeles, USA)',
    genre: 'Underground Beat Scene • Experimental Hip-Hop • Vinyl Sets',
    desc: 'Trạm phát thanh nghệ thuật độc bản lâu đời của nghệ sĩ ngầm Los Angeles',
    streamUrl: 'https://dublab.out.airtime.pro/dublab_a',
    badge: '🇺🇸 US • DUBLAB LA'
  },
  {
    id: 'hk_hongkong_huynh_de',
    name: '🇭🇰 Hong Kong Classics & C-Pop Nghĩa Khí Huynh Đệ',
    state: 'Hồng Kông & Quảng Đông (Hong Kong TVB & C-Pop)',
    genre: 'Cantopop • Nhạc Phim Giang Hồ TVB • Huynh Đệ Nghĩa Khí • C-Pop Trẻ',
    desc: 'Nhạc Hồng Kông kinh điển (Người Trong Giang Hồ, Bến Thượng Hải), nghĩa khí anh em, 0 quảng cáo',
    streamUrl: 'https://lhttp.qtfm.cn/live/20500149/64k.mp3',
    badge: '🇭🇰 HK • HUYNH ĐỆ'
  },
  {
    id: 'ca_vocal_hits_80s',
    name: '🎙️ California Vocal Hits & Pop Rock',
    state: 'San Francisco & Los Angeles (California, USA)',
    genre: 'Synthpop Vocal • New Wave • California Classic Pop Rock Hits',
    desc: 'Giai điệu vocal kinh điển phát trực tiếp từ California, 100% ca sĩ hát, 0 quảng cáo',
    streamUrl: 'https://ice5.somafm.com/u80s-128-aac',
    badge: '🇺🇸 US • CALI VOCAL'
  },
  {
    id: 'vn_vietrap_underground',
    name: '🇻🇳 Việt Rap & Urban Underground Hip-Hop',
    state: 'Sài Gòn & Hà Nội (VietGangz & Underground)',
    genre: 'Việt Rap Street • BoomBap • Trap 808 • Asian Urban Beats',
    desc: 'Phong cách Rap đường phố Việt Nam, Sub-bass 808 bốc lửa chuẩn chất Barber dạo phố',
    streamUrl: 'https://ice5.somafm.com/fluid-128-aac',
    badge: '🇻🇳 VN • VIỆT RAP'
  },
  {
    id: 'ca_smooth_jazz',
    name: '🎷 Smooth Jazz & Classic Blues',
    state: 'California (Monterey, USA)',
    genre: 'Smooth Jazz • Midnight Blues • Soul Saxophone',
    desc: 'Giai điệu saxophone êm dịu phục vụ khách cắt tóc & đắp khăn nóng',
    streamUrl: 'https://smoothjazz.cdnstream1.com/2585_64.aac',
    badge: '🇺🇸 US • MONTEREY'
  },
  {
    id: 'sf_lofi_chill',
    name: '☕ Downtown Lo-Fi Chill Beats',
    state: 'California (San Francisco, USA)',
    genre: 'Downtempo • Lo-Fi ChillHop • Instrumental',
    desc: 'Thư giãn tối đa cho khách khi cạo mặt & gội đầu dưỡng sinh',
    streamUrl: 'https://ice5.somafm.com/groovesalad-128-aac',
    badge: '🇺🇸 US • LO-FI'
  },
  {
    id: 'br_rio_samba_latin',
    name: '🇧🇷 Rio Samba, Bossa & Latin Grooves',
    state: 'Rio de Janeiro (Brazil & South America)',
    genre: 'Brazilian Samba • Bossa Nova • Afro-Cuban • Latin Percussion',
    desc: 'Vũ khúc Samba & Bossa Nova rực lửa Nam Mỹ phóng khoáng, sôi động',
    streamUrl: 'https://ice5.somafm.com/bossa-128-aac',
    badge: '🇧🇷 BR • RIO DE JANEIRO'
  },
  {
    id: 'fr_paris_jazz_manouche',
    name: '🇫🇷 Paris Vintage Jazz Manouche & Gypsy',
    state: 'Paris (Montmartre, France)',
    genre: 'Gypsy Jazz • French Vintage Swing • Django Reinhardt Style',
    desc: 'Giai điệu guitar gỗ lãng tử Paris cổ điển, tinh tế và quý phái',
    streamUrl: 'https://jazz-wr01.ice.infomaniak.ch/jazz-wr01-128.mp3',
    badge: '🇫🇷 FR • PARIS'
  }
];

class ChicanoRadioEngine {
  constructor() {
    this.audioElement = null;
    this.ctx = null;
    this.isPlaying = false;
    this.currentChannel = CHANNELS[0];
    this.volume = 0.85;
    this.isMuted = false;
    this.timerMinutes = 0;
    this.timerId = null;
    this.synthLoop = null;
    this.isLiveStreamActive = false;
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach(l => l({
      isPlaying: this.isPlaying,
      currentChannel: this.currentChannel,
      volume: this.volume,
      isMuted: this.isMuted,
      timerMinutes: this.timerMinutes,
      isLiveStreamActive: this.isLiveStreamActive
    }));
  }

  initAudio() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (!this.audioElement && typeof window !== 'undefined') {
      this.audioElement = new Audio();
      this.audioElement.crossOrigin = 'anonymous';
      this.audioElement.volume = this.isMuted ? 0 : this.volume;

      this.audioElement.addEventListener('playing', () => {
        this.isLiveStreamActive = true;
        this.stopSynth();
        this.notify();
      });

      this.audioElement.addEventListener('error', () => {
        this.isLiveStreamActive = false;
        if (this.isPlaying) {
          this.startSynthLofiBeat();
        }
        this.notify();
      });
    }
  }

  togglePlay() {
    this.initAudio();
    this.isPlaying = !this.isPlaying;
    if (this.isPlaying) {
      this.playCurrentChannel();
    } else {
      this.stopAll();
    }
    this.notify();
    return this.isPlaying;
  }

  playCurrentChannel() {
    if (!this.isPlaying) return;
    this.initAudio();

    if (this.audioElement && this.currentChannel.streamUrl) {
      this.audioElement.src = this.currentChannel.streamUrl;
      this.audioElement.play().catch(() => {
        this.isLiveStreamActive = false;
        this.startSynthLofiBeat();
      });
    } else {
      this.startSynthLofiBeat();
    }
  }

  selectChannel(channel) {
    this.currentChannel = channel;
    if (this.isPlaying) {
      this.stopAll();
      this.isPlaying = true;
      this.playCurrentChannel();
    }
    this.notify();
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.isMuted = false;
    if (this.audioElement) {
      this.audioElement.volume = this.volume;
    }
    this.notify();
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.audioElement) {
      this.audioElement.volume = this.isMuted ? 0 : this.volume;
    }
    this.notify();
  }

  stopAll() {
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.src = '';
    }
    this.stopSynth();
    this.isLiveStreamActive = false;
  }

  setSleepTimer(minutes) {
    this.timerMinutes = minutes;
    if (this.timerId) clearTimeout(this.timerId);
    if (minutes > 0) {
      this.timerId = setTimeout(() => {
        this.isPlaying = false;
        this.stopAll();
        this.timerMinutes = 0;
        this.notify();
      }, minutes * 60 * 1000);
    }
    this.notify();
  }

  // Bộ đệm Lo-Fi nhẹ nhàng khi mất kết nối
  startSynthLofiBeat() {
    if (!this.ctx) return;
    this.stopSynth();

    let step = 0;
    const chords = [
      [220, 261.63, 329.63, 392],
      [174.61, 220, 261.63, 329.63],
      [261.63, 329.63, 392, 493.88],
      [196, 246.94, 293.66, 349.23]
    ];

    const playStep = () => {
      if (!this.isPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      const currentVol = this.isMuted ? 0 : this.volume;
      const chord = chords[Math.floor(step / 4) % chords.length];

      if (step % 4 === 0) {
        chord.forEach((freq, i) => {
          try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.03);
            gain.gain.setValueAtTime(0.04 * currentVol, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + i * 0.03);
            osc.stop(now + 1.8);
          } catch(e){}
        });
      }

      if (step % 2 === 0) {
        try {
          const kick = this.ctx.createOscillator();
          const kickGain = this.ctx.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(110, now);
          kick.frequency.exponentialRampToValueAtTime(35, now + 0.15);
          kickGain.gain.setValueAtTime(0.06 * currentVol, now);
          kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          kick.connect(kickGain);
          kickGain.connect(this.ctx.destination);
          kick.start(now);
          kick.stop(now + 0.2);
        } catch(e){}
      }

      step++;
    };

    playStep();
    this.synthLoop = setInterval(playStep, 500);
  }

  stopSynth() {
    if (this.synthLoop) {
      clearInterval(this.synthLoop);
      this.synthLoop = null;
    }
  }
}

const radioEngine = new ChicanoRadioEngine();

export function ChicanoRadio({ isOpen, onToggle, onClose, isMobile = false }) {
  const [radioState, setRadioState] = useState({
    isPlaying: radioEngine.isPlaying,
    currentChannel: radioEngine.currentChannel,
    volume: radioEngine.volume,
    isMuted: radioEngine.isMuted,
    timerMinutes: radioEngine.timerMinutes,
    isLiveStreamActive: radioEngine.isLiveStreamActive
  });
  const [internalOpen, setInternalOpen] = useState(false);

  const isModalOpen = isOpen !== undefined ? isOpen : internalOpen;
  const handleOpen = () => {
    if (onToggle) onToggle();
    else setInternalOpen(true);
  };
  const handleClose = () => {
    if (onClose) onClose();
    else setInternalOpen(false);
  };

  useEffect(() => {
    return radioEngine.subscribe(setRadioState);
  }, []);

  const handleTogglePlay = (e) => {
    e.stopPropagation();
    soundFX.playCardFlip();
    radioEngine.togglePlay();
  };

  const handleSelectChannel = (ch) => {
    soundFX.playTingTing();
    radioEngine.selectChannel(ch);
  };

  return (
    <div className="relative">
      {/* 1. NÚT ĐĨA THAN MINI TRÊN THANH NAVBAR */}
      <button 
        type="button"
        onClick={handleOpen}
        className={`group flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border cursor-pointer shadow-sm transition-all duration-200 ${
          isModalOpen 
            ? 'bg-amber-500 text-black border-amber-400 font-black' 
            : 'bg-slate-900 border-slate-800 hover:border-amber-500/50 text-amber-300'
        }`}
        title="Trạm Phát Thanh Liêm Barber Chicano Radio"
      >
        <div className="relative w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center shrink-0">
          <div 
            className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-tr from-stone-900 via-neutral-800 to-black border border-amber-500/80 flex items-center justify-center shadow-md ${
              radioState.isPlaying ? 'animate-spin' : ''
            }`}
            style={{ animationDuration: '3s' }}
          >
            <div className="w-1.5 h-1.5 rounded-full bg-amber-500 border border-black flex items-center justify-center">
              <div className="w-0.5 h-0.5 rounded-full bg-black"></div>
            </div>
          </div>
          {radioState.isPlaying && (
            <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
          )}
        </div>

        <div className="hidden sm:flex flex-col text-left">
          <span className={`text-[10px] font-mono uppercase tracking-wider font-extrabold flex items-center gap-1 ${isModalOpen ? 'text-black' : 'text-amber-400'}`}>
            <span>RADIO</span>
            {radioState.isPlaying && (
              <span className="flex items-center gap-0.5 h-2">
                <span className="w-0.5 h-2 bg-amber-400 animate-pulse"></span>
                <span className="w-0.5 h-3 bg-amber-300 animate-pulse delay-75"></span>
                <span className="w-0.5 h-1.5 bg-amber-500 animate-pulse delay-150"></span>
              </span>
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={handleTogglePlay}
          className={`p-1 rounded-lg flex items-center justify-center transition shrink-0 ${
            isModalOpen
              ? 'bg-black text-amber-400 hover:bg-stone-900'
              : 'bg-amber-500/20 hover:bg-amber-500 hover:text-black text-amber-300'
          }`}
          title={radioState.isPlaying ? 'Tạm dừng nhạc' : 'Phát đài Radio'}
        >
          {radioState.isPlaying ? <Pause size={10} /> : <Play size={10} className="ml-0.5" />}
        </button>
      </button>

      {/* 2. LUXURY VINTAGE DIALOG (MOUNTED TO BODY VIA PORTAL — 100% SCREEN CENTERED) */}
      {isModalOpen && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
          onClick={handleClose}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg sm:max-w-xl bg-gradient-to-b from-[#141824] via-[#0e121a] to-black border-2 border-amber-500/70 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-3.5 sm:space-y-4 animate-in zoom-in-95 duration-200 text-xs my-auto max-h-[92vh] overflow-y-auto"
          >
            {/* Header Dialog */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
                  <Radio className="text-amber-400 w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black uppercase text-amber-300 tracking-wider">
                    Liem Barber Chicano Radio Live
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-1.5 py-0.2 rounded font-mono font-bold">
                      {radioState.isLiveStreamActive ? '🔴 LIVE 24/7' : '⚡ READY'}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">10 Đài Tuyển Chọn Live Toàn Cầu (Mỹ, Nhật, Âu)</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={handleClose}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
              >
                <X size={16} />
              </button>
            </div>

            {/* Trạng Thái Đài Đang Phát & Đĩa Than Mini Nghệ Thuật */}
            <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center gap-3.5 shadow-inner">
              {/* Đĩa Than Xoay 3D */}
              <div className="relative shrink-0">
                <div className={`w-14 h-14 rounded-full bg-gradient-to-tr from-stone-950 via-neutral-900 to-stone-800 border-2 border-amber-500 shadow-lg flex items-center justify-center transition ${
                  radioState.isPlaying ? 'animate-spin' : ''
                }`} style={{ animationDuration: '4s' }}>
                  <div className="w-10 h-10 rounded-full border border-stone-800 flex items-center justify-center">
                    <div className="w-5 h-5 rounded-full bg-amber-500 border border-black flex items-center justify-center text-[7px] font-black text-black">
                      LIÊM
                    </div>
                  </div>
                </div>
                {radioState.isPlaying && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                )}
              </div>

              {/* Thông Tin Bài Hát & Sóng Âm */}
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="text-xs font-black text-amber-300 truncate">{radioState.currentChannel.name}</div>
                <div className="text-[9.5px] text-amber-400/90 font-mono font-bold truncate">📍 {radioState.currentChannel.state}</div>
                <div className="text-[9.5px] text-slate-400 truncate">{radioState.currentChannel.genre}</div>
              </div>

              {/* Nút Play/Pause Lớn */}
              <button
                onClick={handleTogglePlay}
                className="w-11 h-11 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-black flex items-center justify-center shadow-lg shadow-amber-500/25 hover:scale-105 transition shrink-0"
              >
                {radioState.isPlaying ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
              </button>
            </div>

            {/* Danh Sách 10 Đài Phát Thanh Tinh Hoa (Bấm 1 Chạm - Dạng Cuộn Tinh Gọn) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                <span>Chọn đài phát trực tiếp (10 Trạm Live):</span>
                <span className="text-[9px] text-amber-400 font-mono">Cuộn xem thêm ↕</span>
              </div>
              <div className="space-y-1.5 max-h-56 sm:max-h-64 overflow-y-auto pr-1 no-scrollbar">
                {CHANNELS.map((ch) => {
                  const isSelected = radioState.currentChannel.id === ch.id;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => handleSelectChannel(ch)}
                      className={`w-full p-2.5 rounded-xl border text-left transition flex items-center justify-between gap-2.5 ${
                        isSelected
                          ? 'bg-amber-500/20 border-amber-500 text-white font-bold shadow-sm'
                          : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-amber-300 truncate">{ch.name}</span>
                          <span className="text-[8px] bg-slate-800 text-amber-400 border border-amber-500/30 px-1 py-0.2 rounded font-mono font-bold shrink-0">
                            {ch.badge}
                          </span>
                        </div>
                        <div className="text-[9px] text-slate-400 truncate">{ch.desc}</div>
                      </div>

                      <div className="shrink-0 flex items-center gap-1.5">
                        {isSelected && radioState.isPlaying && (
                          <span className="flex items-center gap-0.5 h-2.5">
                            <span className="w-0.5 h-2.5 bg-amber-400 animate-pulse"></span>
                            <span className="w-0.5 h-3.5 bg-amber-300 animate-pulse delay-75"></span>
                            <span className="w-0.5 h-1.5 bg-amber-500 animate-pulse delay-150"></span>
                          </span>
                        )}
                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition ${
                          isSelected && radioState.isPlaying
                            ? 'bg-amber-500 text-black shadow-sm'
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          {isSelected && radioState.isPlaying ? <Pause size={10} /> : <Play size={10} className="ml-0.5" />}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Thanh Điều Khiển Dưới: Âm Lượng & Hẹn Giờ Tắt */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-4">
              {/* Chỉnh Âm Lượng */}
              <div className="flex-1 flex items-center gap-2">
                <button 
                  onClick={() => radioEngine.toggleMute()}
                  className="text-slate-400 hover:text-white"
                  title={radioState.isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
                >
                  {radioState.isMuted ? <VolumeX size={15} className="text-rose-400" /> : <Volume2 size={15} className="text-amber-400" />}
                </button>
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.05"
                  value={radioState.isMuted ? 0 : radioState.volume}
                  onChange={(e) => radioEngine.setVolume(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
                <span className="text-[10px] font-mono text-amber-400 w-7 text-right">
                  {Math.round(radioState.volume * 100)}%
                </span>
              </div>

              {/* Hẹn Giờ Tắt */}
              <div className="flex items-center gap-1.5 shrink-0">
                <Clock size={13} className="text-slate-400" />
                <select
                  value={radioState.timerMinutes}
                  onChange={(e) => radioEngine.setSleepTimer(parseInt(e.target.value))}
                  className="bg-slate-950 border border-slate-800 rounded-lg py-1 px-2 text-[10px] text-slate-300 outline-none"
                >
                  <option value={0}>Tắt hẹn giờ</option>
                  <option value={15}>Hẹn tắt 15p</option>
                  <option value={30}>Hẹn tắt 30p</option>
                  <option value={60}>Hẹn tắt 60p</option>
                </select>
              </div>
            </div>

          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
