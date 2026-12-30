import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  AuditEvent,
  AuthSession,
  Booking,
  Branch,
  ChairState,
  CommissionRecord,
  Locale,
  PosTicket,
  ServiceItem,
  StaffAccount,
  SurfaceRoute,
  TaxpayerEntity,
} from './core/types';
import { db, ensureSeeded } from './core/db';
import { SEED_BRANCHES, SEED_SERVICES } from './core/seedData';
import { canAccessSurface, clearSession, loadVerifiedSession } from './core/auth';
import { tactileAudio } from './core/audio';
import { t } from './core/i18n';
import { AppShellHeader } from './components/AppShellHeader';
import { StaffAuthGate } from './components/StaffAuthGate';

// Route-level code splitting: Customer Booking stays lean; POS/HQ/Queue load strictly on demand
const BookingSurface = lazy(() =>
  import('./surfaces/BookingSurface').then((m) => ({ default: m.BookingSurface }))
);
const PosSurface = lazy(() =>
  import('./surfaces/PosSurface').then((m) => ({ default: m.PosSurface }))
);
const HqSurface = lazy(() =>
  import('./surfaces/HqSurface').then((m) => ({ default: m.HqSurface }))
);
const QueueDisplaySurface = lazy(() =>
  import('./surfaces/QueueDisplaySurface').then((m) => ({ default: m.QueueDisplaySurface }))
);

function parseRouteFromLocation(): { route: SurfaceRoute; branchParam?: string } {
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const legacyTab = (params.get('tab') || '').toLowerCase();
  const branchParam = params.get('branch') || undefined;

  // Map both clean V6 paths and legacy ?tab= queries, while RBAC gate strictly blocks unauthorized entry!
  if (path.startsWith('/hq') || legacyTab === 'boss' || legacyTab === 'master_admin') {
    return { route: 'hq', branchParam };
  }
  if (path.startsWith('/pos') || legacyTab === 'stylist' || legacyTab === 'cashier') {
    return { route: 'pos', branchParam };
  }
  if (path.startsWith('/queue')) {
    return { route: 'queue', branchParam };
  }
  return { route: 'book', branchParam };
}

export default function App() {
  const initialLoc = parseRouteFromLocation();
  const [route, setRoute] = useState<SurfaceRoute>(initialLoc.route);
  const [branchParam, setBranchParam] = useState<string | undefined>(initialLoc.branchParam);
  const [locale, setLocale] = useState<Locale>(() => {
    const saved = localStorage.getItem('LIEM_V6_LOCALE');
    return saved === 'en' ? 'en' : 'vi';
  });
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  const [taxpayers, setTaxpayers] = useState<TaxpayerEntity[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [staff, setStaff] = useState<StaffAccount[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [chairs, setChairs] = useState<ChairState[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tickets, setTickets] = useState<PosTicket[]>([]);
  const [commissions, setCommissions] = useState<CommissionRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [pendingOutbox, setPendingOutbox] = useState(0);

  const hydrateFromDb = useCallback(async () => {
    await ensureSeeded();
    const [tp, br, st, sv, ch, bk, tk, cm, au, ob] = await Promise.all([
      db.taxpayers.toArray(),
      db.branches.toArray(),
      db.staff.toArray(),
      db.services.toArray(),
      db.chairs.toArray(),
      db.bookings.toArray(),
      db.tickets.toArray(),
      db.commissions.toArray(),
      db.auditEvents.toArray(),
      db.outbox.where('status').equals('pending').count(),
    ]);
    const branchRank = new Map(SEED_BRANCHES.map((b, i) => [b.id, i]));
    const serviceRank = new Map(SEED_SERVICES.map((s, i) => [s.id, i]));
    br.sort((a, b) => (branchRank.get(a.id) ?? 999) - (branchRank.get(b.id) ?? 999));
    sv.sort((a, b) => (serviceRank.get(a.id) ?? 999) - (serviceRank.get(b.id) ?? 999));

    setTaxpayers(tp);
    setBranches(br);
    setStaff(st);
    setServices(sv);
    setChairs(ch);
    setBookings(bk);
    setTickets(tk);
    setCommissions(cm);
    setAuditEvents(au);
    setPendingOutbox(ob);
  }, []);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const [verifiedSession] = await Promise.all([loadVerifiedSession(), hydrateFromDb()]);
      if (!mounted) return;
      setSession(verifiedSession);
      setLoading(false);
    })();

    const onOnline = () => setIsOnline(true);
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
  }, [hydrateFromDb]);

  const navigate = useCallback((nextRoute: SurfaceRoute) => {
    const targetPath = `/${nextRoute}`;
    if (window.location.pathname !== targetPath || window.location.search) {
      window.history.pushState({}, '', targetPath);
    }
    const apply = () => setRoute(nextRoute);
    const docWithVt = document as Document & { startViewTransition?: (cb: () => void) => void };
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced && typeof docWithVt.startViewTransition === 'function') {
      docWithVt.startViewTransition(apply);
    } else {
      apply();
    }
  }, []);

  const handleToggleLocale = () => {
    const next: Locale = locale === 'vi' ? 'en' : 'vi';
    setLocale(next);
    localStorage.setItem('LIEM_V6_LOCALE', next);
    document.documentElement.lang = next;
  };

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    tactileAudio.setEnabled(next);
    if (next) tactileAudio.playTick();
  };

  const handleSignOut = () => {
    clearSession();
    setSession(null);
    if (route === 'pos' || route === 'hq') {
      navigate('book');
    }
  };

  const renderSurface = () => {
    if (loading) {
      return (
        <div className="max-w-5xl mx-auto px-4 py-12 text-center text-sm text-heritage-parchment">
          Đang nạp dữ liệu LIEM BARBER OS V6.0...
        </div>
      );
    }

    if (route === 'book') {
      return (
        <BookingSurface
          locale={locale}
          branches={branches}
          services={services}
          staff={staff}
          bookings={bookings}
          initialBranchId={branchParam}
          onDataChanged={() => void hydrateFromDb()}
        />
      );
    }

    if (route === 'queue') {
      return (
        <QueueDisplaySurface
          locale={locale}
          branches={branches}
          chairs={chairs}
          bookings={bookings}
          staff={staff}
        />
      );
    }

    if (route === 'pos') {
      if (!canAccessSurface(session, 'pos')) {
        return (
          <StaffAuthGate
            locale={locale}
            staffList={staff}
            requiredRoleLabel={t(locale, 'navPos')}
            currentSession={session}
            onAuthenticated={(s) => setSession(s)}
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
          chairs={chairs}
          bookings={bookings}
          tickets={tickets}
          isOnline={isOnline}
          onDataChanged={() => void hydrateFromDb()}
        />
      );
    }

    // Surface C: HQ Console — Strictly Boss / Super Admin RBAC
    if (!canAccessSurface(session, 'hq')) {
      return (
        <StaffAuthGate
          locale={locale}
          staffList={staff}
          requiredRoleLabel={t(locale, 'navHq')}
          currentSession={session}
          forbiddenMessage={session ? t(locale, 'authForbiddenHq') : undefined}
          onAuthenticated={(s) => setSession(s)}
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
        chairs={chairs}
        bookings={bookings}
        tickets={tickets}
        commissions={commissions}
        auditEvents={auditEvents}
        onDataChanged={() => void hydrateFromDb()}
      />
    );
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-heritage-ink text-heritage-ivory font-sans">
      <AppShellHeader
        locale={locale}
        activeRoute={route}
        session={session}
        isOnline={isOnline}
        pendingOutbox={pendingOutbox}
        audioEnabled={audioEnabled}
        onNavigate={navigate}
        onToggleLocale={handleToggleLocale}
        onToggleAudio={handleToggleAudio}
        onSignOut={handleSignOut}
      />

      {/* IMPORTANT: <main> has NO z-index trap and NO retained CSS transform so portals & overlays never clip */}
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
    </div>
  );
}
