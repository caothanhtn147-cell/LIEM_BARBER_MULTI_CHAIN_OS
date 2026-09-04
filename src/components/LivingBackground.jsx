import React, { useEffect, useState, useMemo } from 'react';
import { INITIAL_THEMES } from '../data/mockData';

export function LivingBackground({ 
  currentThemeId = 'chicano_gold', 
  enableParticles = true, 
  enableSpotlight = true,
  branches = [],
  artShowcase = [],
  hallOfFame = null,
  enablePhotoStream = true,
  streamIntervalSec = 18,
  themeScaleMode = 'contain'
}) {
  const theme = INITIAL_THEMES.find(t => t.id === currentThemeId) || INITIAL_THEMES[0];
  const [mousePos, setMousePos] = useState({ x: -1000, y: -1000 });

  // Compile Dynamic Photo Stream List (Double-Buffer Pool)
  const photoPool = useMemo(() => {
    const pool = [];
    
    // 1. KPI Winner Photos (Top Priority)
    if (hallOfFame?.topBranch?.branchId) {
      const topB = branches.find(b => b.id === hallOfFame.topBranch.branchId);
      if (topB?.imageUrl) pool.push({ url: topB.imageUrl, caption: `🏆 Chi Nhánh Vô Địch: ${topB.name}` });
    }

    // 2. Art Masterpieces & Brand Memories
    if (artShowcase && artShowcase.length > 0) {
      artShowcase.forEach(art => {
        if (art.imageUrl) pool.push({ url: art.imageUrl, caption: `🎨 ${art.title}` });
      });
    }

    // 3. 20+ Branch Spaces
    if (branches && branches.length > 0) {
      branches.slice(0, 8).forEach(b => {
        if (b.imageUrl) pool.push({ url: b.imageUrl, caption: `🏢 ${b.name}` });
      });
    }

    // 4. Theme Default Fallback
    if (theme.bgImageUrl) {
      pool.push({ url: theme.bgImageUrl, caption: theme.nameVi });
    }

    return pool.length > 0 ? pool : [{ url: theme.bgImageUrl, caption: 'Liem Barber Shop' }];
  }, [branches, artShowcase, hallOfFame, theme]);

  // Double-Buffer Crossfade State (Buffer A & Buffer B)
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeBuffer, setActiveBuffer] = useState('A'); // 'A' | 'B'
  const [bufferAUrl, setBufferAUrl] = useState(photoPool[0]?.url || theme.bgImageUrl);
  const [bufferBUrl, setBufferBUrl] = useState(photoPool[1]?.url || photoPool[0]?.url || theme.bgImageUrl);

  // Auto-Rotate Background Photos every streamIntervalSec (Zero Memory Leak)
  useEffect(() => {
    if (!enablePhotoStream || photoPool.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex(prev => {
        const nextIndex = (prev + 1) % photoPool.length;
        const nextPhoto = photoPool[nextIndex]?.url;

        setActiveBuffer(curr => {
          if (curr === 'A') {
            setBufferBUrl(nextPhoto);
            return 'B';
          } else {
            setBufferAUrl(nextPhoto);
            return 'A';
          }
        });

        return nextIndex;
      });
    }, streamIntervalSec * 1000);

    return () => clearInterval(interval);
  }, [enablePhotoStream, photoPool, streamIntervalSec]);

  // Force immediate update to Theme Background Image when currentThemeId changes
  useEffect(() => {
    if (theme?.bgImageUrl) {
      setBufferAUrl(theme.bgImageUrl);
      setActiveBuffer('A');
    }
  }, [currentThemeId, theme?.bgImageUrl]);

  // Spotlight mouse tracker (Lightweight throttled)
  useEffect(() => {
    if (!enableSpotlight) return;
    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [enableSpotlight]);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none">
      
      {/* 1. LAYER 1: AMBIENT BLURRED BACKDROP AURA (Lấp đầy không gian bằng hào quang màu sắc) */}
      <div 
        className="absolute inset-0 bg-cover bg-center filter blur-3xl opacity-40 scale-110 transition-all duration-1000"
        style={{
          backgroundImage: `url(${activeBuffer === 'A' ? bufferAUrl : bufferBUrl})`
        }}
      />

      {/* 2. LAYER 2: CRISP CONTAINED/COVER SUBJECT (Hiển thị 100% trọn vẹn bức ảnh không cắt góc) */}
      {/* Buffer A */}
      <div 
        className={`absolute inset-0 will-change-transform transition-all duration-1000 ${
          themeScaleMode === 'contain' 
            ? 'bg-contain bg-no-repeat bg-center ' + (activeBuffer === 'A' ? 'opacity-80 md:opacity-90' : 'opacity-0')
            : 'bg-cover bg-center ' + (activeBuffer === 'A' ? 'opacity-55 md:opacity-65' : 'opacity-0')
        }`}
        style={{
          backgroundImage: `url(${bufferAUrl})`,
          animation: themeScaleMode === 'contain' ? 'none' : 'kenBurnsZoom 30s ease-in-out infinite alternate',
          transform: 'translate3d(0, 0, 0)'
        }}
      />

      {/* Buffer B */}
      <div 
        className={`absolute inset-0 will-change-transform transition-all duration-1000 ${
          themeScaleMode === 'contain' 
            ? 'bg-contain bg-no-repeat bg-center ' + (activeBuffer === 'B' ? 'opacity-80 md:opacity-90' : 'opacity-0')
            : 'bg-cover bg-center ' + (activeBuffer === 'B' ? 'opacity-55 md:opacity-65' : 'opacity-0')
        }`}
        style={{
          backgroundImage: `url(${bufferBUrl})`,
          animation: themeScaleMode === 'contain' ? 'none' : 'kenBurnsZoom 30s ease-in-out infinite alternate-reverse',
          transform: 'translate3d(0, 0, 0)'
        }}
      />

      {/* 3. LAYER 3: DYNAMIC THEME GRADIENT OVERLAY (Đảm bảo đọc chữ siêu rõ mà vẫn thấy trọn ảnh) */}
      <div className={`absolute inset-0 bg-gradient-to-b ${theme.bgGradient} opacity-60 md:opacity-50 transition-all duration-700`} />

      {/* 2.5 AUTHENTIC CHICANO BANDANA / TURBAN PAISLEY PATTERN TILE OVERLAY */}
      <div 
        className={`absolute inset-0 transition-opacity duration-700 pointer-events-none ${
          currentThemeId === 'chicano_bandana' ? 'opacity-20 mix-blend-screen' : 'opacity-[0.035] mix-blend-plus-lighter'
        }`}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='120' height='120' viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-rule='evenodd'%3E%3Cpath d='M60 15c-5 0-10 6-10 13 0 9 10 22 10 22s10-13 10-22c0-7-5-13-10-13zm0 6c2.5 0 5 3 5 7 0 5-5 12-5 12s-5-7-5-12c0-4 2.5-7 5-7z'/%3E%3Cpath d='M15 60c0-5 6-10 13-10 9 0 22 10 22 10s-13 10-22 10c-7 0-13-5-13-10zm6 0c0 2.5 3 5 7 5 5 0 12-5 12-5s-7-5-12-5c-4 0-7 2.5-7 5z'/%3E%3Cpath d='M105 60c0 5-6 10-13 10-9 0-22-10-22-10s13-10 22-10c7 0 13 5 13 10zm-6 0c0-2.5-3-5-7-5-5 0-12 5-12 5s7 5 12 5c4 0 7-2.5 7-5z'/%3E%3Cpath d='M60 105c5 0 10-6 10-13 0-9-10-22-10-22s-10 13-10 22c0 7 5 13 10 13zm0-6c-2.5 0-5-3-5-7 0-5 5-12 5-12s5 7 5 12c0 4-2.5 7-5 7z'/%3E%3Ccircle cx='60' cy='60' r='5'/%3E%3Ccircle cx='60' cy='60' r='10' fill='none' stroke='%23ffffff' stroke-width='1.5' stroke-dasharray='2,2'/%3E%3Cpath d='M60 42l2 4 4 2-4 2-2 4-2-4-4-2 4-2z'/%3E%3Cpath d='M10 10l3 5 5 3-5 3-3 5-3-5-5-3 5-3z'/%3E%3Cpath d='M110 10l3 5 5 3-5 3-3 5-3-5-5-3 5-3z'/%3E%3Cpath d='M10 110l3 5 5 3-5 3-3 5-3-5-5-3 5-3z'/%3E%3Cpath d='M110 110l3 5 5 3-5 3-3 5-3-5-5-3 5-3z'/%3E%3Ccircle cx='35' cy='35' r='3'/%3E%3Ccircle cx='85' cy='35' r='3'/%3E%3Ccircle cx='35' cy='85' r='3'/%3E%3Ccircle cx='85' cy='85' r='3'/%3E%3C/g%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '120px 120px'
        }}
      />

      {/* 3. Pure CSS GPU Accelerated Living Particles / Embers */}
      {enableParticles && (
        <div className="absolute inset-0 overflow-hidden">
          {theme.particlesType === 'embers' && (
            <>
              {/* Golden Floating Embers & Sparks */}
              <div className="ember-particle ember-1" />
              <div className="ember-particle ember-2" />
              <div className="ember-particle ember-3" />
              <div className="ember-particle ember-4" />
              <div className="ember-particle ember-5" />
              <div className="ember-particle ember-6" />
            </>
          )}

          {theme.particlesType === 'velvet' && (
            <>
              {/* Burgundy Wine Velvet Sparks */}
              <div className="spark-particle spark-1" />
              <div className="spark-particle spark-2" />
              <div className="spark-particle spark-3" />
              <div className="spark-particle spark-4" />
            </>
          )}

          {theme.particlesType === 'titanium' && (
            <div className="titanium-shimmer-layer" />
          )}

          {theme.particlesType === 'smoke' && (
            <div className="smoke-ambient-layer" />
          )}

          {theme.particlesType === 'bandana_stars' && (
            <>
              {/* Monochrome Bandana Ash & Floating Star Dust */}
              <div className="bandana-star star-1" />
              <div className="bandana-star star-2" />
              <div className="bandana-star star-3" />
              <div className="bandana-star star-4" />
              <div className="bandana-star star-5" />
              <div className="bandana-star star-6" />
            </>
          )}
        </div>
      )}

      {/* 4. Mouse Glow Spotlight Aura */}
      {enableSpotlight && mousePos.x > 0 && (
        <div
          className="absolute w-[500px] h-[500px] rounded-full blur-3xl transition-transform duration-75 will-change-transform hidden lg:block"
          style={{
            transform: `translate3d(${mousePos.x - 250}px, ${mousePos.y - 250}px, 0)`,
            background: `radial-gradient(circle, ${theme.glowColor} 0%, transparent 70%)`
          }}
        />
      )}

      {/* Global CSS Styles for Living Particles (Pure CSS GPU 60fps) */}
      <style>{`
        @keyframes kenBurnsZoom {
          0% { transform: scale(1) translate3d(0, 0, 0); }
          50% { transform: scale(1.08) translate3d(-1%, -1%, 0); }
          100% { transform: scale(1) translate3d(0, 0, 0); }
        }

        .ember-particle {
          position: absolute;
          border-radius: 50%;
          background: radial-gradient(circle, #fbbf24 0%, #f59e0b 60%, transparent 100%);
          box-shadow: 0 0 10px #f59e0b, 0 0 20px #fbbf24;
          will-change: transform, opacity;
          opacity: 0;
        }

        .ember-1 { width: 6px; height: 6px; left: 15%; bottom: -10px; animation: floatEmber 12s infinite linear; }
        .ember-2 { width: 8px; height: 8px; left: 35%; bottom: -10px; animation: floatEmber 15s infinite 2s linear; }
        .ember-3 { width: 5px; height: 5px; left: 55%; bottom: -10px; animation: floatEmber 10s infinite 4s linear; }
        .ember-4 { width: 9px; height: 9px; left: 75%; bottom: -10px; animation: floatEmber 14s infinite 1s linear; }
        .ember-5 { width: 6px; height: 6px; left: 90%; bottom: -10px; animation: floatEmber 13s infinite 5s linear; }
        .ember-6 { width: 4px; height: 4px; left: 45%; bottom: -10px; animation: floatEmber 11s infinite 3s linear; }

        @keyframes floatEmber {
          0% { transform: translate3d(0, 0, 0) scale(0.6); opacity: 0; }
          20% { opacity: 0.8; transform: translate3d(20px, -20vh, 0) scale(1); }
          50% { transform: translate3d(-20px, -50vh, 0) scale(1.2); opacity: 0.9; }
          80% { opacity: 0.6; transform: translate3d(15px, -80vh, 0) scale(0.8); }
          100% { transform: translate3d(0, -110vh, 0) scale(0.4); opacity: 0; }
        }

        .spark-particle {
          position: absolute;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #ef4444;
          box-shadow: 0 0 12px #ef4444, 0 0 25px #f87171;
          will-change: transform, opacity;
          opacity: 0;
        }

        .spark-1 { left: 20%; bottom: -10px; animation: floatSpark 8s infinite linear; }
        .spark-2 { left: 45%; bottom: -10px; animation: floatSpark 10s infinite 1.5s linear; }
        .spark-3 { left: 70%; bottom: -10px; animation: floatSpark 7s infinite 3s linear; }
        .spark-4 { left: 85%; bottom: -10px; animation: floatSpark 9s infinite 2s linear; }

        @keyframes floatSpark {
          0% { transform: translate3d(0, 0, 0); opacity: 0; }
          20% { opacity: 0.9; }
          100% { transform: translate3d(30px, -100vh, 0); opacity: 0; }
        }

        .titanium-shimmer-layer {
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, transparent 0%, rgba(56, 189, 248, 0.05) 50%, transparent 100%);
          animation: titaniumSweep 8s infinite linear;
          will-change: transform;
        }

        @keyframes titaniumSweep {
          0% { transform: translate3d(-100%, -100%, 0); }
          100% { transform: translate3d(100%, 100%, 0); }
        }

        .smoke-ambient-layer {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 50% 100%, rgba(16, 185, 129, 0.08) 0%, transparent 60%);
          animation: smokeBreathe 6s infinite ease-in-out alternate;
          will-change: opacity;
        }

        @keyframes smokeBreathe {
          0% { opacity: 0.3; transform: scale(1); }
          100% { opacity: 0.7; transform: scale(1.05); }
        }

        .bandana-star {
          position: absolute;
          border-radius: 50%;
          background: #ffffff;
          box-shadow: 0 0 8px #ffffff, 0 0 16px rgba(255, 255, 255, 0.8);
          will-change: transform, opacity;
          opacity: 0;
        }

        .star-1 { width: 4px; height: 4px; left: 12%; bottom: -10px; animation: floatEmber 14s infinite linear; }
        .star-2 { width: 6px; height: 6px; left: 32%; bottom: -10px; animation: floatEmber 18s infinite 2s linear; }
        .star-3 { width: 3px; height: 3px; left: 52%; bottom: -10px; animation: floatEmber 11s infinite 4s linear; }
        .star-4 { width: 7px; height: 7px; left: 72%; bottom: -10px; animation: floatEmber 16s infinite 1s linear; }
        .star-5 { width: 5px; height: 5px; left: 88%; bottom: -10px; animation: floatEmber 13s infinite 5s linear; }
        .star-6 { width: 4px; height: 4px; left: 42%; bottom: -10px; animation: floatEmber 15s infinite 3s linear; }
      `}</style>

    </div>
  );
}
