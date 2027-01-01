import {
  Announcement,
  ArtShowcaseItem,
  AuthSession,
  BackupEnvelopeV6,
  BackupEnvelopeV6Schema,
  BackupPayloadV6,
  Branch,
  CityKey,
  FeedbackItem,
  HallOfFameState,
  ModuleSettings,
  StaffAccount,
  StaffRole,
} from './types';
import { LiemBarberV6DB, db } from './dbSchema';
import { canAccessSurface, computeHmacSha256, derivePinHash, timingSafeEqualHex } from './auth';
import { pushHqOperation } from './cloudSync';
import { BRANCH_AMENITIES_DEFAULT } from './seedData';
import { generateUniqueId } from './time';

const BACKUP_KDF_SALT = 'LIEM_BARBER_OS_V6_BACKUP_KDF_SALT';

export async function deriveBackupHmacKey(passphrase: string): Promise<string> {
  return derivePinHash(passphrase, BACKUP_KDF_SALT);
}

export async function addBranchTransactional(
  input: {
    code: string;
    city: CityKey;
    name: string;
    shortName: string;
    address: string;
    phone: string;
    chairsCount: number;
    targetDailyRevenue: number;
  },
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<Branch> {
  if (!canAccessSurface(session, 'hq')) throw new Error('FORBIDDEN_ROLE');
  const code = input.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const chairsCount = Math.min(20, Math.max(1, Math.floor(input.chairsCount)));
  if (!code || !input.name.trim() || !input.address.trim()) throw new Error('INVALID_BRANCH_PAYLOAD');

  const id = generateUniqueId('b');
  const cityName = input.city === 'hanoi' ? 'Hà Nội' : input.city === 'bienhoa' ? 'Biên Hòa — Đồng Nai' : 'TP. Hồ Chí Minh';
  const branch: Branch = {
    id,
    code,
    city: input.city,
    cityName,
    name: input.name.trim(),
    shortName: input.shortName.trim() || input.name.trim(),
    address: input.address.trim(),
    phone: input.phone.trim() || '0986 871 271',
    googleMapUrl: `https://maps.google.com/?q=${encodeURIComponent(input.address.trim())}`,
    chairsCount,
    targetDailyRevenue: Math.max(0, Math.floor(input.targetDailyRevenue)),
    openingHours: '08:30 - 20:30',
    status: 'open',
    taxpayerId: 'tp_hcm_central',
    amenities: BRANCH_AMENITIES_DEFAULT,
  };

  await targetDb.transaction('rw', [targetDb.branches, targetDb.chairs, targetDb.inventory, targetDb.auditEvents], async () => {
    await targetDb.branches.add(branch);
    for (let n = 1; n <= chairsCount; n += 1) {
      await targetDb.chairs.add({
        id: `${branch.id}_c${n}`,
        branchId: branch.id,
        chairNumber: n,
        status: 'available',
        stylistId: null,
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
    const nowIso = new Date().toISOString();
    await targetDb.inventory.bulkAdd([
      { id: `${branch.id}_pomade`, branchId: branch.id, serviceId: 'ret_pomade_suavecito', skuName: 'Pomade Suavecito Firme Hold', qtyOnHand: 18, lowStockThreshold: 5, updatedAtIso: nowIso },
      { id: `${branch.id}_tonic`, branchId: branch.id, serviceId: 'ret_tonic_clubman', skuName: 'Tonic Pinaud Clubman', qtyOnHand: 15, lowStockThreshold: 5, updatedAtIso: nowIso },
    ]);
    await targetDb.auditEvents.add({
      id: generateUniqueId('aud'),
      branchId: branch.id,
      actorStaffId: session.staffId,
      actorRole: session.role,
      action: 'BRANCH_CREATED',
      entityType: 'branch',
      entityId: branch.id,
      summary: `Thêm chi nhánh mới ${branch.code} — ${branch.shortName} (${chairsCount} ghế).`,
      createdAtIso: nowIso,
    });
  });

  void pushHqOperation('/api/v1/hq/branches', {
    id: branch.id,
    code: branch.code,
    city: branch.city,
    name: branch.name,
    shortName: branch.shortName,
    address: branch.address,
    phone: branch.phone,
    chairsCount: branch.chairsCount,
    targetDailyRevenue: branch.targetDailyRevenue,
  });

  return branch;
}

export async function addStaffAccountTransactional(
  input: {
    name: string;
    role: StaffRole;
    titleVi: string;
    branchId: string;
    pin: string;
    baseSalary: number;
    commissionCutPct: number;
    commissionChemicalPct: number;
    commissionProductPct: number;
  },
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<StaffAccount> {
  if (!canAccessSurface(session, 'hq')) throw new Error('FORBIDDEN_ROLE');
  if (!input.name.trim() || !/^\d{4,8}$/.test(input.pin.trim())) throw new Error('INVALID_STAFF_OR_PIN');

  const id = generateUniqueId('u');
  const pinSalt = `lb_s_${id}_v7`;
  const pinHash = await derivePinHash(input.pin.trim(), pinSalt);
  const staff: StaffAccount = {
    id,
    name: input.name.trim(),
    role: input.role,
    titleVi: input.titleVi.trim() || 'Barber Chuyên Nghiệp',
    titleEn: input.titleVi.trim() || 'Barber Specialist',
    branchId: input.branchId,
    pinSalt,
    pinHash,
    chairNumber: null,
    baseSalary: Math.max(0, Math.floor(input.baseSalary)),
    commissionCutPct: Math.min(100, Math.max(0, input.commissionCutPct)),
    commissionChemicalPct: Math.min(100, Math.max(0, input.commissionChemicalPct)),
    commissionProductPct: Math.min(100, Math.max(0, input.commissionProductPct)),
    active: true,
  };
  await targetDb.staff.add(staff);
  await targetDb.auditEvents.add({
    id: generateUniqueId('aud'),
    branchId: staff.branchId,
    actorStaffId: session.staffId,
    actorRole: session.role,
    action: 'STAFF_CREATED',
    entityType: 'staff',
    entityId: staff.id,
    summary: `Thêm nhân sự ${staff.name} (${staff.role}) — mã PIN đã băm PBKDF2.`,
    createdAtIso: new Date().toISOString(),
  });
  void pushHqOperation('/api/v1/hq/staff', {
    id: staff.id,
    name: staff.name,
    role: staff.role,
    titleVi: staff.titleVi,
    titleEn: staff.titleEn,
    branchId: staff.branchId,
    pin: input.pin.trim(),
    pinSalt: staff.pinSalt,
    baseSalary: staff.baseSalary,
    commissionCutPct: staff.commissionCutPct,
    commissionChemicalPct: staff.commissionChemicalPct,
    commissionProductPct: staff.commissionProductPct,
  });
  return staff;
}

export async function toggleStaffActive(staffId: string, session: AuthSession, targetDb: LiemBarberV6DB = db): Promise<void> {
  if (!canAccessSurface(session, 'hq')) throw new Error('FORBIDDEN_ROLE');
  if (staffId === session.staffId) throw new Error('CANNOT_DISABLE_SELF');
  const st = await targetDb.staff.get(staffId);
  if (!st) return;
  const nextActive = !st.active;
  await targetDb.staff.update(staffId, { active: nextActive });
  void pushHqOperation('/api/v1/hq/staff/toggle', { staffId, active: nextActive });
}

export async function publishAnnouncement(
  title: string,
  content: string,
  isImportant: boolean,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<Announcement> {
  if (!canAccessSurface(session, 'hq')) throw new Error('FORBIDDEN_ROLE');
  const ann: Announcement = {
    id: generateUniqueId('ann'),
    authorName: session.name,
    title: title.trim(),
    content: content.trim(),
    isImportant,
    createdAtIso: new Date().toISOString(),
  };
  await targetDb.announcements.add(ann);
  void pushHqOperation('/api/v1/hq/announcements', {
    id: ann.id,
    authorName: ann.authorName,
    title: ann.title,
    content: ann.content,
    isImportant: ann.isImportant,
    createdAtIso: ann.createdAtIso,
  });
  return ann;
}

export async function submitFeedbackLocal(
  input: { branchId: string; category: string; authorName: string; authorRole: string; title: string; content: string },
  targetDb: LiemBarberV6DB = db
): Promise<FeedbackItem> {
  const fb: FeedbackItem = {
    id: generateUniqueId('fb'),
    branchId: input.branchId || 'all',
    category: input.category.trim() || 'Góp ý dịch vụ',
    authorName: input.authorName.trim() || 'Khách hàng',
    authorRole: input.authorRole || 'customer',
    title: input.title.trim(),
    content: input.content.trim(),
    status: 'open',
    createdAtIso: new Date().toISOString(),
  };
  await targetDb.feedbacks.add(fb);
  return fb;
}

export async function resolveFeedbackItem(id: string, session: AuthSession, targetDb: LiemBarberV6DB = db): Promise<void> {
  if (!canAccessSurface(session, 'hq')) throw new Error('FORBIDDEN_ROLE');
  await targetDb.feedbacks.update(id, { status: 'resolved' });
  void pushHqOperation('/api/v1/hq/feedback/resolve', { id });
}

export async function addArtShowcaseItem(
  item: Omit<ArtShowcaseItem, 'id'>,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<ArtShowcaseItem> {
  if (!canAccessSurface(session, 'hq')) throw new Error('FORBIDDEN_ROLE');
  const full: ArtShowcaseItem = { ...item, id: generateUniqueId('art') };
  await targetDb.artShowcase.add(full);
  void pushHqOperation('/api/v1/hq/art', full as unknown as Record<string, unknown>);
  return full;
}

export async function deleteArtShowcaseItem(id: string, session: AuthSession, targetDb: LiemBarberV6DB = db): Promise<void> {
  if (!canAccessSurface(session, 'hq')) throw new Error('FORBIDDEN_ROLE');
  await targetDb.artShowcase.delete(id);
  void pushHqOperation('/api/v1/hq/art/delete', { id });
}

export async function saveModuleSettings(settings: ModuleSettings, session: AuthSession, targetDb: LiemBarberV6DB = db): Promise<void> {
  if (!canAccessSurface(session, 'hq')) throw new Error('FORBIDDEN_ROLE');
  await targetDb.appConfig.put({ key: 'module_settings', valueJson: JSON.stringify(settings) });
  void pushHqOperation('/api/v1/hq/config', { key: 'module_settings', value: settings });
}

export async function saveHallOfFame(hof: HallOfFameState, session: AuthSession, targetDb: LiemBarberV6DB = db): Promise<void> {
  if (!canAccessSurface(session, 'hq')) throw new Error('FORBIDDEN_ROLE');
  await targetDb.appConfig.put({ key: 'hall_of_fame', valueJson: JSON.stringify(hof) });
  void pushHqOperation('/api/v1/hq/config', { key: 'hall_of_fame', value: hof });
}

export async function exportSignedBackup(passphrase: string, targetDb: LiemBarberV6DB = db): Promise<BackupEnvelopeV6> {
  if (!passphrase || passphrase.length < 6) throw new Error('BACKUP_PASSPHRASE_TOO_SHORT');
  const payload: BackupPayloadV6 = {
    schemaVersion: 7,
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
    shifts: await targetDb.shifts.toArray(),
    inventory: await targetDb.inventory.toArray(),
    announcements: await targetDb.announcements.toArray(),
    feedbacks: await targetDb.feedbacks.toArray(),
    artShowcase: await targetDb.artShowcase.toArray(),
  };
  const kdfKey = await deriveBackupHmacKey(passphrase);
  const hmacSha256 = await computeHmacSha256(JSON.stringify(payload), kdfKey);
  return { format: 'LIEM_BARBER_OS_BACKUP_V6', hmacSha256, payload };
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

export async function verifyBackupEnvelope(rawJson: string, passphrase: string): Promise<RestoreDryRunReport> {
  try {
    const parsed = BackupEnvelopeV6Schema.safeParse(JSON.parse(rawJson));
    if (!parsed.success) return { valid: false, error: 'SCHEMA_INVALID: ' + parsed.error.issues[0]?.message };
    const env = parsed.data;
    const kdfKey = await deriveBackupHmacKey(passphrase);
    const expectedHmac = await computeHmacSha256(JSON.stringify(env.payload), kdfKey);
    if (!timingSafeEqualHex(env.hmacSha256, expectedHmac)) return { valid: false, error: 'HMAC_SIGNATURE_MISMATCH' };

    const taxpayerIds = new Set(env.payload.taxpayers.map((tp) => tp.id));
    const branchIds = new Set(env.payload.branches.map((b) => b.id));
    const ticketIds = new Set(env.payload.tickets.map((tk) => tk.id));
    if (env.payload.branches.some((b) => !taxpayerIds.has(b.taxpayerId))) return { valid: false, error: 'FK_VIOLATION: branch.taxpayerId missing in taxpayers' };
    if (env.payload.chairs.some((c) => !branchIds.has(c.branchId))) return { valid: false, error: 'FK_VIOLATION: chair.branchId missing in branches' };
    if (env.payload.bookings.some((b) => !branchIds.has(b.branchId))) return { valid: false, error: 'FK_VIOLATION: booking.branchId missing in branches' };
    if (env.payload.tickets.some((tk) => !branchIds.has(tk.branchId) || !taxpayerIds.has(tk.taxpayerId))) return { valid: false, error: 'FK_VIOLATION: ticket branchId/taxpayerId invalid' };
    if (env.payload.commissions.some((cm) => !ticketIds.has(cm.ticketId) || !branchIds.has(cm.branchId))) return { valid: false, error: 'FK_VIOLATION: commission ticketId/branchId invalid' };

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

export async function restoreVerifiedBackupAtomic(
  rawJson: string,
  passphrase: string,
  session: AuthSession,
  targetDb: LiemBarberV6DB = db
): Promise<RestoreDryRunReport> {
  if (!canAccessSurface(session, 'hq')) return { valid: false, error: 'FORBIDDEN_ROLE' };
  const check = await verifyBackupEnvelope(rawJson, passphrase);
  if (!check.valid || !check.envelope) return check;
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
      targetDb.shifts,
      targetDb.inventory,
      targetDb.announcements,
      targetDb.feedbacks,
      targetDb.artShowcase,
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
        targetDb.shifts.clear(),
        targetDb.inventory.clear(),
        targetDb.announcements.clear(),
        targetDb.feedbacks.clear(),
        targetDb.artShowcase.clear(),
      ]);

      await targetDb.taxpayers.bulkAdd(data.taxpayers);
      await targetDb.branches.bulkAdd(data.branches);
      await targetDb.staff.bulkAdd(data.staff);
      await targetDb.services.bulkAdd(data.services);
      await targetDb.chairs.bulkAdd(data.chairs);
      await targetDb.bookings.bulkAdd(data.bookings);
      await targetDb.tickets.bulkAdd(data.tickets);
      await targetDb.commissions.bulkAdd(data.commissions);
      if (data.shifts?.length) await targetDb.shifts.bulkAdd(data.shifts);
      if (data.inventory?.length) await targetDb.inventory.bulkAdd(data.inventory);
      if (data.announcements?.length) await targetDb.announcements.bulkAdd(data.announcements);
      if (data.feedbacks?.length) await targetDb.feedbacks.bulkAdd(data.feedbacks);
      if (data.artShowcase?.length) await targetDb.artShowcase.bulkAdd(data.artShowcase);
      await targetDb.auditEvents.bulkAdd([
        ...data.auditEvents,
        {
          id: generateUniqueId('aud'),
          branchId: 'all',
          actorStaffId: session.staffId,
          actorRole: session.role,
          action: 'BACKUP_RESTORED_VERIFIED',
          entityType: 'system',
          entityId: 'v7_restore',
          summary: `Khôi phục toàn vẹn HMAC (${data.branches.length} CN, ${data.tickets.length} hóa đơn, ${data.bookings.length} lịch hẹn).`,
          createdAtIso: new Date().toISOString(),
        },
      ]);
    }
  );
  return check;
}
