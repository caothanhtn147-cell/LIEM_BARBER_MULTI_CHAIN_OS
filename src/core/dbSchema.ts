import { useEffect, useState } from 'react';
import Dexie, { liveQuery, type Table } from 'dexie';
import {
  Announcement,
  ArtShowcaseItem,
  AuditEvent,
  Booking,
  Branch,
  CashShift,
  ChairState,
  CommissionRecord,
  CustomerProfile,
  FeedbackItem,
  InventoryItem,
  OutboxMutation,
  PosTicket,
  ServiceItem,
  StaffAccount,
  TaxpayerEntity,
} from './types';
import {
  DEFAULT_MODULE_SETTINGS,
  SEED_ANNOUNCEMENTS,
  SEED_ART_SHOWCASE,
  SEED_BRANCHES,
  SEED_FEEDBACKS,
  SEED_HALL_OF_FAME,
  SEED_SERVICES,
  SEED_STAFF,
  SEED_TAXPAYERS,
  buildInitialBookings,
  buildInitialChairs,
  buildInitialInventory,
  buildInitialTickets,
} from './seedData';
import { generateUniqueId } from './time';
import { computeTicketCommissions } from './posRepo';

export interface AppConfigEntry {
  key: string;
  valueJson: string;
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
  shifts!: Table<CashShift, string>;
  inventory!: Table<InventoryItem, string>;
  announcements!: Table<Announcement, string>;
  feedbacks!: Table<FeedbackItem, string>;
  artShowcase!: Table<ArtShowcaseItem, string>;
  appConfig!: Table<AppConfigEntry, string>;
  customerProfiles!: Table<CustomerProfile, string>;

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
    this.version(3).stores({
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
      shifts: 'id, branchId, businessDate, status',
      inventory: 'id, branchId, [branchId+serviceId]',
      announcements: 'id, createdAtIso',
      feedbacks: 'id, branchId, status, createdAtIso',
      artShowcase: 'id, category',
      appConfig: 'key',
    });
    this.version(4).stores({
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
      shifts: 'id, branchId, businessDate, status',
      inventory: 'id, branchId, [branchId+serviceId]',
      announcements: 'id, createdAtIso',
      feedbacks: 'id, branchId, status, createdAtIso',
      artShowcase: 'id, category',
      appConfig: 'key',
      customerProfiles: 'phone, lastBranchId, updatedAtIso',
    });
  }
}

export const db = new LiemBarberV6DB();

/**
 * Zero-dependency reactive Dexie hook powered by native Dexie v4 `liveQuery`.
 */
export function useDexieQuery<T>(querier: () => Promise<T>, deps: readonly unknown[], fallback: T): T {
  const [value, setValue] = useState<T>(fallback);
  useEffect(() => {
    const sub = liveQuery(querier).subscribe({
      next: (res) => setValue(res),
      error: () => undefined,
    });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(targetDb: LiemBarberV6DB = db): Promise<void> {
  if (targetDb === db && seedPromise) return seedPromise;
  const run = async () => {
    const existingBranches = await targetDb.branches.count();

    if (existingBranches === 0) {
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
          targetDb.inventory,
          targetDb.announcements,
          targetDb.feedbacks,
          targetDb.artShowcase,
          targetDb.appConfig,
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
          if (seedTickets[0]) {
            await targetDb.commissions.bulkAdd(computeTicketCommissions(seedTickets[0], SEED_STAFF));
          }
          await targetDb.inventory.bulkAdd(buildInitialInventory(SEED_BRANCHES));
          await targetDb.announcements.bulkAdd(SEED_ANNOUNCEMENTS);
          await targetDb.feedbacks.bulkAdd(SEED_FEEDBACKS);
          await targetDb.artShowcase.bulkAdd(SEED_ART_SHOWCASE);
          await targetDb.appConfig.bulkPut([
            { key: 'module_settings', valueJson: JSON.stringify(DEFAULT_MODULE_SETTINGS) },
            { key: 'hall_of_fame', valueJson: JSON.stringify(SEED_HALL_OF_FAME) },
          ]);
          await targetDb.auditEvents.add({
            id: generateUniqueId('aud'),
            branchId: 'all',
            actorStaffId: null,
            actorRole: 'system',
            action: 'SYSTEM_BOOTSTRAP_V7',
            entityType: 'system',
            entityId: 'v7_enterprise',
            summary: `Khởi tạo LIEM BARBER OS V7.0 (${SEED_BRANCHES.length} chi nhánh, 96 ghế thật, 1 STK gốc MB Bank 0986871271).`,
            createdAtIso: new Date().toISOString(),
          });
        }
      );
      return;
    }

    // Upgrade path for existing v6 browsers -> clean placeholder bank accounts & hydrate V7 tables
    const hasArt = await targetDb.artShowcase.count();
    if (hasArt === 0) {
      await targetDb.artShowcase.bulkPut(SEED_ART_SHOWCASE);
    }
    const hasAnn = await targetDb.announcements.count();
    if (hasAnn === 0) {
      await targetDb.announcements.bulkPut(SEED_ANNOUNCEMENTS);
    }
    const hasFb = await targetDb.feedbacks.count();
    if (hasFb === 0) {
      await targetDb.feedbacks.bulkPut(SEED_FEEDBACKS);
    }
    const hasInv = await targetDb.inventory.count();
    if (hasInv === 0) {
      const branches = await targetDb.branches.toArray();
      await targetDb.inventory.bulkPut(buildInitialInventory(branches));
    }
    const hasMod = await targetDb.appConfig.get('module_settings');
    if (!hasMod) {
      await targetDb.appConfig.put({ key: 'module_settings', valueJson: JSON.stringify(DEFAULT_MODULE_SETTINGS) });
    }
    const hasHof = await targetDb.appConfig.get('hall_of_fame');
    if (!hasHof) {
      await targetDb.appConfig.put({ key: 'hall_of_fame', valueJson: JSON.stringify(SEED_HALL_OF_FAME) });
    }
    // Remove legacy placeholder bank accounts if present from v6.0
    const oldSouth = await targetDb.taxpayers.get('tp_hcm_south');
    const oldNorth = await targetDb.taxpayers.get('tp_hanoi_north');
    if (oldSouth || oldNorth) {
      await targetDb.taxpayers.put(SEED_TAXPAYERS[0]);
      await targetDb.taxpayers.bulkDelete(['tp_hcm_south', 'tp_hanoi_north']);
      await targetDb.branches.toCollection().modify({ taxpayerId: 'tp_hcm_central' });
    }
  };

  if (targetDb === db) {
    seedPromise = run();
    return seedPromise;
  }
  return run();
}
