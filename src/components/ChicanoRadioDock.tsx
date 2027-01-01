import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Disc3, Pause, Play, Radio, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { CHICANO_RADIO_STATIONS } from '../core/radioStations';
import { Locale } from '../core/types';

interface ChicanoRadioDockProps {
  locale: Locale;
  enabled: boolean;
}

/**
 * Persistent NTS/Poolsuite-inspired Floating Radio Mini-Dock.
 * Lives at App root so audio streams smoothly across route transitions.
 * Strictly NEVER auto-plays on load; stays collapsed to a 44px button above mobile sticky CTAs.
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
    <div className="no-print fixed bottom-20 sm:bottom-5 right-3 sm:right-5 z-40 flex flex-col items-end gap-2">
      <audio ref={audioRef} preload="none" />

      {drawerOpen && (
        <section
          aria-label="Chicano Barber Radio"
          className="w-[min(92vw,360px)] rounded-2xl bg-heritage-leather/95 backdrop-blur-md border border-heritage-brass/40 shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-heritage-ivory/10 bg-heritage-ink/80">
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
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-heritage-parchment hover:text-heritage-ivory hover:bg-heritage-walnut"
            >
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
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
                className="btn-tactile w-10 h-11 rounded-xl border border-heritage-ivory/15 bg-heritage-ink text-heritage-ivory inline-flex items-center justify-center hover:border-heritage-brass"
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
              className="text-heritage-parchment hover:text-heritage-ivory"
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
                    className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-2 transition-colors ${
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

      {/* Compact Floating Capsule (44px touch target, never overlaps primary CTAs) */}
      <div className="flex items-center gap-1.5 rounded-full bg-heritage-leather/95 border border-heritage-brass/40 px-2 py-1.5 shadow-xl backdrop-blur-md">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Tạm dừng Radio' : 'Phát Chicano Radio'}
          className="btn-tactile w-9 h-9 rounded-full bg-heritage-brass text-heritage-ink inline-flex items-center justify-center shrink-0"
        >
          {isPlaying ? <Pause className="w-4 h-4" aria-hidden="true" /> : <Play className="w-4 h-4" aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="btn-tactile flex items-center gap-2 pr-2.5 h-9 text-left"
        >
          <Disc3
            className={`w-4 h-4 text-heritage-brass shrink-0 ${isPlaying && !isBuffering ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span className="text-xs font-semibold text-heritage-ivory max-w-[130px] sm:max-w-[180px] truncate">
            {isBuffering ? (locale === 'vi' ? 'Đang kết nối...' : 'Connecting...') : isPlaying ? station.name : 'Chicano Radio'}
          </span>
        </button>
      </div>
    </div>
  );
};
