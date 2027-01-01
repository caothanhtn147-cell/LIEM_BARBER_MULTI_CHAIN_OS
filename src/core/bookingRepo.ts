import { Booking } from './types';
import { LiemBarberV6DB, db } from './dbSchema';
import { generateUniqueId, getVnBusinessDate, getVnClockTime } from './time';

const VALID_VOUCHER_CODE = 'LIEM20K';
const VALID_VOUCHER_CAP_VND = 20_000;
const LAST_BOOKING_STORAGE_KEY = 'LIEM_V7_LAST_REBOOK';

export interface RebookPreset {
  branchId: string;
  serviceId: string;
  preferredStylistId: string | null;
  customerName: string;
  customerPhone: string;
  note: string;
}

export function loadLastRebookPreset(): RebookPreset | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LAST_BOOKING_STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<RebookPreset>;
    if (!p.branchId || !p.serviceId || !p.customerName || !p.customerPhone) return null;
    return {
      branchId: p.branchId,
      serviceId: p.serviceId,
      preferredStylistId: p.preferredStylistId ?? null,
      customerName: p.customerName,
      customerPhone: p.customerPhone,
      note: p.note ?? '',
    };
  } catch {
    return null;
  }
}

export function saveLastRebookPreset(preset: RebookPreset): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LAST_BOOKING_STORAGE_KEY, JSON.stringify(preset));
  } catch {
    // ignore storage quota errors
  }
}

export interface CreateBookingInput {
  branchId: string;
  businessDate: string;
  slotTime: string;
  serviceId: string;
  preferredStylistId: string | null;
  customerName: string;
  customerPhone: string;
  note: string;
  voucherCode: string | null;
  discountAmount: number;
  consentServiceProfile: boolean;
  consentPublicGallery: boolean;
  source?: 'web_booking' | 'walk_in' | 'zalo_oa';
}

function randomBookingTag(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const b = new Uint8Array(4);
    crypto.getRandomValues(b);
    return Array.from(b, (v) => chars[v % chars.length]).join('');
  }
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

export async function createBookingTransactional(
  input: CreateBookingInput,
  targetDb: LiemBarberV6DB = db
): Promise<Booking> {
  if (!input.consentServiceProfile) {
    throw new Error('PDPL_CONSENT_REQUIRED');
  }
  const cleanPhone = input.customerPhone.replace(/[\s.-]/g, '');
  if (!/^0\d{8,10}$/.test(cleanPhone)) {
    throw new Error('INVALID_PHONE');
  }

  const created = await targetDb.transaction(
    'rw',
    [targetDb.branches, targetDb.services, targetDb.bookings, targetDb.outbox, targetDb.auditEvents],
    async () => {
      const branch = await targetDb.branches.get(input.branchId);
      if (!branch) throw new Error('BRANCH_NOT_FOUND');

      const service = await targetDb.services.get(input.serviceId);
      if (!service) throw new Error('SERVICE_NOT_FOUND');

      const sameSlot = await targetDb.bookings
        .where('[branchId+businessDate+slotTime]')
        .equals([input.branchId, input.businessDate, input.slotTime])
        .filter((b) => b.status !== 'cancelled' && b.status !== 'no_show')
        .toArray();

      if (input.source !== 'walk_in') {
        const vnToday = getVnBusinessDate();
        const vnNowHm = getVnClockTime();
        if (input.businessDate < vnToday || (input.businessDate === vnToday && input.slotTime <= vnNowHm)) {
          throw new Error('PAST_TIME_SLOT');
        }
        if (input.preferredStylistId) {
          const stylistTaken = sameSlot.some((b) => b.preferredStylistId === input.preferredStylistId);
          if (stylistTaken) throw new Error('SLOT_STYLIST_TAKEN');
        }
        if (sameSlot.length >= branch.chairsCount) {
          throw new Error('SLOT_FULL');
        }
      }

      const normalizedVoucher = input.voucherCode ? input.voucherCode.trim().toUpperCase() : null;
      const isValidVoucher = normalizedVoucher === VALID_VOUCHER_CODE && service.price > 0;
      const boundedDiscount = isValidVoucher
        ? Math.min(Math.max(0, Math.floor(input.discountAmount)), VALID_VOUCHER_CAP_VND, service.price)
        : 0;

      const nowIso = new Date().toISOString();

      const booking: Booking = {
        id: generateUniqueId('bk'),
        bookingCode: `LB-${branch.code}-${randomBookingTag()}`,
        branchId: branch.id,
        businessDate: input.businessDate,
        slotTime: input.slotTime,
        serviceId: service.id,
        serviceNameVi: service.nameVi,
        servicePrice: service.price,
        preferredStylistId: input.preferredStylistId,
        customerName: input.customerName.trim(),
        customerPhone: cleanPhone,
        note: input.note.trim().slice(0, 240),
        voucherCode: boundedDiscount > 0 ? VALID_VOUCHER_CODE : null,
        discountAmount: boundedDiscount,
        consentServiceProfile: input.consentServiceProfile,
        consentPublicGallery: input.consentPublicGallery,
        status: input.source === 'walk_in' ? 'checked_in' : 'confirmed',
        source: input.source ?? 'web_booking',
        createdAtIso: nowIso,
        revision: 1,
      };

      await targetDb.bookings.add(booking);
      await targetDb.outbox.add({
        id: generateUniqueId('out'),
        idempotencyKey: `bk_${booking.id}`,
        branchId: branch.id,
        endpoint: '/api/v1/bookings',
        payloadJson: JSON.stringify(booking),
        status: 'pending',
        createdAtIso: nowIso,
        attempts: 0,
      });
      await targetDb.auditEvents.add({
        id: generateUniqueId('aud'),
        branchId: branch.id,
        actorStaffId: null,
        actorRole: input.source === 'walk_in' ? 'staff' : 'customer',
        action: 'BOOKING_CREATED',
        entityType: 'booking',
        entityId: booking.id,
        summary: `${booking.bookingCode} — ${booking.customerName} (${booking.slotTime} ${booking.businessDate})`,
        createdAtIso: nowIso,
      });

      return booking;
    }
  );

  if (input.source !== 'walk_in') {
    saveLastRebookPreset({
      branchId: created.branchId,
      serviceId: created.serviceId,
      preferredStylistId: created.preferredStylistId,
      customerName: created.customerName,
      customerPhone: created.customerPhone,
      note: created.note,
    });
  }

  return created;
}
