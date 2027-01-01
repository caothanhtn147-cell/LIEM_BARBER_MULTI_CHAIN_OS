import React from 'react';
import { LIVING_THEMES } from '../core/themes';
import { ThemeId, ThemeScaleMode } from '../core/types';

interface LivingBackdropProps {
  themeId: ThemeId;
  scaleMode: ThemeScaleMode;
  enabled: boolean;
}

/**
 * Zero-jank GPU Living Theme Backdrop (8 v5.9 presets + contain/cover mode).
 * Protected with a high-contrast dark scrim so foreground text always meets WCAG AA >= 4.5:1.
 */
export const LivingBackdrop: React.FC<LivingBackdropProps> = ({ themeId, scaleMode, enabled }) => {
  if (!enabled) return null;
  const theme = LIVING_THEMES.find((t) => t.id === themeId) ?? LIVING_THEMES[0];

  return (
    <div aria-hidden="true" className="no-print fixed inset-0 pointer-events-none -z-10 overflow-hidden bg-heritage-ink">
      {theme.backdropImage && (
        <img
          src={theme.backdropImage}
          alt=""
          className={`w-full h-full opacity-25 transition-opacity duration-500 ${
            scaleMode === 'contain' ? 'object-contain' : 'object-cover'
          }`}
        />
      )}
      <div className={`absolute inset-0 ${theme.scrimClass}`} />
      <div className={`absolute inset-0 bg-gradient-to-tr ${theme.ambientGlowClass}`} />
    </div>
  );
};
