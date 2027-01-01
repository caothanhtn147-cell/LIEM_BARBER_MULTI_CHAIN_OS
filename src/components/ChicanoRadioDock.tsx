import React, { useEffect, useRef, useState } from 'react';
import { ChevronUp, Disc3, Pause, Play, Radio, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { CHICANO_RADIO_STATIONS } from '../core/radioStations';
import { Locale } from '../core/types';

interface ChicanoRadioDockProps {
  locale: Locale;
  enabled: boolean;
}

/**
 * Header-Integrated Chicano Radio Popover (Zero Floating Overlap on PC & Mobile).
 * Lives inside AppShellHeader so audio streams smoothly across route transitions
 * without EVER covering chair cards, search inputs, or mobile sticky CTAs.
 */
export const ChicanoRadioDock: React.FC<ChicanoRadioDockProps> = ({ locale, enabled }) => {
  const [stationIdx, setStationIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [volume, setVolume] = useState(0.65);
  const [muted, setMuted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const station = CHICANO_RADIO_STATIONS[stationIdx] ?? CHICANO_RADIO_STATIONS[0];

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = muted ? 0 : volume;
  }, [volume, muted]);

  useEffect(() => {
    if (!enabled && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setDrawerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  if (!enabled) return null;

  const startPlayback = async (targetIdx: number, useFallback = false) => {
    const el = audioRef.current;
    const st = CHICANO_RADIO_STATIONS[targetIdx] ?? CHICANO_RADIO_STATIONS[0];
    if (!el) return;
    setStreamError(null);
    setIsBuffering(true);
    const url = useFallback && st.fallbackUrl ? st.fallbackUrl : st.streamUrl;
    el.src = url;
    try {
      await el.play();
      setIsPlaying(true);
      setIsBuffering(false);
    } catch {
      if (!useFallback && st.fallbackUrl) {
        await startPlayback(targetIdx, true);
      } else {
        setIsPlaying(false);
        setIsBuffering(false);
        setStreamError(locale === 'vi' ? 'Đài tạm bận — thử chuyển kênh kế tiếp.' : 'Station busy — try next channel.');
      }
    }
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      setIsBuffering(false);
    } else {
      void startPlayback(stationIdx);
    }
  };

  const selectStation = (idx: number) => {
    setStationIdx(idx);
    void startPlayback(idx);
  };

  const nextStation = () => {
    const next = (stationIdx + 1) % CHICANO_RADIO_STATIONS.length;
    selectStation(next);
  };

  return (
    <div ref={wrapRef} className="relative">
      <audio ref={audioRef} preload="none" />

      <button
        type="button"
        onClick={() => setDrawerOpen((v) => !v)}
        aria-expanded={drawerOpen}
        aria-label={locale === 'vi' ? 'Mở Chicano Barber Radio (10 đài)' : 'Open Chicano Barber Radio'}
        className={`btn-tactile relative inline-flex items-center justify-center gap-1.5 h-10 px-2.5 rounded-xl border text-xs font-semibold ${
          isPlaying
            ? 'border-heritage-brass bg-heritage-walnut text-heritage-brass'
            : 'border-heritage-ivory/15 bg-heritage-leather text-heritage-parchment hover:text-heritage-ivory hover:border-heritage-brass/60'
        }`}
      >
        <Disc3
          className={`w-4 h-4 shrink-0 ${isPlaying && !isBuffering ? 'animate-spin text-heritage-brass' : ''}`}
          aria-hidden="true"
        />
        <span className="hidden md:inline max-w-[96px] truncate">
          {isPlaying ? station.tag : 'Radio'}
        </span>
        {isPlaying && (
          <span className="w-2 h-2 rounded-full bg-heritage-sage shrink-0" aria-hidden="true" />
        )}
      </button>

      {drawerOpen && (
        <section
          aria-label="Chicano Barber Radio"
          className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-auto sm:mt-2 w-[min(92vw,360px)] rounded-2xl bg-heritage-leather/98 backdrop-blur-md border border-heritage-brass/40 shadow-2xl overflow-hidden z-50"
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-heritage-ivory/10 bg-heritage-ink/85">
            <div className="flex items-center gap-2 min-w-0">
              <Radio className="w-4 h-4 text-heritage-brass shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-heritage-ivory truncate">
                  CHICANO BARBER RADIO
                </p>
                <p className="text-xs text-heritage-parchment truncate">
                  10 {locale === 'vi' ? 'kênh tuyển chọn · 0% quảng cáo' : 'curated stations · ad-free'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label={locale === 'vi' ? 'Thu gọn Radio' : 'Minimize Radio'}
              className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-heritage-parchment hover:text-heritage-ivory hover:bg-heritage-walnut"
            >
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="px-4 py-3 bg-heritage-walnut/40 border-b border-heritage-ivory/10 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-block px-2 py-0.5 rounded bg-heritage-brass/20 text-heritage-brass font-mono text-[11px] font-bold">
                {station.tag}
              </span>
              <p className="mt-1 text-sm font-bold text-heritage-ivory truncate">{station.name}</p>
              <p className="text-xs text-heritage-parchment truncate">{station.genre}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
                className="btn-tactile w-11 h-11 rounded-xl bg-heritage-brass text-heritage-ink inline-flex items-center justify-center hover:bg-heritage-brassHover"
              >
                {isPlaying ? <Pause className="w-5 h-5" aria-hidden="true" /> : <Play className="w-5 h-5" aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={nextStation}
                aria-label={locale === 'vi' ? 'Chuyển đài kế tiếp' : 'Next station'}
                className="btn-tactile w-11 h-11 rounded-xl border border-heritage-ivory/15 bg-heritage-ink text-heritage-ivory inline-flex items-center justify-center hover:border-heritage-brass"
              >
                <SkipForward className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="px-4 py-2 border-b border-heritage-ivory/10 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-heritage-parchment hover:text-heritage-ivory"
            >
              {muted ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setMuted(false);
                setVolume(Number(e.target.value));
              }}
              aria-label="Âm lượng Radio"
              className="w-full accent-[#C89D54] h-1.5"
            />
          </div>

          {streamError && (
            <p className="px-4 py-2 text-xs text-red-300 bg-heritage-oxbloodSoft border-b border-heritage-oxblood">
              {streamError}
            </p>
          )}

          <ul className="max-h-60 overflow-y-auto divide-y divide-heritage-ivory/10">
            {CHICANO_RADIO_STATIONS.map((st, idx) => {
              const active = idx === stationIdx;
              return (
                <li key={st.id}>
                  <button
                    type="button"
                    onClick={() => selectStation(idx)}
                    className={`w-full text-left px-4 py-2.5 min-h-[44px] flex items-center justify-between gap-2 transition-colors ${
                      active ? 'bg-heritage-walnut text-heritage-brass' : 'hover:bg-heritage-ink/60 text-heritage-ivory'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{st.name}</p>
                      <p className="text-[11px] text-heritage-parchment truncate">{st.genre}</p>
                    </div>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-heritage-ivory/15 shrink-0">
                      {active && isPlaying ? 'LIVE' : st.tag}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
};
