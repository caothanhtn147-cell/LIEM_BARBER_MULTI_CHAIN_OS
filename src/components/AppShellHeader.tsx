import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Calendar,
  Clapperboard,
  GraduationCap,
  Lock,
  LogOut,
  Palette,
  Scissors,
  Shield,
  Tv,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  AuthSession,
  Locale,
  ModuleSettings,
  SurfaceRoute,
  ThemeId,
  ThemeScaleMode,
} from '../core/types';
import { LIVING_THEMES } from '../core/themes';
import { canAccessSurface } from '../core/auth';
import { t } from '../core/i18n';
import { ChicanoRadioDock } from './ChicanoRadioDock';

interface AppShellHeaderProps {
  locale: Locale;
  activeRoute: SurfaceRoute;
  session: AuthSession | null;
  isOnline: boolean;
  pendingOutbox: number;
  audioEnabled: boolean;
  themeId: ThemeId;
  themeScaleMode: ThemeScaleMode;
  modules: ModuleSettings;
  onNavigate: (route: SurfaceRoute) => void;
  onToggleLocale: () => void;
  onToggleAudio: () => void;
  onChangeTheme: (id: ThemeId) => void;
  onChangeThemeScale: (mode: ThemeScaleMode) => void;
  onSignOut: () => void;
}

export const AppShellHeader: React.FC<AppShellHeaderProps> = ({
  locale,
  activeRoute,
  session,
  isOnline,
  pendingOutbox,
  audioEnabled,
  themeId,
  themeScaleMode,
  modules,
  onNavigate,
  onToggleLocale,
  onToggleAudio,
  onChangeTheme,
  onChangeThemeScale,
  onSignOut,
}) => {
  const [themeOpen, setThemeOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setThemeOpen(false);
  }, [activeRoute]);

  useEffect(() => {
    if (!themeOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setThemeOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [themeOpen]);

  // Strict B2C vs B2B Surface Separation:
  // Unauthenticated guests see a crisp 1-row customer header (zero internal POS/HQ clutter).
  // Authenticated staff/owners unlock operational navigation cleanly.
  const navItems: Array<{ route: SurfaceRoute; label: string; shortLabel: string; icon: React.ReactNode }> = [
    { route: 'book', label: t(locale, 'navBook'), shortLabel: locale === 'vi' ? 'Đặt Lịch' : 'Book', icon: <Calendar className="w-4 h-4" aria-hidden="true" /> },
  ];

  if (session) {
    navItems.push({
      route: 'pos',
      label: t(locale, 'navPos'),
      shortLabel: 'POS',
      icon: <Scissors className="w-4 h-4" aria-hidden="true" />,
    });
    if (canAccessSurface(session, 'hq')) {
      navItems.push({
        route: 'hq',
        label: t(locale, 'navHq'),
        shortLabel: 'HQ',
        icon: <Building2 className="w-4 h-4" aria-hidden="true" />,
      });
    }
    navItems.push({
      route: 'queue',
      label: t(locale, 'navQueue'),
      shortLabel: 'TV',
      icon: <Tv className="w-4 h-4" aria-hidden="true" />,
    });
  } else {
    if (modules.enableAcademy) {
      navItems.push({
        route: 'academy',
        label: locale === 'vi' ? 'Học Viện' : 'Academy',
        shortLabel: locale === 'vi' ? 'Học Viện' : 'Academy',
        icon: <GraduationCap className="w-4 h-4" aria-hidden="true" />,
      });
    }
  }

  if (session && modules.enableAcademy) {
    navItems.push({
      route: 'academy',
      label: locale === 'vi' ? 'Học Viện' : 'Academy',
      shortLabel: locale === 'vi' ? 'Học Viện' : 'Academy',
      icon: <GraduationCap className="w-4 h-4" aria-hidden="true" />,
    });
  }
  if (session && modules.enableCreatorStudio) {
    navItems.push({
      route: 'studio',
      label: 'Studio',
      shortLabel: 'Studio',
      icon: <Clapperboard className="w-4 h-4" aria-hidden="true" />,
    });
  }

  const showMobileSubNav = navItems.length > 1;

  return (
    <header className="no-print sticky top-0 z-30 bg-heritage-ink/95 backdrop-blur-md border-b border-heritage-brass/20">
      <div className="max-w-7xl mx-auto px-3 sm:px-5">
        <div className="flex items-center justify-between gap-2 h-14 sm:h-16">
          <button
            type="button"
            onClick={() => onNavigate('book')}
            className="flex items-center gap-2 text-left min-w-0 shrink min-h-[44px]"
          >
            <img
              src="/media/liem-crest.webp"
              alt="LIEM BARBER SHOP"
              width={34}
              height={34}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-contain border border-heritage-brass/40 bg-heritage-leather shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display font-bold text-sm sm:text-base tracking-tight text-heritage-ivory leading-tight truncate">
                LIEM BARBER
              </p>
              <p className="text-xs text-heritage-parchment leading-tight truncate hidden sm:block">
                {t(locale, 'brandSub')}
              </p>
            </div>
          </button>

          {navItems.length > 1 && (
            <nav aria-label="Điều hướng chính" className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => {
                const active = activeRoute === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    aria-current={active ? 'page' : undefined}
                    className={`btn-tactile inline-flex items-center gap-2 px-3.5 h-10 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-heritage-brass text-heritage-ink'
                        : 'text-heritage-parchment hover:text-heritage-ivory hover:bg-heritage-walnut'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-1.5 shrink-0 relative">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 h-10 rounded-xl text-xs font-medium border whitespace-nowrap ${
                isOnline
                  ? 'border-heritage-sage/40 bg-heritage-sageSoft text-heritage-ivory'
                  : 'border-heritage-oxblood bg-heritage-oxbloodSoft text-heritage-ivory'
              }`}
              title={isOnline ? t(locale, 'online') : t(locale, 'offline')}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5 text-heritage-sage" aria-hidden="true" /> : <WifiOff className="w-3.5 h-3.5 text-red-300" aria-hidden="true" />}
              <span className="hidden xl:inline">{isOnline ? t(locale, 'online') : t(locale, 'offline')}</span>
              {pendingOutbox > 0 && <span className="font-mono text-heritage-brass">({pendingOutbox})</span>}
            </span>

            <ChicanoRadioDock locale={locale} enabled={modules.enableRadio} />

            {modules.enableLivingThemes && (
              <div ref={themeMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setThemeOpen((v) => !v)}
                  aria-expanded={themeOpen}
                  aria-label={locale === 'vi' ? 'Đổi 8 giao diện sống động' : 'Switch Living Theme'}
                  className="btn-tactile w-10 h-10 rounded-xl border border-heritage-ivory/15 bg-heritage-leather text-heritage-brass hover:border-heritage-brass inline-flex items-center justify-center"
                >
                  <Palette className="w-4 h-4" aria-hidden="true" />
                </button>
                {themeOpen && (
                  <div className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-auto sm:mt-2 w-[min(92vw,296px)] rounded-2xl bg-heritage-leather border border-heritage-brass/35 shadow-2xl p-3 z-50 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-heritage-ivory/10">
                      <p className="text-xs font-bold text-heritage-ivory">
                        {locale === 'vi' ? '8 Giao Diện Sống Động' : '8 Living Themes'}
                      </p>
                      <div className="inline-flex rounded-lg bg-heritage-ink p-0.5 border border-heritage-ivory/10 text-[11px]">
                        {(['contain', 'cover'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => onChangeThemeScale(m)}
                            className={`px-2 py-1 rounded font-semibold ${
                              themeScaleMode === m ? 'bg-heritage-brass text-heritage-ink' : 'text-heritage-parchment'
                            }`}
                          >
                            {m === 'contain' ? (locale === 'vi' ? 'Trọn vẹn' : 'Fit') : (locale === 'vi' ? 'Tràn viền' : 'Fill')}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1 max-h-64 overflow-y-auto">
                      {LIVING_THEMES.map((th) => {
                        const active = th.id === themeId;
                        return (
                          <button
                            key={th.id}
                            type="button"
                            onClick={() => {
                              onChangeTheme(th.id);
                              setThemeOpen(false);
                            }}
                            className={`w-full text-left px-2.5 py-2 min-h-[44px] rounded-xl flex items-center gap-2.5 text-xs ${
                              active
                                ? 'bg-heritage-walnut border border-heritage-brass text-heritage-ivory'
                                : 'hover:bg-heritage-ink/70 text-heritage-parchment'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-heritage-ivory/30 shrink-0"
                              style={{ backgroundColor: th.swatchHex }}
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-heritage-ivory truncate">
                                {locale === 'vi' ? th.nameVi : th.nameEn}
                              </p>
                              <p className="text-[11px] text-heritage-parchment truncate">{th.taglineVi}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={audioEnabled ? t(locale, 'audioOn') : t(locale, 'audioOff')}
              className="btn-tactile hidden sm:inline-flex w-10 h-10 rounded-xl border border-heritage-ivory/15 bg-heritage-leather text-heritage-parchment hover:text-heritage-ivory items-center justify-center"
            >
              {audioEnabled ? <Volume2 className="w-4 h-4 text-heritage-brass" aria-hidden="true" /> : <VolumeX className="w-4 h-4" aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={onToggleLocale}
              aria-label={locale === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
              className="btn-tactile min-w-[40px] px-2.5 h-10 rounded-xl border border-heritage-ivory/15 bg-heritage-leather text-xs font-mono font-semibold text-heritage-ivory hover:border-heritage-brass/60"
            >
              {locale.toUpperCase()}
            </button>

            {session ? (
              <button
                type="button"
                onClick={onSignOut}
                className="btn-tactile inline-flex items-center gap-1.5 px-2.5 h-10 rounded-xl border border-heritage-brass/40 bg-heritage-walnut text-xs font-semibold text-heritage-ivory hover:bg-heritage-oxbloodSoft"
                title={t(locale, 'signOut')}
                aria-label={t(locale, 'signOut')}
              >
                <Shield className="w-4 h-4 text-heritage-brass shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline max-w-[110px] truncate">{session.name}</span>
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate(activeRoute === 'pos' ? 'book' : 'pos')}
                className="btn-tactile inline-flex items-center gap-1.5 px-3 h-10 rounded-xl border border-heritage-brass/50 bg-heritage-leather text-xs font-semibold text-heritage-brass hover:bg-heritage-brass hover:text-heritage-ink whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{locale === 'vi' ? 'Nội bộ' : 'Staff'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile operational switcher ONLY appears when staff/owner is logged in or extra public module enabled */}
        {showMobileSubNav && (
          <nav
            aria-label="Điều hướng vận hành di động"
            className="grid lg:hidden gap-1.5 pb-2.5"
            style={{ gridTemplateColumns: `repeat(${Math.min(navItems.length, 4)}, minmax(0, 1fr))` }}
          >
            {navItems.slice(0, 4).map((item) => {
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  aria-current={active ? 'page' : undefined}
                  className={`btn-tactile inline-flex items-center justify-center gap-1.5 px-2 h-11 rounded-xl text-xs font-semibold whitespace-nowrap ${
                    active
                      ? 'bg-heritage-brass text-heritage-ink'
                      : 'bg-heritage-leather text-heritage-parchment border border-heritage-ivory/10'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
};
