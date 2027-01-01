import {
  AuthSession,
  Booking,
  CashShift,
  ChairState,
  CommissionRecord,
  PaymentMethod,
  PosTicket,
  PosTicketItem,
  ServiceItem,
  StaffAccount,
} from './types';
import { LiemBarberV6DB, db } from './dbSchema';
import { canAccessBranch, canSettleCashier } from './auth';
import { generateBranchReceiptCode, generateUniqueId, getVnBusinessDate, getVnClockTime } from './time';

export function computeTicketCommissions(
  ticket: PosTicket,
  allStaff: StaffAccount[],
  multiplier: 1 | -1 = 1
): CommissionRecord[] {
  const staffMap = new Map(allStaff.map((s) => [s.id, s]));
  const records: CommissionRecord[] = [];
  const nowIso = new Date().toISOString();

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
    const assistantComm = assistant ? totalItemCommission - performerComm : 0;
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

export async function seatClientOnChair(
  chairId: string,
  stylistId: string,
  booking: Booking | null,
  walkInData: { customerName: string; customerPhone: string; service: ServiceItem; isWarranty?: boolean } | null,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<ChairState> {
  return targetDb.transaction('rw', [targetDb.chairs, targetDb.bookings, targetDb.services, targetDb.customerProfiles, targetDb.outbox, targetDb.auditEvents], async () => {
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
      const freshBooking = await targetDb.bookings.get(booking.id);
      if (!freshBooking) throw new Error('BOOKING_NOT_FOUND');
      if (freshBooking.branchId !== chair.branchId) throw new Error('FORBIDDEN_BRANCH');
      if (freshBooking.status !== 'confirmed' && freshBooking.status !== 'checked_in') {
        throw new Error('BOOKING_ALREADY_SEATED_OR_CLOSED');
      }
      if (freshBooking.revision !== booking.revision) {
        throw new Error('BOOKING_REVISION_CONFLICT');
      }
      const svc = await targetDb.services.get(freshBooking.serviceId);
      const unitPrice = svc ? svc.price : freshBooking.servicePrice;
      isWarranty = svc?.category === 'warranty' || unitPrice === 0;
      item = {
        id: generateUniqueId('it'),
        serviceId: freshBooking.serviceId,
        nameVi: freshBooking.serviceNameVi,
        category: svc?.category ?? 'haircut',
        unitPrice,
        qty: 1,
        performerStaffId: stylistId,
        assistantStaffId: null,
      };
      clientName = freshBooking.customerName;
      clientPhone = freshBooking.customerPhone;
      bookingId = freshBooking.id;
      note = freshBooking.note;
      await targetDb.bookings.update(freshBooking.id, { status: 'in_service', revision: freshBooking.revision + 1 });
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

    const cleanPhone = clientPhone.replace(/[\s.-]/g, '');
    const priorProfile = cleanPhone.length >= 8 ? await targetDb.customerProfiles.get(cleanPhone) : undefined;
    const mergedCrmNote = note || priorProfile?.crmNote || '';
    const autoVip = Boolean(priorProfile && priorProfile.visitsCount >= 5);

    const updated: ChairState = {
      ...chair,
      status: 'serving',
      stylistId,
      clientName,
      clientPhone: cleanPhone,
      bookingId,
      ticketId: null,
      startedAtIso: nowIso,
      chemicalEndsAtIso: null,
      isVip: autoVip,
      isWarranty,
      crmNote: mergedCrmNote,
      beforePhotoUrl: priorProfile?.lastBeforePhotoUrl ?? null,
      afterPhotoUrl: null,
      items: [item],
      tipAmount: 0,
    };

    await targetDb.chairs.put(updated);
    await targetDb.outbox.add({
      id: generateUniqueId('out'),
      idempotencyKey: `chr_${chair.id}_${Date.now()}`,
      branchId: chair.branchId,
      endpoint: '/api/v1/pos/chairs',
      payloadJson: JSON.stringify({
        id: updated.id,
        branchId: updated.branchId,
        chairNumber: updated.chairNumber,
        status: updated.status,
        stylistId: updated.stylistId,
        clientName: updated.clientName,
        startedAtIso: updated.startedAtIso,
        chemicalEndsAtIso: updated.chemicalEndsAtIso,
      }),
      status: 'pending',
      createdAtIso: nowIso,
      attempts: 0,
    });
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
  return targetDb.transaction(
    'rw',
    [targetDb.chairs, targetDb.branches, targetDb.tickets, targetDb.bookings, targetDb.customerProfiles, targetDb.outbox, targetDb.auditEvents],
    async () => {
      const chair = await targetDb.chairs.get(chairId);
      if (!chair || (chair.status !== 'serving' && chair.status !== 'chemical_processing')) {
        throw new Error('CHAIR_NOT_ACTIVE');
      }
      if (!canAccessBranch(session, chair.branchId)) throw new Error('FORBIDDEN_BRANCH');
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
        crmNote: chair.crmNote || '',
        beforePhotoUrl: chair.beforePhotoUrl ?? null,
        afterPhotoUrl: chair.afterPhotoUrl ?? null,
      };

      await targetDb.tickets.add(ticket);
      const cleanPhone = (chair.clientPhone ?? '').replace(/[\s.-]/g, '');
      if (cleanPhone.length >= 8 && (chair.crmNote || chair.beforePhotoUrl || chair.afterPhotoUrl)) {
        const prev = await targetDb.customerProfiles.get(cleanPhone);
        await targetDb.customerProfiles.put({
          phone: cleanPhone,
          fullName: chair.clientName ?? prev?.fullName ?? '',
          lastBranchId: branch.id,
          crmNote: chair.crmNote || prev?.crmNote || '',
          lastBeforePhotoUrl: chair.beforePhotoUrl ?? prev?.lastBeforePhotoUrl ?? null,
          lastAfterPhotoUrl: chair.afterPhotoUrl ?? prev?.lastAfterPhotoUrl ?? null,
          visitsCount: prev?.visitsCount ?? 0,
          totalSpentVnd: prev?.totalSpentVnd ?? 0,
          updatedAtIso: nowIso,
        });
      }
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
      await targetDb.outbox.add({
        id: generateUniqueId('out'),
        idempotencyKey: `chr_free_${chair.id}_${Date.now()}`,
        branchId: branch.id,
        endpoint: '/api/v1/pos/chairs',
        payloadJson: JSON.stringify({
          id: chair.id,
          branchId: branch.id,
          chairNumber: chair.chairNumber,
          status: 'available',
          stylistId: chair.stylistId,
          clientName: null,
          startedAtIso: null,
          chemicalEndsAtIso: null,
        }),
        status: 'pending',
        createdAtIso: nowIso,
        attempts: 0,
      });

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
        beforePhotoUrl: null,
        afterPhotoUrl: null,
        items: [],
        tipAmount: 0,
      });

      if (chair.bookingId) {
        const bk = await targetDb.bookings.get(chair.bookingId);
        if (bk) await targetDb.bookings.update(bk.id, { status: 'completed', revision: bk.revision + 1 });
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
    }
  );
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
  if (!canSettleCashier(session)) throw new Error('FORBIDDEN_ROLE');
  return targetDb.transaction(
    'rw',
    [targetDb.tickets, targetDb.staff, targetDb.commissions, targetDb.inventory, targetDb.customerProfiles, targetDb.outbox, targetDb.auditEvents],
    async () => {
      const ticket = await targetDb.tickets.get(input.ticketId);
      if (!ticket) throw new Error('TICKET_NOT_FOUND');
      if (!canAccessBranch(session, ticket.branchId)) throw new Error('FORBIDDEN_BRANCH');
      if (ticket.status === 'paid') return ticket;
      if (ticket.status === 'voided' || ticket.status === 'refunded') throw new Error('TICKET_CLOSED');

      if (input.isOffline && (input.paymentMethod === 'vietqr' || (input.transferPart ?? 0) > 0)) {
        throw new Error('OFFLINE_VIETQR_CONFIRM_BLOCKED');
      }

      const addedDiscount = Math.max(0, Math.floor(input.extraDiscount ?? 0));
      const nextDiscount = Math.min(ticket.subtotal, ticket.discountAmount + addedDiscount);
      const finalTotal = Math.max(0, ticket.subtotal - nextDiscount) + ticket.tipAmount;

      let cashPart = 0;
      let transferPart = 0;
      let cardPart = 0;
      if (input.paymentMethod === 'cash') cashPart = finalTotal;
      else if (input.paymentMethod === 'vietqr') transferPart = finalTotal;
      else if (input.paymentMethod === 'card') cardPart = finalTotal;
      else {
        cashPart = Math.max(0, Math.floor(input.cashPart ?? 0));
        transferPart = Math.max(0, Math.floor(input.transferPart ?? 0));
        cardPart = Math.max(0, Math.floor(input.cardPart ?? 0));
        if (cashPart + transferPart + cardPart !== finalTotal) throw new Error('SPLIT_AMOUNT_MISMATCH');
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

      // Update local Customer CRM & Loyalty counter atomically with settlement
      const cleanPaidPhone = updated.customerPhone.replace(/[\s.-]/g, '');
      if (cleanPaidPhone.length >= 8) {
        const prev = await targetDb.customerProfiles.get(cleanPaidPhone);
        await targetDb.customerProfiles.put({
          phone: cleanPaidPhone,
          fullName: updated.customerName || prev?.fullName || '',
          lastBranchId: updated.branchId,
          crmNote: updated.crmNote || prev?.crmNote || '',
          lastBeforePhotoUrl: updated.beforePhotoUrl ?? prev?.lastBeforePhotoUrl ?? null,
          lastAfterPhotoUrl: updated.afterPhotoUrl ?? prev?.lastAfterPhotoUrl ?? null,
          visitsCount: (prev?.visitsCount ?? 0) + 1,
          totalSpentVnd: (prev?.totalSpentVnd ?? 0) + updated.totalAmount,
          updatedAtIso: nowIso,
        });
      }

      // Atomic retail stock deduction
      for (const it of updated.items) {
        if (it.category === 'retail') {
          const stock = await targetDb.inventory
            .where('[branchId+serviceId]')
            .equals([updated.branchId, it.serviceId])
            .first();
          if (stock) {
            await targetDb.inventory.update(stock.id, {
              qtyOnHand: Math.max(0, stock.qtyOnHand - it.qty),
              updatedAtIso: nowIso,
            });
          }
        }
      }

      const allStaff = await targetDb.staff.toArray();
      const commRecords = computeTicketCommissions(updated, allStaff, 1);
      if (commRecords.length > 0) await targetDb.commissions.bulkAdd(commRecords);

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

export async function openCashShiftAtomic(
  branchId: string,
  openingCashVnd: number,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<CashShift> {
  if (!canSettleCashier(session)) throw new Error('FORBIDDEN_ROLE');
  if (!canAccessBranch(session, branchId)) throw new Error('FORBIDDEN_BRANCH');
  if (!Number.isInteger(openingCashVnd) || openingCashVnd < 0) throw new Error('INVALID_OPENING_CASH');

  return targetDb.transaction('rw', [targetDb.shifts, targetDb.auditEvents], async () => {
    const existing = await targetDb.shifts
      .where('branchId')
      .equals(branchId)
      .filter((s) => s.status === 'open')
      .first();
    if (existing) throw new Error('SHIFT_ALREADY_OPEN');

    const nowIso = new Date().toISOString();
    const shift: CashShift = {
      id: generateUniqueId('shf'),
      branchId,
      businessDate: getVnBusinessDate(),
      openedByStaffId: session.staffId,
      openedAtIso: nowIso,
      openingCashVnd,
      closedByStaffId: null,
      closedAtIso: null,
      expectedCashVnd: openingCashVnd,
      countedCashVnd: null,
      varianceVnd: null,
      note: '',
      status: 'open',
    };
    await targetDb.shifts.add(shift);
    await targetDb.auditEvents.add({
      id: generateUniqueId('aud'),
      branchId,
      actorStaffId: session.staffId,
      actorRole: session.role,
      action: 'CASH_SHIFT_OPENED',
      entityType: 'shift',
      entityId: shift.id,
      summary: `Mở ca két tiền mặt đầu ca: ${openingCashVnd.toLocaleString('vi-VN')} ₫`,
      createdAtIso: nowIso,
    });
    return shift;
  });
}

export async function closeCashShiftAtomic(
  shiftId: string,
  countedCashVnd: number,
  note: string,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<CashShift> {
  if (!canSettleCashier(session)) throw new Error('FORBIDDEN_ROLE');
  if (!Number.isInteger(countedCashVnd) || countedCashVnd < 0) throw new Error('INVALID_COUNTED_CASH');

  return targetDb.transaction('rw', [targetDb.shifts, targetDb.tickets, targetDb.auditEvents], async () => {
    const shift = await targetDb.shifts.get(shiftId);
    if (!shift || shift.status !== 'open') throw new Error('OPEN_SHIFT_NOT_FOUND');
    if (!canAccessBranch(session, shift.branchId)) throw new Error('FORBIDDEN_BRANCH');

    const paidCash = await targetDb.tickets
      .where('branchId')
      .equals(shift.branchId)
      .filter((tk) => tk.status === 'paid' && Boolean(tk.paidAtIso) && tk.paidAtIso! >= shift.openedAtIso)
      .toArray();
    const cashSum = paidCash.reduce((s, tk) => s + tk.cashPart, 0);
    const expectedCashVnd = shift.openingCashVnd + cashSum;
    const varianceVnd = countedCashVnd - expectedCashVnd;
    const nowIso = new Date().toISOString();

    const closed: CashShift = {
      ...shift,
      closedByStaffId: session.staffId,
      closedAtIso: nowIso,
      expectedCashVnd,
      countedCashVnd,
      varianceVnd,
      note: note.trim().slice(0, 240),
      status: 'closed',
    };
    await targetDb.shifts.put(closed);
    await targetDb.auditEvents.add({
      id: generateUniqueId('aud'),
      branchId: shift.branchId,
      actorStaffId: session.staffId,
      actorRole: session.role,
      action: 'CASH_SHIFT_CLOSED',
      entityType: 'shift',
      entityId: shift.id,
      summary: `Chốt ca két tiền: Thực kiểm ${countedCashVnd.toLocaleString('vi-VN')} ₫ / Kỳ vọng ${expectedCashVnd.toLocaleString('vi-VN')} ₫ (Chênh ${varianceVnd.toLocaleString('vi-VN')} ₫)`,
      createdAtIso: nowIso,
    });
    return closed;
  });
}

export async function restockInventoryItem(
  inventoryId: string,
  addQty: number,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<void> {
  if (!canSettleCashier(session)) throw new Error('FORBIDDEN_ROLE');
  if (!Number.isInteger(addQty) || addQty === 0) throw new Error('INVALID_QTY');
  const item = await targetDb.inventory.get(inventoryId);
  if (!item) throw new Error('INVENTORY_NOT_FOUND');
  if (!canAccessBranch(session, item.branchId)) throw new Error('FORBIDDEN_BRANCH');
  const nowIso = new Date().toISOString();
  const nextQty = Math.max(0, item.qtyOnHand + addQty);
  await targetDb.inventory.update(item.id, { qtyOnHand: nextQty, updatedAtIso: nowIso });
  await targetDb.outbox.add({
    id: generateUniqueId('out'),
    idempotencyKey: `inv_${item.id}_${Date.now()}`,
    branchId: item.branchId,
    endpoint: '/api/v1/pos/inventory',
    payloadJson: JSON.stringify({ serviceId: item.serviceId, deltaQty: addQty }),
    status: 'pending',
    createdAtIso: nowIso,
    attempts: 0,
  });
  await targetDb.auditEvents.add({
    id: generateUniqueId('aud'),
    branchId: item.branchId,
    actorStaffId: session.staffId,
    actorRole: session.role,
    action: 'INVENTORY_ADJUSTED',
    entityType: 'inventory',
    entityId: item.id,
    summary: `${item.skuName}: ${item.qtyOnHand} -> ${nextQty} (${addQty > 0 ? `+${addQty}` : addQty})`,
    createdAtIso: nowIso,
  });
}
