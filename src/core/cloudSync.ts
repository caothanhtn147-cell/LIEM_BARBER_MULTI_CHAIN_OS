import {
  Booking,
  Branch,
  CashShift,
  ChairState,
  CityKey,
  CustomerProfile,
  InventoryItem,
  OutboxMutation,
  PosTicket,
  PosTicketItem,
  ServiceItem,
} from './types';
import { LiemBarberV6DB, db } from './dbSchema';
import { computeTicketCommissions } from './posRepo';
import { BRANCH_AMENITIES_DEFAULT } from './seedData';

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

export interface LiveOccupiedSlot {
  branchId: string;
  businessDate: string;
  slotTime: string;
  preferredStylistId: string | null;
}

export interface PublicBootstrapResult {
  ok: boolean;
  occupiedSlots: LiveOccupiedSlot[];
}

export async function hydratePublicFromCloud(targetDb: LiemBarberV6DB = db): Promise<PublicBootstrapResult> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/public/bootstrap`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false, occupiedSlots: [] };
    const data = (await res.json()) as {
      ok?: boolean;
      branches?: Array<Record<string, unknown>>;
      services?: Array<Record<string, unknown>>;
      artShowcase?: Array<Record<string, unknown>>;
      deletedArtIds?: string[];
      config?: Array<{ key: string; value_json: string }>;
      announcements?: Array<Record<string, unknown>>;
      occupiedSlots?: Array<Record<string, unknown>>;
    };
    if (!data.ok) return { ok: false, occupiedSlots: [] };

    if (Array.isArray(data.branches) && data.branches.length > 0) {
      await targetDb.transaction('rw', targetDb.branches, async () => {
        for (const b of data.branches!) {
          const id = String(b.id);
          const existing = await targetDb.branches.get(id);
          const mapped: Branch = {
            id,
            code: String(b.code),
            city: (String(b.city || 'hcm') as CityKey),
            cityName: String(b.city_name || 'TP. Hồ Chí Minh'),
            name: String(b.name),
            shortName: String(b.short_name || b.name),
            address: String(b.address || ''),
            phone: String(b.phone || '0986 871 271'),
            googleMapUrl: String(b.google_map_url || 'https://maps.google.com/?q=Liem+Barber+Shop'),
            chairsCount: Number(b.chairs_count || 4),
            targetDailyRevenue: existing?.targetDailyRevenue ?? 15_000_000,
            openingHours: String(b.opening_hours || '08:30 - 20:30'),
            status: b.status === 'maintenance' ? 'maintenance' : 'open',
            taxpayerId: String(b.taxpayer_id || 'tp_hcm_central'),
            amenities: existing?.amenities ?? BRANCH_AMENITIES_DEFAULT,
          };
          await targetDb.branches.put(mapped);
        }
      });
    }

    if (Array.isArray(data.services) && data.services.length > 0) {
      await targetDb.services.bulkPut(
        data.services.map((s): ServiceItem => ({
          id: String(s.id),
          nameVi: String(s.name_vi),
          nameEn: String(s.name_en || s.name_vi),
          descriptionVi: String(s.description_vi || ''),
          descriptionEn: String(s.description_en || ''),
          category: (String(s.category || 'haircut') as ServiceItem['category']),
          price: Number(s.price_vnd || 0),
          durationMin: Number(s.duration_min || 30),
          popular: Number(s.popular) === 1,
        }))
      );
    }

    if (Array.isArray(data.deletedArtIds) && data.deletedArtIds.length > 0) {
      await targetDb.artShowcase.bulkDelete(data.deletedArtIds);
    }
    if (Array.isArray(data.artShowcase) && data.artShowcase.length > 0) {
      await targetDb.artShowcase.bulkPut(
        data.artShowcase.map((a) => ({
          id: String(a.id),
          title: String(a.title),
          category: (a.category === 'branch' || a.category === 'memory' ? a.category : 'haircut'),
          author: String(a.author || 'LIEM Barber'),
          dateLabel: String(a.date_label || 'LOOKBOOK'),
          imageUrl: String(a.image_url || '/media/lookbook-fade.webp'),
          description: String(a.description || ''),
          serviceId: a.service_id ? String(a.service_id) : null,
        }))
      );
    }

    if (Array.isArray(data.config) && data.config.length > 0) {
      await targetDb.appConfig.bulkPut(
        data.config.map((c) => ({ key: String(c.key), valueJson: String(c.value_json) }))
      );
    }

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

    const occupiedSlots: LiveOccupiedSlot[] = Array.isArray(data.occupiedSlots)
      ? data.occupiedSlots.map((s) => ({
          branchId: String(s.branch_id),
          businessDate: String(s.business_date),
          slotTime: String(s.slot_time),
          preferredStylistId: s.preferred_stylist_id ? String(s.preferred_stylist_id) : null,
        }))
      : [];

    return { ok: true, occupiedSlots };
  } catch {
    return { ok: false, occupiedSlots: [] };
  }
}

export interface LiveQueueSnapshot {
  ok: boolean;
  vnTime?: string;
  chairs: Array<{
    id: string;
    branchId: string;
    chairNumber: number;
    status: ChairState['status'];
    stylistId: string | null;
  }>;
  bookings: Array<{
    queueTicket: string;
    slotTime: string;
    status: string;
  }>;
}

export async function pollPublicQueueFromCloud(branchId: string): Promise<LiveQueueSnapshot> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/public/queue?branchId=${encodeURIComponent(branchId)}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false, chairs: [], bookings: [] };
    const data = (await res.json()) as {
      ok?: boolean;
      vnTime?: string;
      chairs?: Array<Record<string, unknown>>;
      bookings?: Array<Record<string, unknown>>;
    };
    if (!data.ok) return { ok: false, chairs: [], bookings: [] };
    return {
      ok: true,
      vnTime: data.vnTime,
      chairs: (data.chairs ?? []).map((c) => ({
        id: String(c.id),
        branchId: String(c.branch_id),
        chairNumber: Number(c.chair_number),
        status: (String(c.status || 'available') as ChairState['status']),
        stylistId: c.stylist_id ? String(c.stylist_id) : null,
      })),
      bookings: (data.bookings ?? []).map((b) => ({
        queueTicket: String(b.queue_ticket || '#000'),
        slotTime: String(b.slot_time || ''),
        status: String(b.status || 'confirmed'),
      })),
    };
  } catch {
    return { ok: false, chairs: [], bookings: [] };
  }
}

export interface PublicLookupResponse {
  ok: boolean;
  error?: string;
  booking?: {
    id: string;
    bookingCode: string;
    branchId: string;
    branchName: string;
    branchAddress: string;
    businessDate: string;
    slotTime: string;
    serviceId: string;
    serviceNameVi: string;
    servicePrice: number;
    discountAmount: number;
    voucherCode: string | null;
    customerName: string;
    note: string;
    status: Booking['status'];
  };
  loyalty?: {
    visitsCount: number;
    totalSpentVnd: number;
    tier: string;
    nextTierRemainingVisits: number;
  };
}

export async function lookupPublicBooking(bookingCode: string, customerPhone: string): Promise<PublicLookupResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/public/bookings/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingCode, customerPhone }),
    });
    const data = (await res.json()) as PublicLookupResponse;
    return data;
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function cancelPublicBooking(bookingCode: string, customerPhone: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/public/bookings/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingCode, customerPhone }),
    });
    return (await res.json()) as { ok: boolean; error?: string };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function reschedulePublicBooking(
  bookingCode: string,
  customerPhone: string,
  businessDate: string,
  slotTime: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/public/bookings/reschedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingCode, customerPhone, businessDate, slotTime }),
    });
    return (await res.json()) as { ok: boolean; error?: string };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function pushPublicBookingToCloud(
  booking: Booking
): Promise<{ ok: boolean; error?: string; bookingCode?: string; status?: number }> {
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
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; bookingCode?: string };
    return { ok: res.ok && Boolean(data.ok), error: data.error, bookingCode: data.bookingCode, status: res.status };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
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

export async function pushHqOperation(path: string, payload: Record<string, unknown>): Promise<boolean> {
  const jwt = getCloudJwt();
  if (!jwt) return false;
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${jwt}`,
      },
      body: JSON.stringify(payload),
    });
    if (res.status === 401) {
      setCloudJwt(null);
      return false;
    }
    return res.ok;
  } catch {
    return false;
  }
}

export async function pushShiftOperation(payload: Record<string, unknown>): Promise<boolean> {
  return pushHqOperation('/api/v1/staff/shifts', payload);
}

/**
 * Complete Two-Way Cloud Sync: Pulls all branch/HQ operational tables from Cloudflare D1
 * and merges version-safely into local Dexie IndexedDB (including tickets, shifts, inventory, chairs, CRM, branches, staff, config).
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
      tickets?: Array<Record<string, unknown>>;
      shifts?: Array<Record<string, unknown>>;
      inventory?: Array<Record<string, unknown>>;
      branches?: Array<Record<string, unknown>>;
      staff?: Array<Record<string, unknown>>;
      chairs?: Array<Record<string, unknown>>;
      artShowcase?: Array<Record<string, unknown>>;
      deletedArtIds?: string[];
      config?: Array<{ key: string; value_json: string }>;
      customerProfiles?: Array<Record<string, unknown>>;
    };
    if (!data.ok) return false;

    if (Array.isArray(data.branches) && data.branches.length > 0) {
      await targetDb.transaction('rw', targetDb.branches, async () => {
        for (const b of data.branches!) {
          const id = String(b.id);
          const existing = await targetDb.branches.get(id);
          await targetDb.branches.put({
            id,
            code: String(b.code),
            city: (String(b.city || 'hcm') as CityKey),
            cityName: String(b.city_name || 'TP. Hồ Chí Minh'),
            name: String(b.name),
            shortName: String(b.short_name || b.name),
            address: String(b.address || ''),
            phone: String(b.phone || '0986 871 271'),
            googleMapUrl: String(b.google_map_url || 'https://maps.google.com/?q=Liem+Barber+Shop'),
            chairsCount: Number(b.chairs_count || 4),
            targetDailyRevenue: Number(b.target_daily_revenue || existing?.targetDailyRevenue || 15_000_000),
            openingHours: String(b.opening_hours || '08:30 - 20:30'),
            status: b.status === 'maintenance' ? 'maintenance' : 'open',
            taxpayerId: String(b.taxpayer_id || 'tp_hcm_central'),
            amenities: existing?.amenities ?? BRANCH_AMENITIES_DEFAULT,
          });
        }
      });
    }

    if (Array.isArray(data.staff) && data.staff.length > 0) {
      await targetDb.transaction('rw', targetDb.staff, async () => {
        for (const s of data.staff!) {
          const id = String(s.id);
          const existing = await targetDb.staff.get(id);
          await targetDb.staff.put({
            id,
            name: String(s.full_name),
            role: (String(s.role || 'stylist') as import('./types').StaffRole),
            titleVi: String(s.title_vi || 'Barber'),
            titleEn: String(s.title_en || 'Barber'),
            branchId: String(s.branch_id || 'b_q1'),
            pinSalt: existing?.pinSalt ?? `cloud_only_${id}`,
            pinHash: existing?.pinHash ?? '0'.repeat(64),
            chairNumber: existing?.chairNumber ?? null,
            baseSalary: Number(s.base_salary || 0),
            commissionCutPct: Number(s.commission_cut_pct ?? 40),
            commissionChemicalPct: Number(s.commission_chemical_pct ?? 25),
            commissionProductPct: Number(s.commission_product_pct ?? 10),
            active: Number(s.active) === 1,
          });
        }
      });
    }

    const pendingOutboxCount = await targetDb.outbox.where('status').equals('pending').count();

    if (Array.isArray(data.chairs) && data.chairs.length > 0) {
      await targetDb.transaction('rw', targetDb.chairs, async () => {
        for (const c of data.chairs!) {
          const id = String(c.id);
          const existing = await targetDb.chairs.get(id);
          const remoteStatus = (String(c.status || 'available') as ChairState['status']);
          if (!existing) {
            await targetDb.chairs.put({
              id,
              branchId: String(c.branch_id),
              chairNumber: Number(c.chair_number),
              status: remoteStatus,
              stylistId: c.stylist_id ? String(c.stylist_id) : null,
              clientName: c.client_name ? String(c.client_name) : null,
              clientPhone: null,
              bookingId: null,
              ticketId: null,
              startedAtIso: c.started_at_iso ? String(c.started_at_iso) : null,
              chemicalEndsAtIso: c.chemical_ends_at_iso ? String(c.chemical_ends_at_iso) : null,
              isVip: false,
              isWarranty: false,
              crmNote: '',
              beforePhotoUrl: null,
              afterPhotoUrl: null,
              items: [],
              tipAmount: 0,
            });
          } else if (existing.status === 'available' && remoteStatus !== 'available') {
            await targetDb.chairs.update(id, {
              status: remoteStatus,
              stylistId: c.stylist_id ? String(c.stylist_id) : existing.stylistId,
              clientName: c.client_name ? String(c.client_name) : existing.clientName,
              startedAtIso: c.started_at_iso ? String(c.started_at_iso) : existing.startedAtIso,
              chemicalEndsAtIso: c.chemical_ends_at_iso ? String(c.chemical_ends_at_iso) : existing.chemicalEndsAtIso,
            });
          } else if (pendingOutboxCount === 0 && existing.status !== 'available' && remoteStatus === 'available') {
            await targetDb.chairs.update(id, {
              status: 'available',
              stylistId: c.stylist_id ? String(c.stylist_id) : existing.stylistId,
              clientName: null,
              clientPhone: null,
              bookingId: null,
              ticketId: null,
              startedAtIso: null,
              chemicalEndsAtIso: null,
              isVip: false,
              isWarranty: false,
              crmNote: '',
              beforePhotoUrl: null,
              afterPhotoUrl: null,
              items: [],
              tipAmount: 0,
            });
          }
        }
      });
    }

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

    if (Array.isArray(data.deletedArtIds) && data.deletedArtIds.length > 0) {
      await targetDb.artShowcase.bulkDelete(data.deletedArtIds);
    }
    if (Array.isArray(data.artShowcase) && data.artShowcase.length > 0) {
      await targetDb.artShowcase.bulkPut(
        data.artShowcase.map((a) => ({
          id: String(a.id),
          title: String(a.title),
          category: (a.category === 'branch' || a.category === 'memory' ? a.category : 'haircut'),
          author: String(a.author || 'LIEM Barber'),
          dateLabel: String(a.date_label || 'LOOKBOOK'),
          imageUrl: String(a.image_url || '/media/lookbook-fade.webp'),
          description: String(a.description || ''),
          serviceId: a.service_id ? String(a.service_id) : null,
        }))
      );
    }

    if (Array.isArray(data.config) && data.config.length > 0) {
      await targetDb.appConfig.bulkPut(
        data.config.map((c) => ({ key: String(c.key), valueJson: String(c.value_json) }))
      );
    }

    if (Array.isArray(data.bookings)) {
      const remoteBookingIds = new Set(data.bookings.map((b) => String(b.id)));
      await targetDb.transaction('rw', targetDb.bookings, async () => {
        if (pendingOutboxCount === 0) {
          const localRows = await targetDb.bookings.toArray();
          const staleSeedIds = localRows
            .filter((row) => row.id.startsWith('bk_seed_') && !remoteBookingIds.has(row.id))
            .map((row) => row.id);
          if (staleSeedIds.length > 0) await targetDb.bookings.bulkDelete(staleSeedIds);
        }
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

    // Merge Tickets & recompute missing commissions so multi-device HQ revenue & payroll stay 100% live
    if (Array.isArray(data.tickets)) {
      const remoteTicketIds = new Set(data.tickets.map((tk) => String(tk.id)));
      const allStaff = await targetDb.staff.toArray();
      await targetDb.transaction('rw', [targetDb.tickets, targetDb.commissions], async () => {
        if (pendingOutboxCount === 0) {
          const localTickets = await targetDb.tickets.toArray();
          const staleSeedTicketIds = localTickets
            .filter((tk) => tk.id.startsWith('tkt_seed_') && !remoteTicketIds.has(tk.id))
            .map((tk) => tk.id);
          if (staleSeedTicketIds.length > 0) {
            await targetDb.tickets.bulkDelete(staleSeedTicketIds);
            const seedTicketSet = new Set(staleSeedTicketIds);
            const staleComms = (await targetDb.commissions.toArray())
              .filter((c) => seedTicketSet.has(c.ticketId))
              .map((c) => c.id);
            if (staleComms.length > 0) await targetDb.commissions.bulkDelete(staleComms);
          }
        }
        for (const tk of data.tickets!) {
          const id = String(tk.id);
          const existing = await targetDb.tickets.get(id);
          const remoteRev = Number(tk.revision || 1);
          if (!existing || remoteRev > existing.revision) {
            let parsedItems: PosTicketItem[] = [];
            try {
              parsedItems = JSON.parse(String(tk.items_json || '[]')) as PosTicketItem[];
            } catch {
              parsedItems = [];
            }
            const mapped: PosTicket = {
              id,
              receiptCode: String(tk.receipt_code),
              branchId: String(tk.branch_id),
              taxpayerId: String(tk.taxpayer_id || 'tp_hcm_central'),
              businessDate: String(tk.business_date),
              chairNumber: tk.chair_number !== null && tk.chair_number !== undefined ? Number(tk.chair_number) : null,
              bookingId: tk.booking_id ? String(tk.booking_id) : null,
              primaryStylistId: String(tk.primary_stylist_id),
              customerName: String(tk.customer_name || 'Khách tại tiệm'),
              customerPhone: String(tk.customer_phone || ''),
              items: parsedItems,
              subtotal: Number(tk.subtotal_vnd || 0),
              discountAmount: Number(tk.discount_vnd || 0),
              voucherCode: tk.voucher_code ? String(tk.voucher_code) : null,
              tipAmount: Number(tk.tip_vnd || 0),
              totalAmount: Number(tk.total_vnd || 0),
              status: (String(tk.status || 'checkout_pending') as PosTicket['status']),
              paymentMethod: tk.payment_method ? (String(tk.payment_method) as PosTicket['paymentMethod']) : null,
              cashPart: Number(tk.cash_part_vnd || 0),
              transferPart: Number(tk.transfer_part_vnd || 0),
              cardPart: Number(tk.card_part_vnd || 0),
              idempotencyKey: String(tk.idempotency_key || id),
              eInvoiceStatus: (String(tk.einvoice_status || 'not_required') as PosTicket['eInvoiceStatus']),
              eInvoiceCode: tk.einvoice_code ? String(tk.einvoice_code) : null,
              createdAtIso: String(tk.created_at_iso || new Date().toISOString()),
              paidAtIso: tk.paid_at_iso ? String(tk.paid_at_iso) : null,
              paidByStaffId: tk.paid_by_staff_id ? String(tk.paid_by_staff_id) : null,
              reprintCount: Number(tk.reprint_count || 0),
              revision: remoteRev,
              crmNote: tk.crm_note ? String(tk.crm_note) : undefined,
              beforePhotoUrl: tk.before_photo_url ? String(tk.before_photo_url) : null,
              afterPhotoUrl: tk.after_photo_url ? String(tk.after_photo_url) : null,
            };
            await targetDb.tickets.put(mapped);
            const existingComms = await targetDb.commissions.where('ticketId').equals(id).count();
            if (mapped.status === 'paid' && existingComms === 0) {
              const comms = computeTicketCommissions(mapped, allStaff, 1);
              if (comms.length > 0) await targetDb.commissions.bulkAdd(comms);
            }
          }
        }
      });
    }

    if (Array.isArray(data.shifts) && data.shifts.length > 0) {
      await targetDb.shifts.bulkPut(
        data.shifts.map((s): CashShift => ({
          id: String(s.id),
          branchId: String(s.branch_id),
          businessDate: String(s.business_date),
          openedByStaffId: String(s.opened_by_staff_id),
          openedAtIso: String(s.opened_at_iso),
          openingCashVnd: Number(s.opening_cash_vnd || 0),
          closedByStaffId: s.closed_by_staff_id ? String(s.closed_by_staff_id) : null,
          closedAtIso: s.closed_at_iso ? String(s.closed_at_iso) : null,
          expectedCashVnd: Number(s.expected_cash_vnd || 0),
          countedCashVnd: s.counted_cash_vnd !== null && s.counted_cash_vnd !== undefined ? Number(s.counted_cash_vnd) : null,
          varianceVnd: s.variance_vnd !== null && s.variance_vnd !== undefined ? Number(s.variance_vnd) : null,
          note: String(s.note || ''),
          status: s.status === 'closed' ? 'closed' : 'open',
        }))
      );
    }

    if (Array.isArray(data.inventory) && data.inventory.length > 0) {
      await targetDb.inventory.bulkPut(
        data.inventory.map((i): InventoryItem => ({
          id: String(i.id),
          branchId: String(i.branch_id),
          serviceId: String(i.service_id),
          skuName: String(i.sku_name),
          qtyOnHand: Number(i.qty_on_hand || 0),
          lowStockThreshold: Number(i.low_stock_threshold || 5),
          updatedAtIso: String(i.updated_at || new Date().toISOString()),
        }))
      );
    }

    if (Array.isArray(data.customerProfiles) && data.customerProfiles.length > 0) {
      await targetDb.customerProfiles.bulkPut(
        data.customerProfiles.map((cp): CustomerProfile => ({
          phone: String(cp.phone),
          fullName: String(cp.full_name || ''),
          lastBranchId: cp.last_branch_id ? String(cp.last_branch_id) : null,
          crmNote: String(cp.crm_note || ''),
          lastBeforePhotoUrl: cp.last_before_photo_url ? String(cp.last_before_photo_url) : null,
          lastAfterPhotoUrl: cp.last_after_photo_url ? String(cp.last_after_photo_url) : null,
          visitsCount: Number(cp.visits_count || 0),
          totalSpentVnd: Number(cp.total_spent_vnd || 0),
          updatedAtIso: String(cp.updated_at_iso || new Date().toISOString()),
        }))
      );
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
      const res = await pushPublicBookingToCloud(booking);
      if (res.ok) {
        await targetDb.outbox.update(m.id, { status: 'synced', attempts: m.attempts + 1 });
        syncedCount += 1;
      } else if (res.status && res.status >= 400 && res.status < 500 && res.status !== 429) {
        await targetDb.outbox.update(m.id, { status: 'failed', attempts: m.attempts + 1 });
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
      // Remain pending for next online retry
    }
  }
  return syncedCount;
}
