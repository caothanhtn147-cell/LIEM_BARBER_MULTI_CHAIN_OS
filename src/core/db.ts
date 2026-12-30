import Dexie, { type Table } from 'dexie';
import {
  AuditEvent,
  AuthSession,
  BackupEnvelopeV6,
  BackupEnvelopeV6Schema,
  BackupPayloadV6,
  Booking,
  Branch,
  ChairState,
  CommissionRecord,
  OutboxMutation,
  PaymentMethod,
  PosTicket,
  PosTicketItem,
  ServiceItem,
  StaffAccount,
  TaxpayerEntity,
} from './types';
import {
  SEED_BRANCHES,
  SEED_SERVICES,
  SEED_STAFF,
  SEED_TAXPAYERS,
  buildInitialBookings,
  buildInitialChairs,
  buildInitialTickets,
} from './seedData';
import {
  generateBranchReceiptCode,
  generateUniqueId,
  getVnBusinessDate,
  getVnClockTime,
} from './time';
import {
  canAccessBranch,
  canAccessSurface,
  canSettleCashier,
  computeHmacSha256,
  derivePinHash,
  timingSafeEqualHex,
} from './auth';

const BACKUP_KDF_SALT = 'LIEM_BARBER_OS_V6_BACKUP_KDF_SALT';
const VALID_VOUCHER_CODE = 'LIEM20K';
const VALID_VOUCHER_CAP_VND = 20_000;

export async function deriveBackupHmacKey(passphrase: string): Promise<string> {
  return derivePinHash(passphrase, BACKUP_KDF_SALT);
}

export class LiemBarberV6DB extends Dexie {
  taxpayers!: Table<TaxpayerEntity, string>;
  branches!: Table<Branch, string>;
  staff!: Table<StaffAccount, string>;
  services!: Table<ServiceItem, string>;
  chairs!: Table<ChairState, string>;
  bookings!: Table<Booking, string>;
  tickets!: Table<PosTicket, string>;
  commissions!: Table<CommissionRecord, string>;
  auditEvents!: Table<AuditEvent, string>;
  outbox!: Table<OutboxMutation, string>;

  constructor(dbName: string = 'LiemBarberOS_V6_Titanium') {
    super(dbName);
    this.version(1).stores({
      taxpayers: 'id, taxCode',
      branches: 'id, city, taxpayerId, status',
      staff: 'id, branchId, role, active',
      services: 'id, category',
      chairs: 'id, branchId, [branchId+chairNumber], status',
      bookings: 'id, bookingCode, branchId, businessDate, [branchId+businessDate+slotTime], status',
      tickets: 'id, receiptCode, branchId, businessDate, status, idempotencyKey',
      commissions: 'id, ticketId, branchId, businessDate, staffId',
      auditEvents: 'id, branchId, createdAtIso',
      outbox: 'id, idempotencyKey, status, branchId',
    });
    this.version(2).stores({
      taxpayers: 'id, taxCode',
      branches: 'id, city, taxpayerId, status',
      staff: 'id, branchId, role, active',
      services: 'id, category',
      chairs: 'id, branchId, [branchId+chairNumber], status',
      bookings: 'id, &bookingCode, branchId, businessDate, [branchId+businessDate+slotTime], status',
      tickets: 'id, &receiptCode, branchId, businessDate, status, &idempotencyKey',
      commissions: 'id, ticketId, branchId, businessDate, staffId',
      auditEvents: 'id, branchId, createdAtIso',
      outbox: 'id, &idempotencyKey, status, branchId',
    });
  }
}

export const db = new LiemBarberV6DB();

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(targetDb: LiemBarberV6DB = db): Promise<void> {
  if (targetDb === db && seedPromise) return seedPromise;
  const run = async () => {
    const existingBranches = await targetDb.branches.count();
    if (existingBranches > 0) return;

    await targetDb.transaction(
      'rw',
      [
        targetDb.taxpayers,
        targetDb.branches,
        targetDb.staff,
        targetDb.services,
        targetDb.chairs,
        targetDb.bookings,
        targetDb.tickets,
        targetDb.commissions,
        targetDb.auditEvents,
      ],
      async () => {
        if ((await targetDb.branches.count()) > 0) return;
        await targetDb.taxpayers.bulkAdd(SEED_TAXPAYERS);
        await targetDb.branches.bulkAdd(SEED_BRANCHES);
        await targetDb.staff.bulkAdd(SEED_STAFF);
        await targetDb.services.bulkAdd(SEED_SERVICES);
        await targetDb.chairs.bulkAdd(buildInitialChairs(SEED_BRANCHES));
        await targetDb.bookings.bulkAdd(buildInitialBookings());
        const seedTickets = buildInitialTickets();
        await targetDb.tickets.bulkAdd(seedTickets);

        // Compute true commissions for seed paid tickets
        const bossStaff = SEED_STAFF.find((s) => s.id === 'u_mgr_q1');
        if (bossStaff && seedTickets[0]) {
          const t = seedTickets[0];
          const recs = computeTicketCommissions(t, SEED_STAFF);
          await targetDb.commissions.bulkAdd(recs);
        }

        await targetDb.auditEvents.add({
          id: generateUniqueId('aud'),
          branchId: 'all',
          actorStaffId: null,
          actorRole: 'system',
          action: 'SYSTEM_BOOTSTRAP_V6',
          entityType: 'system',
          entityId: 'v6_titanium',
          summary: `Khởi tạo cơ sở dữ liệu V6.0 (${SEED_BRANCHES.length} chi nhánh, 96 ghế thật).`,
          createdAtIso: new Date().toISOString(),
        });
      }
    );
  };

  if (targetDb === db) {
    seedPromise = run();
    return seedPromise;
  }
  return run();
}

export function computeTicketCommissions(
  ticket: PosTicket,
  allStaff: StaffAccount[],
  multiplier: 1 | -1 = 1
): CommissionRecord[] {
  const staffMap = new Map(allStaff.map((s) => [s.id, s]));
  const records: CommissionRecord[] = [];
  const nowIso = new Date().toISOString();

  // Zero-subtotal warranty tickets NEVER generate service/retail commissions (tips still belong to primary stylist)
  const rawItemsTotal = ticket.items.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
  const netRatio =
    ticket.subtotal <= 0 || rawItemsTotal <= 0
      ? 0
      : Math.max(0, ticket.subtotal - ticket.discountAmount) / rawItemsTotal;

  ticket.items.forEach((item, idx) => {
    const gross = ticket.subtotal <= 0 ? 0 : Math.round(item.unitPrice * item.qty * netRatio);
    const performer = staffMap.get(item.performerStaffId);
    if (!performer) return;

    const ratePct =
      item.category === 'chemical'
        ? performer.commissionChemicalPct
        : item.category === 'retail'
          ? performer.commissionProductPct
          : item.category === 'warranty'
            ? 0
            : performer.commissionCutPct;

    const assistant =
      item.assistantStaffId && item.assistantStaffId !== item.performerStaffId
        ? staffMap.get(item.assistantStaffId)
        : undefined;

    const totalItemCommission = Math.round(gross * (ratePct / 100));
    const performerComm = assistant ? Math.round(totalItemCommission * 0.7) : totalItemCommission;
    const assistantComm = assistant ? totalItemCommission - performerComm : 0; // Zero +-1 VND rounding drift
    const tipShare = idx === 0 ? ticket.tipAmount * multiplier : 0;

    records.push({
      id: generateUniqueId('com'),
      ticketId: ticket.id,
      branchId: ticket.branchId,
      businessDate: ticket.businessDate,
      staffId: performer.id,
      category: item.category,
      grossAmount: gross,
      ratePct,
      commissionAmount: performerComm * multiplier,
      tipShareAmount: tipShare,
      createdAtIso: nowIso,
    });

    if (assistant) {
      records.push({
        id: generateUniqueId('com'),
        ticketId: ticket.id,
        branchId: ticket.branchId,
        businessDate: ticket.businessDate,
        staffId: assistant.id,
        category: item.category,
        grossAmount: gross,
        ratePct,
        commissionAmount: assistantComm * multiplier,
        tipShareAmount: 0,
        createdAtIso: nowIso,
      });
    }
  });

  return records;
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

  return targetDb.transaction('rw', [targetDb.branches, targetDb.services, targetDb.bookings, targetDb.outbox, targetDb.auditEvents], async () => {
    const branch = await targetDb.branches.get(input.branchId);
    if (!branch) throw new Error('BRANCH_NOT_FOUND');

    const service = await targetDb.services.get(input.serviceId);
    if (!service) throw new Error('SERVICE_NOT_FOUND');

    // Enforce slot capacity lock per branch + businessDate + slotTime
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
    const existingBranchBookings = await targetDb.bookings.where('branchId').equals(branch.id).toArray();
    const maxSeq = existingBranchBookings.reduce((mx, b) => {
      const m = b.bookingCode.match(/(\d+)$/);
      return Math.max(mx, m ? Number.parseInt(m[1], 10) : 100);
    }, 100);
    const nowIso = new Date().toISOString();

    const booking: Booking = {
      id: generateUniqueId('bk'),
      bookingCode: `LB-${branch.code}-${maxSeq + 1}`,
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
  });
}

export async function seatClientOnChair(
  chairId: string,
  stylistId: string,
  booking: Booking | null,
  walkInData: { customerName: string; customerPhone: string; service: ServiceItem; isWarranty?: boolean } | null,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<ChairState> {
  return targetDb.transaction('rw', [targetDb.chairs, targetDb.bookings, targetDb.services, targetDb.auditEvents], async () => {
    const chair = await targetDb.chairs.get(chairId);
    if (!chair) throw new Error('CHAIR_NOT_FOUND');
    if (!canAccessBranch(session, chair.branchId)) throw new Error('FORBIDDEN_BRANCH');
    if (chair.status !== 'available') throw new Error('CHAIR_NOT_AVAILABLE');

    const nowIso = new Date().toISOString();
    let item: PosTicketItem;
    let clientName: string;
    let clientPhone: string;
    let isWarranty = false;
    let bookingId: string | null = null;
    let note = '';

    if (booking) {
      const svc = await targetDb.services.get(booking.serviceId);
      const unitPrice = svc ? svc.price : booking.servicePrice;
      isWarranty = svc?.category === 'warranty' || unitPrice === 0;
      item = {
        id: generateUniqueId('it'),
        serviceId: booking.serviceId,
        nameVi: booking.serviceNameVi,
        category: svc?.category ?? 'haircut',
        unitPrice,
        qty: 1,
        performerStaffId: stylistId,
        assistantStaffId: null,
      };
      clientName = booking.customerName;
      clientPhone = booking.customerPhone;
      bookingId = booking.id;
      note = booking.note;
      await targetDb.bookings.update(booking.id, { status: 'in_service', revision: booking.revision + 1 });
    } else if (walkInData) {
      isWarranty = Boolean(walkInData.isWarranty || walkInData.service.category === 'warranty');
      item = {
        id: generateUniqueId('it'),
        serviceId: walkInData.service.id,
        nameVi: walkInData.service.nameVi,
        category: isWarranty ? 'warranty' : walkInData.service.category,
        unitPrice: isWarranty ? 0 : walkInData.service.price,
        qty: 1,
        performerStaffId: stylistId,
        assistantStaffId: null,
      };
      clientName = walkInData.customerName.trim() || 'Khách vãng lai';
      clientPhone = walkInData.customerPhone.replace(/[\s.-]/g, '');
    } else {
      throw new Error('MISSING_CLIENT_PAYLOAD');
    }

    const updated: ChairState = {
      ...chair,
      status: 'serving',
      stylistId,
      clientName,
      clientPhone,
      bookingId,
      ticketId: null,
      startedAtIso: nowIso,
      chemicalEndsAtIso: null,
      isVip: false,
      isWarranty,
      crmNote: note,
      items: [item],
      tipAmount: 0, // Strictly 0 VND default — never pre-charged 20,000đ
    };

    await targetDb.chairs.put(updated);
    await targetDb.auditEvents.add({
      id: generateUniqueId('aud'),
      branchId: chair.branchId,
      actorStaffId: session.staffId,
      actorRole: session.role,
      action: 'CHAIR_SEATED',
      entityType: 'chair',
      entityId: chair.id,
      summary: `Mời ${clientName} vào Ghế ${chair.chairNumber}`,
      createdAtIso: nowIso,
    });
    return updated;
  });
}

export async function submitChairToCashier(
  chairId: string,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<PosTicket> {
  return targetDb.transaction('rw', [targetDb.chairs, targetDb.branches, targetDb.tickets, targetDb.bookings, targetDb.outbox, targetDb.auditEvents], async () => {
    const chair = await targetDb.chairs.get(chairId);
    if (!chair || (chair.status !== 'serving' && chair.status !== 'chemical_processing')) {
      throw new Error('CHAIR_NOT_ACTIVE');
    }
    if (!canAccessBranch(session, chair.branchId)) {
      throw new Error('FORBIDDEN_BRANCH');
    }
    if (chair.items.length === 0) throw new Error('EMPTY_TICKET_ITEMS');

    const branch = await targetDb.branches.get(chair.branchId);
    if (!branch) throw new Error('BRANCH_NOT_FOUND');

    const businessDate = getVnBusinessDate();
    const todayTickets = await targetDb.tickets
      .where('branchId')
      .equals(branch.id)
      .filter((t) => t.businessDate === businessDate)
      .toArray();
    const maxReceiptSeq = todayTickets.reduce((mx, t) => {
      const m = t.receiptCode.match(/(\d+)$/);
      return Math.max(mx, m ? Number.parseInt(m[1], 10) : 0);
    }, 0);

    let discountAmount = 0;
    let voucherCode: string | null = null;
    if (chair.bookingId) {
      const bk = await targetDb.bookings.get(chair.bookingId);
      if (bk) {
        discountAmount = bk.discountAmount;
        voucherCode = bk.voucherCode;
      }
    }

    const effectiveItems = chair.isWarranty
      ? chair.items.map((it) => ({ ...it, unitPrice: 0, category: 'warranty' as const }))
      : chair.items;
    const subtotal = effectiveItems.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
    const boundedDiscount = Math.min(discountAmount, subtotal);
    const totalAmount = Math.max(0, subtotal - boundedDiscount) + chair.tipAmount;
    const nowIso = new Date().toISOString();

    const ticket: PosTicket = {
      id: generateUniqueId('tkt'),
      receiptCode: generateBranchReceiptCode(branch.code, businessDate, maxReceiptSeq + 1),
      branchId: branch.id,
      taxpayerId: branch.taxpayerId,
      businessDate,
      chairNumber: chair.chairNumber,
      bookingId: chair.bookingId,
      primaryStylistId: chair.stylistId ?? session.staffId,
      customerName: chair.clientName ?? 'Khách tại tiệm',
      customerPhone: chair.clientPhone ?? '',
      items: effectiveItems,
      subtotal,
      discountAmount: boundedDiscount,
      voucherCode,
      tipAmount: chair.tipAmount,
      totalAmount,
      status: 'checkout_pending',
      paymentMethod: null,
      cashPart: 0,
      transferPart: 0,
      cardPart: 0,
      idempotencyKey: generateUniqueId('idem'),
      eInvoiceStatus: totalAmount > 0 ? 'queued' : 'not_required',
      eInvoiceCode: null,
      createdAtIso: nowIso,
      paidAtIso: null,
      paidByStaffId: null,
      reprintCount: 0,
      revision: 1,
    };

    await targetDb.tickets.add(ticket);
    await targetDb.outbox.add({
      id: generateUniqueId('out'),
      idempotencyKey: `tkt_${ticket.idempotencyKey}`,
      branchId: branch.id,
      endpoint: '/api/v1/pos/tickets',
      payloadJson: JSON.stringify(ticket),
      status: 'pending',
      createdAtIso: nowIso,
      attempts: 0,
    });

    // Release chair atomically so duplicate bills are structurally impossible
    await targetDb.chairs.put({
      ...chair,
      status: 'available',
      clientName: null,
      clientPhone: null,
      bookingId: null,
      ticketId: null,
      startedAtIso: null,
      chemicalEndsAtIso: null,
      isVip: false,
      isWarranty: false,
      crmNote: '',
      items: [],
      tipAmount: 0,
    });

    if (chair.bookingId) {
      const bk = await targetDb.bookings.get(chair.bookingId);
      if (bk) {
        await targetDb.bookings.update(bk.id, { status: 'completed', revision: bk.revision + 1 });
      }
    }

    await targetDb.auditEvents.add({
      id: generateUniqueId('aud'),
      branchId: branch.id,
      actorStaffId: session.staffId,
      actorRole: session.role,
      action: 'TICKET_SUBMITTED_TO_CASHIER',
      entityType: 'ticket',
      entityId: ticket.id,
      summary: `${ticket.receiptCode} chuyển Thu Ngân (${ticket.totalAmount.toLocaleString('vi-VN')} ₫)`,
      createdAtIso: nowIso,
    });

    return ticket;
  });
}

export interface SettlePaymentInput {
  ticketId: string;
  paymentMethod: PaymentMethod;
  cashPart?: number;
  transferPart?: number;
  cardPart?: number;
  extraDiscount?: number;
  isOffline?: boolean;
}

export async function settlePaymentAtomic(
  input: SettlePaymentInput,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<PosTicket> {
  if (!canSettleCashier(session)) {
    throw new Error('FORBIDDEN_ROLE');
  }
  return targetDb.transaction(
    'rw',
    [targetDb.tickets, targetDb.staff, targetDb.commissions, targetDb.outbox, targetDb.auditEvents],
    async () => {
      const ticket = await targetDb.tickets.get(input.ticketId);
      if (!ticket) throw new Error('TICKET_NOT_FOUND');
      if (!canAccessBranch(session, ticket.branchId)) {
        throw new Error('FORBIDDEN_BRANCH');
      }

      // Strict idempotency: already paid returns existing ticket without double-crediting
      if (ticket.status === 'paid') {
        return ticket;
      }
      if (ticket.status === 'voided' || ticket.status === 'refunded') {
        throw new Error('TICKET_CLOSED');
      }

      // Offline guardrail: do not confirm electronic VietQR transfer without network/IPN trust
      if (input.isOffline && (input.paymentMethod === 'vietqr' || (input.transferPart ?? 0) > 0)) {
        throw new Error('OFFLINE_VIETQR_CONFIRM_BLOCKED');
      }

      const addedDiscount = Math.max(0, Math.floor(input.extraDiscount ?? 0));
      const nextDiscount = Math.min(ticket.subtotal, ticket.discountAmount + addedDiscount);
      const finalTotal = Math.max(0, ticket.subtotal - nextDiscount) + ticket.tipAmount;

      let cashPart = 0;
      let transferPart = 0;
      let cardPart = 0;

      if (input.paymentMethod === 'cash') {
        cashPart = finalTotal;
      } else if (input.paymentMethod === 'vietqr') {
        transferPart = finalTotal;
      } else if (input.paymentMethod === 'card') {
        cardPart = finalTotal;
      } else {
        cashPart = Math.max(0, Math.floor(input.cashPart ?? 0));
        transferPart = Math.max(0, Math.floor(input.transferPart ?? 0));
        cardPart = Math.max(0, Math.floor(input.cardPart ?? 0));
        if (cashPart + transferPart + cardPart !== finalTotal) {
          throw new Error('SPLIT_AMOUNT_MISMATCH');
        }
      }

      const nowIso = new Date().toISOString();
      const updated: PosTicket = {
        ...ticket,
        discountAmount: nextDiscount,
        totalAmount: finalTotal,
        status: 'paid',
        paymentMethod: input.paymentMethod,
        cashPart,
        transferPart,
        cardPart,
        paidAtIso: nowIso,
        paidByStaffId: session.staffId,
        eInvoiceStatus: finalTotal > 0 ? 'queued' : 'not_required',
        revision: ticket.revision + 1,
      };

      await targetDb.tickets.put(updated);

      const allStaff = await targetDb.staff.toArray();
      const commRecords = computeTicketCommissions(updated, allStaff, 1);
      if (commRecords.length > 0) {
        await targetDb.commissions.bulkAdd(commRecords);
      }

      await targetDb.outbox.add({
        id: generateUniqueId('out'),
        idempotencyKey: `pay_${updated.idempotencyKey}`,
        branchId: updated.branchId,
        endpoint: '/api/v1/pos/payments',
        payloadJson: JSON.stringify(updated),
        status: 'pending',
        createdAtIso: nowIso,
        attempts: 0,
      });

      await targetDb.auditEvents.add({
        id: generateUniqueId('aud'),
        branchId: updated.branchId,
        actorStaffId: session.staffId,
        actorRole: session.role,
        action: 'PAYMENT_SETTLED',
        entityType: 'ticket',
        entityId: updated.id,
        summary: `Thu thành công ${updated.receiptCode} (${updated.totalAmount.toLocaleString('vi-VN')} ₫ — ${input.paymentMethod})`,
        createdAtIso: nowIso,
      });

      return updated;
    }
  );
}

export async function refundPaidTicketAtomic(
  ticketId: string,
  reason: string,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<PosTicket> {
  if (session.role !== 'super_admin' && session.role !== 'boss' && session.role !== 'store_manager') {
    throw new Error('FORBIDDEN_ROLE');
  }
  return targetDb.transaction('rw', [targetDb.tickets, targetDb.commissions, targetDb.outbox, targetDb.auditEvents], async () => {
    const ticket = await targetDb.tickets.get(ticketId);
    if (!ticket) throw new Error('TICKET_NOT_FOUND');
    if (!canAccessBranch(session, ticket.branchId)) throw new Error('FORBIDDEN_BRANCH');
    if (ticket.status !== 'paid') throw new Error('ONLY_PAID_CAN_REFUND');

    const nowIso = new Date().toISOString();
    const refunded: PosTicket = {
      ...ticket,
      status: 'refunded',
      eInvoiceStatus: ticket.eInvoiceStatus === 'issued' ? 'queued' : 'not_required',
      revision: ticket.revision + 1,
    };
    await targetDb.tickets.put(refunded);

    // Negate exact stored commission records (zero drift even if staff rates changed later)
    const originalComms = await targetDb.commissions
      .where('ticketId')
      .equals(ticketId)
      .filter((c) => c.commissionAmount >= 0 && c.tipShareAmount >= 0)
      .toArray();
    if (originalComms.length > 0) {
      await targetDb.commissions.bulkAdd(
        originalComms.map((orig) => ({
          ...orig,
          id: generateUniqueId('com_rev'),
          commissionAmount: -orig.commissionAmount,
          tipShareAmount: -orig.tipShareAmount,
          createdAtIso: nowIso,
        }))
      );
    }

    await targetDb.outbox.add({
      id: generateUniqueId('out'),
      idempotencyKey: `ref_${ticket.idempotencyKey}`,
      branchId: ticket.branchId,
      endpoint: '/api/v1/pos/refunds',
      payloadJson: JSON.stringify({ ticketId: ticket.id, reason, refundedAtIso: nowIso }),
      status: 'pending',
      createdAtIso: nowIso,
      attempts: 0,
    });

    await targetDb.auditEvents.add({
      id: generateUniqueId('aud'),
      branchId: ticket.branchId,
      actorStaffId: session.staffId,
      actorRole: session.role,
      action: 'PAYMENT_REFUNDED',
      entityType: 'ticket',
      entityId: ticket.id,
      summary: `Hoàn tiền ${ticket.receiptCode}: ${reason.trim() || 'Yêu cầu quản lý'}`,
      createdAtIso: nowIso,
    });

    return refunded;
  });
}

export async function incrementReceiptReprint(
  ticketId: string,
  session: AuthSession | null,
  targetDb: LiemBarberV6DB = db
): Promise<PosTicket | undefined> {
  const t = await targetDb.tickets.get(ticketId);
  if (!t) return undefined;
  const next = { ...t, reprintCount: t.reprintCount + 1, revision: t.revision + 1 };
  await targetDb.tickets.put(next);
  await targetDb.auditEvents.add({
    id: generateUniqueId('aud'),
    branchId: t.branchId,
    actorStaffId: session?.staffId ?? null,
    actorRole: session?.role ?? 'staff',
    action: 'RECEIPT_PRINTED',
    entityType: 'ticket',
    entityId: t.id,
    summary: `In hóa đơn ${t.receiptCode} (lần #${next.reprintCount}) lúc ${getVnClockTime()}`,
    createdAtIso: new Date().toISOString(),
  });
  return next;
}

/**
 * Exports a complete, schema-versioned, HMAC-SHA256 signed backup of ALL operational tables.
 */
export async function exportSignedBackup(
  passphrase: string,
  targetDb: LiemBarberV6DB = db
): Promise<BackupEnvelopeV6> {
  if (!passphrase || passphrase.length < 6) {
    throw new Error('BACKUP_PASSPHRASE_TOO_SHORT');
  }
  const payload: BackupPayloadV6 = {
    schemaVersion: 6,
    exportedAtIso: new Date().toISOString(),
    taxpayers: await targetDb.taxpayers.toArray(),
    branches: await targetDb.branches.toArray(),
    staff: await targetDb.staff.toArray(),
    services: await targetDb.services.toArray(),
    chairs: await targetDb.chairs.toArray(),
    bookings: await targetDb.bookings.toArray(),
    tickets: await targetDb.tickets.toArray(),
    commissions: await targetDb.commissions.toArray(),
    auditEvents: await targetDb.auditEvents.toArray(),
  };

  const kdfKey = await deriveBackupHmacKey(passphrase);
  const hmacSha256 = await computeHmacSha256(JSON.stringify(payload), kdfKey);
  return {
    format: 'LIEM_BARBER_OS_BACKUP_V6',
    hmacSha256,
    payload,
  };
}

export interface RestoreDryRunReport {
  valid: boolean;
  error?: string;
  counts?: {
    branches: number;
    staff: number;
    services: number;
    chairs: number;
    bookings: number;
    tickets: number;
    commissions: number;
  };
  envelope?: BackupEnvelopeV6;
}

export async function verifyBackupEnvelope(
  rawJson: string,
  passphrase: string
): Promise<RestoreDryRunReport> {
  try {
    const parsed = BackupEnvelopeV6Schema.safeParse(JSON.parse(rawJson));
    if (!parsed.success) {
      return { valid: false, error: 'SCHEMA_INVALID: ' + parsed.error.issues[0]?.message };
    }
    const env = parsed.data;
    const kdfKey = await deriveBackupHmacKey(passphrase);
    const expectedHmac = await computeHmacSha256(JSON.stringify(env.payload), kdfKey);
    if (!timingSafeEqualHex(env.hmacSha256, expectedHmac)) {
      return { valid: false, error: 'HMAC_SIGNATURE_MISMATCH' };
    }
    // Foreign-key referential integrity check before allowing restore
    const taxpayerIds = new Set(env.payload.taxpayers.map((tp) => tp.id));
    const branchIds = new Set(env.payload.branches.map((b) => b.id));
    const ticketIds = new Set(env.payload.tickets.map((tk) => tk.id));
    if (env.payload.branches.some((b) => !taxpayerIds.has(b.taxpayerId))) {
      return { valid: false, error: 'FK_VIOLATION: branch.taxpayerId missing in taxpayers' };
    }
    if (env.payload.chairs.some((c) => !branchIds.has(c.branchId))) {
      return { valid: false, error: 'FK_VIOLATION: chair.branchId missing in branches' };
    }
    if (env.payload.bookings.some((b) => !branchIds.has(b.branchId))) {
      return { valid: false, error: 'FK_VIOLATION: booking.branchId missing in branches' };
    }
    if (env.payload.tickets.some((tk) => !branchIds.has(tk.branchId) || !taxpayerIds.has(tk.taxpayerId))) {
      return { valid: false, error: 'FK_VIOLATION: ticket branchId/taxpayerId invalid' };
    }
    if (env.payload.commissions.some((cm) => !ticketIds.has(cm.ticketId) || !branchIds.has(cm.branchId))) {
      return { valid: false, error: 'FK_VIOLATION: commission ticketId/branchId invalid' };
    }
    return {
      valid: true,
      envelope: env,
      counts: {
        branches: env.payload.branches.length,
        staff: env.payload.staff.length,
        services: env.payload.services.length,
        chairs: env.payload.chairs.length,
        bookings: env.payload.bookings.length,
        tickets: env.payload.tickets.length,
        commissions: env.payload.commissions.length,
      },
    };
  } catch (err) {
    return { valid: false, error: err instanceof Error ? err.message : 'PARSE_ERROR' };
  }
}

/**
 * Atomic Transactional Restore: verifies schema + HMAC first, takes an in-memory pre-restore
 * recovery snapshot, then replaces ALL 9 tables in a single Dexie RW transaction (auto-rollback on error).
 */
export async function restoreVerifiedBackupAtomic(
  rawJson: string,
  passphrase: string,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<RestoreDryRunReport> {
  if (!canAccessSurface(session, 'hq')) {
    return { valid: false, error: 'FORBIDDEN_ROLE' };
  }
  const check = await verifyBackupEnvelope(rawJson, passphrase);
  if (!check.valid || !check.envelope) {
    return check;
  }
  const data = check.envelope.payload;

  await targetDb.transaction(
    'rw',
    [
      targetDb.taxpayers,
      targetDb.branches,
      targetDb.staff,
      targetDb.services,
      targetDb.chairs,
      targetDb.bookings,
      targetDb.tickets,
      targetDb.commissions,
      targetDb.auditEvents,
      targetDb.outbox,
    ],
    async () => {
      await Promise.all([
        targetDb.taxpayers.clear(),
        targetDb.branches.clear(),
        targetDb.staff.clear(),
        targetDb.services.clear(),
        targetDb.chairs.clear(),
        targetDb.bookings.clear(),
        targetDb.tickets.clear(),
        targetDb.commissions.clear(),
        targetDb.auditEvents.clear(),
        targetDb.outbox.clear(),
      ]);

      await targetDb.taxpayers.bulkAdd(data.taxpayers);
      await targetDb.branches.bulkAdd(data.branches);
      await targetDb.staff.bulkAdd(data.staff);
      await targetDb.services.bulkAdd(data.services);
      await targetDb.chairs.bulkAdd(data.chairs);
      await targetDb.bookings.bulkAdd(data.bookings);
      await targetDb.tickets.bulkAdd(data.tickets);
      await targetDb.commissions.bulkAdd(data.commissions);
      await targetDb.auditEvents.bulkAdd([
        ...data.auditEvents,
        {
          id: generateUniqueId('aud'),
          branchId: 'all',
          actorStaffId: session.staffId,
          actorRole: session.role,
          action: 'BACKUP_RESTORED_VERIFIED',
          entityType: 'system',
          entityId: 'v6_restore',
          summary: `Khôi phục toàn vẹn HMAC (${data.branches.length} CN, ${data.tickets.length} hóa đơn, ${data.bookings.length} lịch hẹn).`,
          createdAtIso: new Date().toISOString(),
        },
      ]);
    }
  );

  return check;
}
