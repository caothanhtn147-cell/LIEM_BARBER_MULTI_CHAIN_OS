import React, { useState } from 'react';
import { Delete, Eye, EyeOff, KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react';
import { AuthSession, Locale, StaffAccount } from '../core/types';
import { createSignedSession, verifyStaffPin } from '../core/auth';
import { authenticateStaffCloud } from '../core/cloudSync';
import { db } from '../core/db';
import { t } from '../core/i18n';
import { tactileAudio } from '../core/audio';

interface StaffAuthGateProps {
  locale: Locale;
  staffList: StaffAccount[];
  requiredRoleLabel?: string;
  currentSession: AuthSession | null;
  forbiddenMessage?: string;
  onAuthenticated: (session: AuthSession) => void;
}

const NUMPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'DEL'] as const;

export const StaffAuthGate: React.FC<StaffAuthGateProps> = ({
  locale,
  staffList,
  requiredRoleLabel,
  forbiddenMessage,
  onAuthenticated,
}) => {
  const activeStaff = staffList.filter((s) => s.active);
  const [selectedStaffId, setSelectedStaffId] = useState<string>(activeStaff[0]?.id ?? '');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNumpad = (key: (typeof NUMPAD_KEYS)[number]) => {
    setError(null);
    if (key === 'C') {
      setPin('');
      return;
    }
    if (key === 'DEL') {
      setPin((p) => p.slice(0, -1));
      return;
    }
    setPin((p) => (p.length < 8 ? `${p}${key}` : p));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const listed = activeStaff.find((s) => s.id === selectedStaffId);
    if (!listed) {
      setError(t(locale, 'authInvalid'));
      return;
    }

    setSubmitting(true);
    try {
      const account = await db.staff.get(listed.id);
      if (!account || !account.active) {
        setError(t(locale, 'authInvalid'));
        return;
      }
      const ok = await verifyStaffPin(pin, account);
      if (!ok) {
        setError(t(locale, 'authInvalid'));
        return;
      }
      const cloudRes = await authenticateStaffCloud(account.id, pin.trim());
      if (cloudRes.status === 'rejected') {
        setError(t(locale, 'authInvalid'));
        return;
      }
      const session = await createSignedSession(account);
      tactileAudio.playSuccess();
      setPin('');
      onAuthenticated(session);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-md py-6 px-4">
      <div className="bg-heritage-leather/95 border border-heritage-brass/25 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-heritage-walnut border border-heritage-brass/30 flex items-center justify-center text-heritage-brass shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-heritage-ivory">{t(locale, 'authTitle')}</h1>
            {requiredRoleLabel && (
              <p className="text-xs text-heritage-brass font-medium">{requiredRoleLabel}</p>
            )}
          </div>
        </div>

        <p className="text-sm text-heritage-parchment mb-4">{t(locale, 'authSub')}</p>

        {forbiddenMessage && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-heritage-oxbloodSoft border border-heritage-oxblood text-sm text-heritage-ivory"
          >
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-heritage-ivory" aria-hidden="true" />
            <span>{forbiddenMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="auth-staff-select" className="block text-sm font-medium text-heritage-ivory mb-1.5">
              {t(locale, 'authSelectStaff')}
            </label>
            <select
              id="auth-staff-select"
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="w-full h-12 pl-3.5 pr-9 truncate rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory text-sm sm:text-base"
            >
              {activeStaff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {locale === 'vi' ? s.titleVi : s.titleEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="auth-pin-input" className="block text-sm font-medium text-heritage-ivory mb-1.5">
              {t(locale, 'authPinLabel')}
            </label>
            <div className="relative">
              <input
                id="auth-pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="current-password"
                pattern="[0-9]{4,8}"
                maxLength={8}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder={t(locale, 'authPinPlaceholder')}
                className="w-full h-12 pl-3.5 pr-12 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory font-mono tracking-widest text-base"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label={showPin ? 'Ẩn mã PIN' : 'Hiện mã PIN'}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-lg text-heritage-parchment hover:text-heritage-ivory"
              >
                {showPin ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
            <p className="mt-1 text-xs text-heritage-parchment">
              {locale === 'vi' ? 'Gõ 4–8 chữ số hoặc chạm bàn phím số nhanh bên dưới (khóa 30s sau 5 lần sai).' : 'Enter 4–8 digits or tap quick numpad below (30s lockout after 5 fails).'}
            </p>
          </div>

          {/* Touch-Friendly Shop Numpad */}
          <div className="grid grid-cols-3 gap-2">
            {NUMPAD_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => handleNumpad(k)}
                className="btn-tactile h-11 rounded-xl bg-heritage-ink border border-heritage-ivory/12 text-heritage-ivory font-mono text-sm font-bold inline-flex items-center justify-center hover:border-heritage-brass/60"
              >
                {k === 'DEL' ? <Delete className="w-4 h-4" aria-hidden="true" /> : k}
              </button>
            ))}
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-300 bg-heritage-oxbloodSoft border border-heritage-oxblood rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || pin.length < 4}
            className="btn-tactile w-full h-12 rounded-xl bg-heritage-brass text-heritage-ink font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-heritage-brassHover disabled:opacity-50"
          >
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? t(locale, 'authChecking') : t(locale, 'authSubmit')}</span>
          </button>
        </form>
      </div>
    </section>
  );
};
