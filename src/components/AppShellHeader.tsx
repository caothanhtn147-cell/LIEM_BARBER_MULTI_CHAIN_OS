import React from 'react';
import {
  Building2,
  Calendar,
  LogOut,
  Monitor,
  Scissors,
  Shield,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AuthSession, Locale, SurfaceRoute } from '../core/types';
import { BRAND_PROFILE } from '../core/seedData';
import { canAccessSurface } from '../core/auth';
import { t } from '../core/i18n';

interface AppShellHeaderProps {
  locale: Locale;
  activeRoute: SurfaceRoute;
  session: AuthSession | null;
  isOnline: boolean;
  pendingOutbox: number;
  audioEnabled: boolean;
  onNavigate: (route: SurfaceRoute) => void;
  onToggleLocale: () => void;
  onToggleAudio: () => void;
  onSignOut: () => void;
}

export const AppShellHeader: React.FC<AppShellHeaderProps> = ({
  locale,
  activeRoute,
  session,
  isOnline,
  pendingOutbox,
  audioEnabled,
  onNavigate,
  onToggleLocale,
  onToggleAudio,
  onSignOut,
}) => {
  const showHq = canAccessSurface(session, 'hq');

  const navItems: Array<{ route: SurfaceRoute; label: string; icon: React.ReactNode }> = [
    { route: 'book', label: t(locale, 'navBook'), icon: <Calendar className="w-4 h-4" aria-hidden="true" /> },
    { route: 'pos', label: t(locale, 'navPos'), icon: <Scissors className="w-4 h-4" aria-hidden="true" /> },
    { route: 'queue', label: t(locale, 'navQueue'), icon: <Monitor className="w-4 h-4" aria-hidden="true" /> },
  ];
  if (showHq) {
    navItems.push({ route: 'hq', label: t(locale, 'navHq'), icon: <Building2 className="w-4 h-4" aria-hidden="true" /> });
  }

  return (
    <header className="no-print sticky top-0 z-30 bg-heritage-ink border-b border-heritage-brass/25 pt-safe">
      <div className="barber-hairline" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
        {/* Brand Identity — clicking navigates strictly to /book (NEVER bypasses to Boss HQ!) */}
        <button
          type="button"
          onClick={() => onNavigate('book')}
          className="btn-tactile flex items-center gap-2 shrink-0 text-left rounded-lg py-1 pr-1"
        >
          <img
            src={BRAND_PROFILE.crestUrl}
            alt="LIEM BARBER SHOP"
            width={34}
            height={34}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-contain border border-heritage-brass/40 bg-heritage-ivory shrink-0"
          />
          <div>
            <span className="block font-display text-sm sm:text-base font-bold text-heritage-ivory leading-tight whitespace-nowrap">
              LIEM BARBER
            </span>
            <span className="hidden xl:block text-xs text-heritage-parchment leading-tight whitespace-nowrap">
              {t(locale, 'brandSub')}
            </span>
          </div>
        </button>

        {/* Desktop Surface Nav (activates at lg=1024px so 768px tablet portrait uses clean 2nd row with 0px overflow) */}
        <nav aria-label="Điều hướng phân hệ" className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => {
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                aria-current={active ? 'page' : undefined}
                className={`btn-tactile inline-flex items-center gap-1.5 px-3 h-10 rounded-xl text-sm font-semibold whitespace-nowrap ${
                  active
                    ? 'bg-heritage-brass text-heritage-ink'
                    : 'text-heritage-parchment hover:text-heritage-ivory hover:bg-heritage-leather'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Compact Right Controls — guaranteed zero horizontal overflow even at 320px */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            title={isOnline ? t(locale, 'online') : t(locale, 'offline')}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg border text-xs font-medium num-tabular ${
              isOnline
                ? 'border-heritage-sage/40 bg-heritage-sageSoft text-heritage-ivory'
                : 'border-heritage-oxblood bg-heritage-oxbloodSoft text-heritage-ivory'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" aria-hidden="true" /> : <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />}
            <span className="hidden xl:inline">{isOnline ? t(locale, 'online') : t(locale, 'offline')}</span>
            {pendingOutbox > 0 && <span>({pendingOutbox})</span>}
          </span>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={audioEnabled ? t(locale, 'audioOn') : t(locale, 'audioOff')}
            title={audioEnabled ? t(locale, 'audioOn') : t(locale, 'audioOff')}
            className="btn-tactile inline-flex items-center justify-center w-10 h-10 rounded-xl border border-heritage-ivory/15 bg-heritage-leather text-heritage-parchment hover:text-heritage-ivory hover:border-heritage-brass"
          >
            {audioEnabled ? <Volume2 className="w-4 h-4 text-heritage-brass" aria-hidden="true" /> : <VolumeX className="w-4 h-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={onToggleLocale}
            aria-label="Chuyển ngôn ngữ VI / EN"
            className="btn-tactile inline-flex items-center justify-center px-2.5 h-10 rounded-xl border border-heritage-ivory/15 bg-heritage-leather text-xs font-bold text-heritage-ivory hover:border-heritage-brass"
          >
            {locale === 'vi' ? 'VI' : 'EN'}
          </button>

          {session ? (
            <button
              type="button"
              onClick={onSignOut}
              aria-label={t(locale, 'signOut')}
              title={`${session.name} (${session.role}) — ${t(locale, 'signOut')}`}
              className="btn-tactile inline-flex items-center gap-1.5 px-2.5 h-10 rounded-xl border border-heritage-brass/40 bg-heritage-walnut text-xs font-semibold text-heritage-ivory hover:border-heritage-brass"
            >
              <LogOut className="w-4 h-4 text-heritage-brass" aria-hidden="true" />
              <span className="hidden lg:inline max-w-[110px] truncate">{session.name}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('pos')}
              aria-label={t(locale, 'staffLogin')}
              className="btn-tactile inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-10 rounded-xl border border-heritage-brass/40 bg-heritage-leather text-xs font-semibold text-heritage-brass hover:bg-heritage-walnut"
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t(locale, 'staffLogin')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile/Tablet-Portrait Compact Surface Strip (visible < lg, 0px overflow down to 320px) */}
      <nav aria-label="Điều hướng di động" className="lg:hidden border-t border-heritage-ivory/10 bg-heritage-leather px-2 py-1.5">
        <div className={`grid gap-1 ${showHq ? 'grid-cols-4' : 'grid-cols-3'}`}>
          {navItems.map((item) => {
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                aria-current={active ? 'page' : undefined}
                className={`btn-tactile flex items-center justify-center gap-1 h-10 px-1.5 rounded-lg text-xs font-semibold truncate ${
                  active
                    ? 'bg-heritage-brass text-heritage-ink'
                    : 'text-heritage-parchment hover:text-heritage-ivory'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
