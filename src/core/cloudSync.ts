import { Booking, OutboxMutation } from './types';
import { LiemBarberV6DB, db } from './db';

export const API_BASE_URL =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL) ||
  'https://liem-barber-v6-api.caothanhtn147.workers.dev';

const CLOUD_JWT_STORAGE_KEY = 'LIEM_V6_CLOUD_JWT';

export interface CloudHealthState {
  reachable: boolean;
  dbConnected: boolean;
  branchesCount: number;
}

export function getCloudJwt(): string | null {
  if (typeof sessionStorage === 'undefined') return null;
  return sessionStorage.getItem(CLOUD_JWT_STORAGE_KEY);
}

export function setCloudJwt(token: string | null): void {
  if (typeof sessionStorage === 'undefined') return;
  if (token) sessionStorage.setItem(CLOUD_JWT_STORAGE_KEY, token);
  else sessionStorage.removeItem(CLOUD_JWT_STORAGE_KEY);
}

export async function checkCloudHealth(): Promise<CloudHealthState> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/health`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return { reachable: false, dbConnected: false, branchesCount: 0 };
    const data = (await res.json()) as { ok?: boolean; db?: string; branchesCount?: number };
    return {
      reachable: Boolean(data.ok),
      dbConnected: data.db === 'connected',
      branchesCount: Number(data.branchesCount ?? 0),
    };
  } catch {
    return { reachable: false, dbConnected: false, branchesCount: 0 };
  }
}

export async function authenticateStaffCloud(staffId: string, pin: string): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staffId, pin }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; token?: string };
    if (data.ok && data.token) {
      setCloudJwt(data.token);
      return data.token;
    }
    return null;
  } catch {
    return null;
  }
}

export async function pushPublicBookingToCloud(booking: Booking): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/public/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: booking.id,
        bookingCode: booking.bookingCode,
        branchId: booking.branchId,
        businessDate: booking.businessDate,
        slotTime: booking.slotTime,
        serviceId: booking.serviceId,
        preferredStylistId: booking.preferredStylistId,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        note: booking.note,
        voucherCode: booking.voucherCode,
        consentServiceProfile: booking.consentServiceProfile,
        consentPublicGallery: booking.consentPublicGallery,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function flushOutboxToCloud(targetDb: LiemBarberV6DB = db): Promise<number> {
  const pending: OutboxMutation[] = await targetDb.outbox.where('status').equals('pending').toArray();
  if (pending.length === 0) return 0;

  let syncedCount = 0;

  // 1. Public bookings can sync without staff JWT
  const bookingMutations = pending.filter((m) => m.endpoint === '/api/v1/bookings');
  for (const m of bookingMutations) {
    try {
      const booking = JSON.parse(m.payloadJson) as Booking;
      const ok = await pushPublicBookingToCloud(booking);
      if (ok) {
        await targetDb.outbox.update(m.id, { status: 'synced', attempts: m.attempts + 1 });
        syncedCount += 1;
      } else {
        await targetDb.outbox.update(m.id, { attempts: m.attempts + 1 });
      }
    } catch {
      await targetDb.outbox.update(m.id, { attempts: m.attempts + 1 });
    }
  }

  // 2. Staff POS/Cashier/Refund mutations require verified Cloud JWT
  const jwt = getCloudJwt();
  const staffMutations = pending.filter((m) => m.endpoint !== '/api/v1/bookings');
  if (jwt && staffMutations.length > 0) {
    try {
      const batch = staffMutations.slice(0, 50).map((m) => ({
        id: m.id,
        idempotencyKey: m.idempotencyKey,
        endpoint: m.endpoint,
        branchId: m.branchId,
        payload: JSON.parse(m.payloadJson) as Record<string, unknown>,
      }));
      const res = await fetch(`${API_BASE_URL}/api/v1/staff/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({ mutations: batch }),
      });
      if (res.status === 401) {
        setCloudJwt(null);
      } else if (res.ok) {
        const data = (await res.json()) as { syncedIds?: string[] };
        const syncedSet = new Set(data.syncedIds ?? []);
        for (const m of staffMutations) {
          if (syncedSet.has(m.id)) {
            await targetDb.outbox.update(m.id, { status: 'synced', attempts: m.attempts + 1 });
            syncedCount += 1;
          }
        }
      }
    } catch {
      // Offline / transient network error — keep pending in Dexie outbox for next retry
    }
  }

  return syncedCount;
}
