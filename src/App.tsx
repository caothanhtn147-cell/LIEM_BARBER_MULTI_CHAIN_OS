import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AuthSession,
  HallOfFameState,
  Locale,
  ModuleSettings,
  SurfaceRoute,
  ThemeId,
  ThemeScaleMode,
} from './core/types';
import { db, ensureSeeded, useDexieQuery } from './core/db';
import {
  DEFAULT_MODULE_SETTINGS,
  SEED_BRANCHES,
  SEED_HALL_OF_FAME,
  SEED_SERVICES,
} from './core/seedData';
import { canAccessBranch, canAccessSurface, clearSession, loadVerifiedSession } from './core/auth';
import {
  LiveOccupiedSlot,
  flushOutboxToCloud,
  hydratePublicFromCloud,
  pullStaffStateFromCloud,
  setCloudJwt,
} from './core/cloudSync';
import { DEFAULT_THEME_ID, LIVING_THEMES } from './core/themes';
import { tactileAudio } from './core/audio';
import { t } from './core/i18n';
import { AppShellHeader } from './components/AppShellHeader';
import { StaffAuthGate } from './components/StaffAuthGate';
import { LivingBackdrop } from './components/LivingBackdrop';
import { FeedbackModal } from './components/FeedbackModal';

const BookingSurface = lazy(() => import('./surfaces/BookingSurface').then((m) => ({ default: m.BookingSurface })));
const PosSurface = lazy(() => import('./surfaces/PosSurface').then((m) => ({ default: m.PosSurface })));
const HqSurface = lazy(() => import('./surfaces/HqSurface').then((m) => ({ default: m.HqSurface })));
const QueueDisplaySurface = lazy(() => import('./surfaces/QueueDisplaySurface').then((m) => ({ default: m.QueueDisplaySurface })));
const AcademySurface = lazy(() => import('./surfaces/AcademySurface').then((m) => ({ default: m.AcademySurface })));
const CreatorStudioSurface = lazy(() => import('./surfaces/CreatorStudioSurface').then((m) => ({ default: m.CreatorStudioSurface })));

const THEME_STORAGE_KEY = 'LIEM_V7_THEME_ID';
const THEME_SCALE_STORAGE_KEY = 'LIEM_V7_THEME_SCALE';

function parseRouteFromLocation(): { route: SurfaceRoute; branchParam?: string } {
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const legacyTab = (params.get('tab') || '').toLowerCase();
  const branchParam = params.get('branch') || undefined;

  if (path.startsWith('/hq') || legacyTab === 'boss' || legacyTab === 'master_admin') return { route: 'hq', branchParam };
  if (path.startsWith('/pos') || legacyTab === 'stylist' || legacyTab === 'cashier') return { route: 'pos', branchParam };
  if (path.startsWith('/queue')) return { route: 'queue', branchParam };
  if (path.startsWith('/academy')) return { route: 'academy', branchParam };
  if (path.startsWith('/studio')) return { route: 'studio', branchParam };
  return { route: 'book', branchParam };
}

export default function App() {
  const initialLoc = parseRouteFromLocation();
  const [route, setRoute] = useState<SurfaceRoute>(initialLoc.route);
  const [branchParam, setBranchParam] = useState<string | undefined>(initialLoc.branchParam);
  const [locale, setLocale] = useState<Locale>(() => (localStorage.getItem('LIEM_V6_LOCALE') === 'en' ? 'en' : 'vi'));
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
    return saved && LIVING_THEMES.some((th) => th.id === saved) ? saved : DEFAULT_THEME_ID;
  });
  const [liveOccupiedSlots, setLiveOccupiedSlots] = useState<LiveOccupiedSlot[]>([]);
  const [themeScaleMode, setThemeScaleMode] = useState<ThemeScaleMode>(
    () => (localStorage.getItem(THEME_SCALE_STORAGE_KEY) === 'cover' ? 'cover' : 'contain')
  );
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [ready, setReady] = useState(false);

  // Reactive Dexie Live Queries — zero manual full-table reload loops
  const rawBranches = useDexieQuery(() => db.branches.toArray(), [], []);
  const rawServices = useDexieQuery(() => db.services.toArray(), [], []);
  const artShowcase = useDexieQuery(() => db.artShowcase.toArray(), [], []);
  const announcements = useDexieQuery(
    () => db.announcements.orderBy('createdAtIso').reverse().toArray(),
    [],
    []
  );
  const appConfigRows = useDexieQuery(() => db.appConfig.toArray(), [], []);
  const pendingOutbox = useDexieQuery(() => db.outbox.where('status').equals('pending').count(), [], 0);

  // Public booking occupancy NEVER leaks customerName, customerPhone, note, or consent flags to unauthenticated surfaces
  const publicBookings = useDexieQuery(
    async () => {
      const rows = await db.bookings.toArray();
      return rows.map((b, idx) => {
        const suffix = b.bookingCode.length >= 3 ? b.bookingCode.slice(-3) : String(idx + 1).padStart(3, '0');
        return {
          ...b,
          bookingCode: `#${suffix}`,
          customerName: `Khách #${suffix}`,
          customerPhone: '',
          note: '',
          voucherCode: null,
          consentServiceProfile: false,
          consentPublicGallery: false,
        };
      });
    },
    [],
    []
  );
  const publicChairs = useDexieQuery(
    async () => {
      const rows = await db.chairs.toArray();
      return rows.map((c) => ({
        ...c,
        clientName: c.status === 'available' ? null : `Khách Ghế #${c.chairNumber}`,
        clientPhone: null,
        crmNote: '',
        beforePhotoUrl: null,
        afterPhotoUrl: null,
        items: [],
      }));
    },
    [],
    []
  );

  // Public stylized roster NEVER exposes pinSalt, pinHash, baseSalary, or commission percentages
  const publicStylists = useDexieQuery(
    async () => {
      const rows = await db.staff.toArray();
      return rows
        .filter((s) => s.active && (s.role === 'stylist' || s.role === 'color_perm_master' || s.role === 'store_manager'))
        .map((s) => ({
          ...s,
          pinSalt: '',
          pinHash: '',
          baseSalary: 0,
          commissionCutPct: 0,
          commissionChemicalPct: 0,
          commissionProductPct: 0,
        }));
    },
    [],
    []
  );

  // Strictly scope sensitive staff credentials, financial, tax, feedback & audit tables to staff routes / sessions
  const authKey = session?.staffId ?? '';
  const needsStaffAuthList = route === 'pos' || route === 'hq' || route === 'studio';
  const staff = useDexieQuery(
    async () => {
      if (!needsStaffAuthList && !authKey) return [];
      const rows = await db.staff.toArray();
      if (!session) {
        // Pre-auth login picker ONLY receives display metadata; never pinSalt, pinHash, salary, or commissions
        return rows
          .filter((s) => s.active)
          .map((s) => ({
            ...s,
            pinSalt: '',
            pinHash: '',
            baseSalary: 0,
            commissionCutPct: 0,
            commissionChemicalPct: 0,
            commissionProductPct: 0,
          }));
      }
      if (canAccessSurface(session, 'hq')) {
        return rows.map((s) => ({ ...s, pinSalt: '', pinHash: '' }));
      }
      return rows
        .filter((s) => canAccessBranch(session, s.branchId) || s.branchId === 'all')
        .map((s) => ({ ...s, pinSalt: '', pinHash: '' }));
    },
    [authKey, needsStaffAuthList, session?.branchId, session?.role],
    []
  );
  const feedbacks = useDexieQuery(
    () => (authKey && canAccessSurface(session, 'hq') ? db.feedbacks.orderBy('createdAtIso').reverse().toArray() : Promise.resolve([])),
    [authKey, session?.role],
    []
  );
  const authScopeKey = `${session?.staffId ?? ''}:${session?.role ?? ''}:${session?.branchId ?? ''}`;
  const bookings = useDexieQuery(
    async () => {
      if (!session) return [];
      const rows = await db.bookings.toArray();
      return rows.filter((b) => canAccessBranch(session, b.branchId));
    },
    [authScopeKey],
    []
  );
  const staffChairs = useDexieQuery(
    async () => {
      if (!session) return [];
      const rows = await db.chairs.toArray();
      return rows.filter((c) => canAccessBranch(session, c.branchId));
    },
    [authScopeKey],
    []
  );
  const taxpayers = useDexieQuery(() => (session ? db.taxpayers.toArray() : Promise.resolve([])), [authScopeKey], []);
  const tickets = useDexieQuery(
    async () => {
      if (!session) return [];
      const rows = await db.tickets.toArray();
      return rows.filter((tk) => canAccessBranch(session, tk.branchId));
    },
    [authScopeKey],
    []
  );
  const commissions = useDexieQuery(
    async () => {
      if (!session) return [];
      const rows = await db.commissions.toArray();
      return rows.filter((cm) => canAccessBranch(session, cm.branchId));
    },
    [authScopeKey],
    []
  );
  const auditEvents = useDexieQuery(
    async () => {
      if (!session) return [];
      const rows = await db.auditEvents.toArray();
      return rows.filter((ev) => ev.branchId === 'all' ? canAccessSurface(session, 'hq') : canAccessBranch(session, ev.branchId));
    },
    [authScopeKey],
    []
  );
  const shifts = useDexieQuery(
    async () => {
      if (!session) return [];
      const rows = await db.shifts.toArray();
      return rows.filter((sh) => canAccessBranch(session, sh.branchId));
    },
    [authScopeKey],
    []
  );
  const inventory = useDexieQuery(
    async () => {
      if (!session) return [];
      const rows = await db.inventory.toArray();
      return rows.filter((inv) => canAccessBranch(session, inv.branchId));
    },
    [authScopeKey],
    []
  );

  const branches = useMemo(() => {
    const rank = new Map(SEED_BRANCHES.map((b, i) => [b.id, i]));
    return [...rawBranches].sort((a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999));
  }, [rawBranches]);

  const services = useMemo(() => {
    const rank = new Map(SEED_SERVICES.map((s, i) => [s.id, i]));
    return [...rawServices].sort((a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999));
  }, [rawServices]);

  const modules = useMemo<ModuleSettings>(() => {
    const row = appConfigRows.find((r) => r.key === 'module_settings');
    if (!row) return DEFAULT_MODULE_SETTINGS;
    try {
      return { ...DEFAULT_MODULE_SETTINGS, ...(JSON.parse(row.valueJson) as Partial<ModuleSettings>) };
    } catch {
      return DEFAULT_MODULE_SETTINGS;
    }
  }, [appConfigRows]);

  const hallOfFame = useMemo<HallOfFameState>(() => {
    const row = appConfigRows.find((r) => r.key === 'hall_of_fame');
    if (!row) return SEED_HALL_OF_FAME;
    try {
      return { ...SEED_HALL_OF_FAME, ...(JSON.parse(row.valueJson) as Partial<HallOfFameState>) };
    } catch {
      return SEED_HALL_OF_FAME;
    }
  }, [appConfigRows]);

  const triggerSync = useCallback(async (activeSession: AuthSession | null = session) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    await flushOutboxToCloud();
    if (activeSession) {
      await pullStaffStateFromCloud(activeSession.branchId);
    }
  }, [session]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      await ensureSeeded();
      const verified = await loadVerifiedSession();
      if (!mounted) return;
      setSession(verified);
      setReady(true);
      if (typeof navigator === 'undefined' || navigator.onLine) {
        const boot = await hydratePublicFromCloud();
        if (mounted && boot.ok) setLiveOccupiedSlots(boot.occupiedSlots);
        await flushOutboxToCloud();
        if (verified) await pullStaffStateFromCloud(verified.branchId);
      }
    })();

    const onOnline = () => {
      setIsOnline(true);
      void flushOutboxToCloud();
      void hydratePublicFromCloud().then((b) => { if (b.ok) setLiveOccupiedSlots(b.occupiedSlots); });
    };
    const onOffline = () => setIsOnline(false);
    const onPopState = () => {
      const next = parseRouteFromLocation();
      setRoute(next.route);
      setBranchParam(next.branchParam);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('popstate', onPopState);
    return () => {
      mounted = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  // Auto-refresh staff/HQ state every 25s while on operational routes for real multi-device coherence
  useEffect(() => {
    if (!session || (route !== 'pos' && route !== 'hq')) return;
    const id = window.setInterval(() => {
      if (typeof navigator === 'undefined' || navigator.onLine) {
        void flushOutboxToCloud().then(() => pullStaffStateFromCloud(session.branchId));
      }
    }, 25_000);
    return () => window.clearInterval(id);
  }, [session, route]);

  const navigate = useCallback((nextRoute: SurfaceRoute) => {
    const targetPath = `/${nextRoute}`;
    if (window.location.pathname !== targetPath || window.location.search) {
      window.history.pushState({}, '', targetPath);
    }
    const apply = () => setRoute(nextRoute);
    const docWithVt = document as Document & { startViewTransition?: (cb: () => void) => void };
    const prefersReduced =
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced && typeof docWithVt.startViewTransition === 'function') docWithVt.startViewTransition(apply);
    else apply();
  }, []);

  const handleSignOut = () => {
    clearSession();
    setCloudJwt(null);
    setSession(null);
    if (route === 'pos' || route === 'hq' || route === 'studio') navigate('book');
  };

  const renderSurface = () => {
    if (!ready) {
      return (
        <div className="max-w-5xl mx-auto px-4 py-12 text-center text-sm text-heritage-parchment">
          Đang nạp dữ liệu LIEM BARBER OS V7.5...
        </div>
      );
    }

    if (route === 'book') {
      return (
        <BookingSurface
          locale={locale}
          branches={branches}
          services={services}
          staff={publicStylists}
          bookings={publicBookings}
          liveOccupiedSlots={liveOccupiedSlots}
          artShowcase={artShowcase}
          hallOfFame={hallOfFame}
          modules={modules}
          initialBranchId={branchParam}
          onOpenFeedback={() => setFeedbackOpen(true)}
          onDataChanged={() => {
            void triggerSync();
            void hydratePublicFromCloud().then((b) => { if (b.ok) setLiveOccupiedSlots(b.occupiedSlots); });
          }}
        />
      );
    }

    if (route === 'queue') {
      return <QueueDisplaySurface locale={locale} branches={branches} chairs={publicChairs} bookings={publicBookings} staff={publicStylists} />;
    }

    if (route === 'academy') {
      return <AcademySurface locale={locale} />;
    }

    if (route === 'studio') {
      if (!canAccessSurface(session, 'studio')) {
        return (
          <StaffAuthGate
            locale={locale}
            staffList={staff}
            requiredRoleLabel="Creator Studio"
            currentSession={session}
            onAuthenticated={(s) => { setSession(s); void triggerSync(s); }}
          />
        );
      }
      return <CreatorStudioSurface locale={locale} artShowcase={artShowcase} />;
    }

    if (route === 'pos') {
      if (!canAccessSurface(session, 'pos')) {
        return (
          <StaffAuthGate
            locale={locale}
            staffList={staff}
            requiredRoleLabel={t(locale, 'navPos')}
            currentSession={session}
            onAuthenticated={(s) => { setSession(s); void triggerSync(s); }}
          />
        );
      }
      return (
        <PosSurface
          locale={locale}
          session={session!}
          branches={branches}
          taxpayers={taxpayers}
          staff={staff}
          services={services}
          chairs={staffChairs}
          bookings={bookings}
          tickets={tickets}
          shifts={shifts}
          inventory={inventory}
          announcements={announcements}
          modules={modules}
          isOnline={isOnline}
          onOpenFeedback={() => setFeedbackOpen(true)}
          onDataChanged={() => void triggerSync()}
        />
      );
    }

    if (!canAccessSurface(session, 'hq')) {
      return (
        <StaffAuthGate
          locale={locale}
          staffList={staff}
          requiredRoleLabel={t(locale, 'navHq')}
          currentSession={session}
          forbiddenMessage={session ? t(locale, 'authForbiddenHq') : undefined}
          onAuthenticated={(s) => { setSession(s); void triggerSync(s); }}
        />
      );
    }

    return (
      <HqSurface
        locale={locale}
        session={session!}
        branches={branches}
        taxpayers={taxpayers}
        staff={staff}
        chairs={staffChairs}
        bookings={bookings}
        tickets={tickets}
        commissions={commissions}
        auditEvents={auditEvents}
        shifts={shifts}
        announcements={announcements}
        feedbacks={feedbacks}
        artShowcase={artShowcase}
        hallOfFame={hallOfFame}
        modules={modules}
        onDataChanged={() => void triggerSync()}
      />
    );
  };

  return (
    <div className="min-h-[100dvh] flex flex-col text-heritage-ivory font-sans relative">
      <LivingBackdrop themeId={themeId} scaleMode={themeScaleMode} enabled={modules.enableLivingThemes} />

      <AppShellHeader
        locale={locale}
        activeRoute={route}
        session={session}
        isOnline={isOnline}
        pendingOutbox={pendingOutbox}
        audioEnabled={audioEnabled}
        themeId={themeId}
        themeScaleMode={themeScaleMode}
        modules={modules}
        onNavigate={navigate}
        onToggleLocale={() => {
          const next: Locale = locale === 'vi' ? 'en' : 'vi';
          setLocale(next);
          localStorage.setItem('LIEM_V6_LOCALE', next);
        }}
        onToggleAudio={() => {
          const next = !audioEnabled;
          setAudioEnabled(next);
          tactileAudio.setEnabled(next);
          if (next) tactileAudio.playTick();
        }}
        onChangeTheme={(id) => {
          setThemeId(id);
          localStorage.setItem(THEME_STORAGE_KEY, id);
        }}
        onChangeThemeScale={(mode) => {
          setThemeScaleMode(mode);
          localStorage.setItem(THEME_SCALE_STORAGE_KEY, mode);
        }}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        <Suspense
          fallback={
            <div className="max-w-5xl mx-auto px-4 py-12 text-center text-sm text-heritage-parchment">
              Đang tải phân hệ...
            </div>
          }
        >
          {renderSurface()}
        </Suspense>
      </main>

      <FeedbackModal
        open={feedbackOpen}
        locale={locale}
        branches={branches}
        defaultAuthorName={session?.name ?? ''}
        defaultAuthorRole={session?.role ?? 'customer'}
        onClose={() => setFeedbackOpen(false)}
      />
    </div>
  );
}
