import { Booking, OutboxMutation } from './types';
import { LiemBarberV6DB, db } from './dbSchema';

export const API_BASE_URL =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL) ||
  'https://liem-barber-v6-api.caothanhtn147.workers.dev';

const CLOUD_JWT_STORAGE_KEY = 'LIEM_V6_CLOUD_JWT';
let cloudAuthGeneration = 0;

export function getCloudJwt(): string | null {
  if (typeof sessionStorage === 'undefined') return null;
  return sessionStorage.getItem(CLOUD_JWT_STORAGE_KEY);
}

export function setCloudJwt(token: string | null): void {
  if (token === null) cloudAuthGeneration += 1;
  if (typeof sessionStorage === 'undefined') return;
  if (token) sessionStorage.setItem(CLOUD_JWT_STORAGE_KEY, token);
  else sessionStorage.removeItem(CLOUD_JWT_STORAGE_KEY);
}

export type CloudAuthResult =
  | { status: 'ok'; token: string }
  | { status: 'rejected'; httpStatus: number }
  | { status: 'offline' };

export async function authenticateStaffCloud(staffId: string, pin: string): Promise<CloudAuthResult> {
  // Invalidate any prior session JWT and stamp this login generation so stale overlapping responses cannot overwrite newer logins
  setCloudJwt(null);
  const myGeneration = ++cloudAuthGeneration;
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staffId, pin }),
    });
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      return { status: 'rejected', httpStatus: res.status };
    }
    if (!res.ok) return { status: 'offline' };
    const data = (await res.json()) as { ok?: boolean; token?: string };
    if (data.ok && data.token && myGeneration === cloudAuthGeneration) {
      setCloudJwt(data.token);
      return { status: 'ok', token: data.token };
    }
    return { status: 'offline' };
  } catch {
    return { status: 'offline' };
  }
}

export async function pushPublicBookingToCloud(booking: Booking): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/public/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: booking.id,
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

export async function pushPublicFeedbackToCloud(payload: {
  branchId: string;
  category: string;
  authorName: string;
  authorRole: string;
  title: string;
  content: string;
}): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/public/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Two-Way Cloud Sync: Pulls fresh branch/HQ state (bookings, announcements, inventory, feedbacks)
 * from Cloudflare D1 and merges non-destructively into local Dexie IndexedDB.
 */
export async function pullStaffStateFromCloud(
  branchId: string,
  targetDb: LiemBarberV6DB = db
): Promise<boolean> {
  const jwt = getCloudJwt();
  if (!jwt) return false;
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/staff/state?branchId=${encodeURIComponent(branchId)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${jwt}` },
      cache: 'no-store',
    });
    if (res.status === 401) {
      setCloudJwt(null);
      return false;
    }
    if (!res.ok) return false;
    const data = (await res.json()) as {
      ok?: boolean;
      announcements?: Array<Record<string, unknown>>;
      feedbacks?: Array<Record<string, unknown>>;
      bookings?: Array<Record<string, unknown>>;
    };
    if (!data.ok) return false;

    if (Array.isArray(data.announcements) && data.announcements.length > 0) {
      await targetDb.announcements.bulkPut(
        data.announcements.map((a) => ({
          id: String(a.id),
          authorName: String(a.author_name || 'Boss'),
          title: String(a.title || ''),
          content: String(a.content || ''),
          isImportant: Number(a.is_important) === 1,
          createdAtIso: String(a.created_at_iso || new Date().toISOString()),
        }))
      );
    }

    if (Array.isArray(data.feedbacks) && data.feedbacks.length > 0) {
      await targetDb.feedbacks.bulkPut(
        data.feedbacks.map((f) => ({
          id: String(f.id),
          branchId: String(f.branch_id || 'all'),
          category: String(f.category || 'Góp ý'),
          authorName: String(f.author_name || 'Khách hàng'),
          authorRole: String(f.author_role || 'customer'),
          title: String(f.title || ''),
          content: String(f.content || ''),
          status: f.status === 'resolved' ? 'resolved' : 'open',
          createdAtIso: String(f.created_at_iso || new Date().toISOString()),
        }))
      );
    }

    if (Array.isArray(data.bookings) && data.bookings.length > 0) {
      await targetDb.transaction('rw', targetDb.bookings, async () => {
        for (const b of data.bookings!) {
          const id = String(b.id);
          const existing = await targetDb.bookings.get(id);
          const remoteRev = Number(b.revision || 1);
          if (!existing || remoteRev > existing.revision) {
            await targetDb.bookings.put({
              id,
              bookingCode: String(b.booking_code),
              branchId: String(b.branch_id),
              businessDate: String(b.business_date),
              slotTime: String(b.slot_time),
              serviceId: String(b.service_id),
              serviceNameVi: String(b.service_name_vi),
              servicePrice: Number(b.service_price_vnd || 0),
              preferredStylistId: b.preferred_stylist_id ? String(b.preferred_stylist_id) : null,
              customerName: String(b.customer_name || ''),
              customerPhone: String(b.customer_phone || ''),
              note: String(b.note || ''),
              voucherCode: b.voucher_code ? String(b.voucher_code) : null,
              discountAmount: Number(b.discount_vnd || 0),
              consentServiceProfile: Number(b.consent_service_profile) === 1,
              consentPublicGallery: Number(b.consent_public_gallery) === 1,
              status: (String(b.status || 'confirmed') as Booking['status']),
              source: (String(b.source || 'web_booking') as Booking['source']),
              createdAtIso: String(b.created_at_iso || new Date().toISOString()),
              revision: remoteRev,
            });
          }
        }
      });
    }
    return true;
  } catch {
    return false;
  }
}

export async function flushOutboxToCloud(targetDb: LiemBarberV6DB = db): Promise<number> {
  const pending: OutboxMutation[] = await targetDb.outbox.where('status').equals('pending').toArray();
  if (pending.length === 0) return 0;

  let syncedCount = 0;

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
      // keep pending for next retry
    }
  }

  return syncedCount;
}
