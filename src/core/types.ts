import { z } from 'zod';

export type Locale = 'vi' | 'en';
export type SurfaceRoute = 'book' | 'pos' | 'hq' | 'queue' | 'academy' | 'studio';
export type CityKey = 'hcm' | 'hanoi' | 'bienhoa';

export type ThemeId =
  | 'chicano_gold'
  | 'chicano_founder'
  | 'liem_family'
  | 'chicano_network'
  | 'midnight_titanium'
  | 'burgundy_velvet'
  | 'smoky_sandalwood'
  | 'chicano_bandana';

export type ThemeScaleMode = 'contain' | 'cover';

export type StaffRole =
  | 'super_admin'
  | 'boss'
  | 'store_manager'
  | 'stylist'
  | 'color_perm_master'
  | 'cashier'
  | 'security';

export type ServiceCategory = 'haircut' | 'chemical' | 'spa' | 'retail' | 'warranty';
export type BookingStatus = 'confirmed' | 'checked_in' | 'in_service' | 'completed' | 'cancelled' | 'no_show';
export type ChairStatus = 'available' | 'serving' | 'chemical_processing';
export type TicketStatus = 'checkout_pending' | 'payment_pending' | 'paid' | 'voided' | 'refunded';
export type PaymentMethod = 'cash' | 'vietqr' | 'card' | 'split';

export const SafeExternalUrlSchema = z
  .string()
  .url()
  .refine((u) => {
    try {
      const parsed = new URL(u);
      return (
        parsed.protocol === 'https:' &&
        (parsed.hostname === 'maps.google.com' ||
          parsed.hostname === 'www.google.com' ||
          parsed.hostname === 'maps.app.goo.gl')
      );
    } catch {
      return false;
    }
  }, 'Only trusted Google Maps HTTPS URLs allowed');

export const TaxpayerEntitySchema = z.object({
  id: z.string().min(2),
  legalName: z.string().min(2),
  taxCode: z.string().min(4),
  eInvoiceProvider: z.enum(['misa_meinvoice', 'viettel_sinvoice', 'vnpt_einvoice', 'sandbox']),
  eInvoiceSerial: z.string().min(4),
  bankBin: z.string().regex(/^\d{6}$/),
  bankShortName: z.string().min(2),
  bankAccountNumber: z.string().min(6),
  bankAccountName: z.string().min(2),
  status: z.enum(['active', 'pending_kyc']),
});
export type TaxpayerEntity = z.infer<typeof TaxpayerEntitySchema>;

export const BranchSchema = z.object({
  id: z.string().min(2),
  code: z.string().min(2),
  city: z.enum(['hcm', 'hanoi', 'bienhoa']),
  cityName: z.string().min(2),
  name: z.string().min(2),
  shortName: z.string().min(2),
  address: z.string().min(2),
  phone: z.string().min(8),
  googleMapUrl: SafeExternalUrlSchema,
  chairsCount: z.number().int().min(1).max(30),
  targetDailyRevenue: z.number().int().min(0),
  openingHours: z.string().min(5),
  status: z.enum(['open', 'maintenance']),
  taxpayerId: z.string().min(2),
  amenities: z.array(z.string()).optional(),
});
export type Branch = z.infer<typeof BranchSchema>;

export const StaffAccountSchema = z.object({
  id: z.string().min(2),
  name: z.string().min(2),
  role: z.enum(['super_admin', 'boss', 'store_manager', 'stylist', 'color_perm_master', 'cashier', 'security']),
  titleVi: z.string().min(2),
  titleEn: z.string().min(2),
  branchId: z.string().min(2),
  pinSalt: z.string().min(8),
  pinHash: z.string().regex(/^[a-f0-9]{64}$/),
  chairNumber: z.number().int().min(1).nullable(),
  baseSalary: z.number().int().min(0),
  commissionCutPct: z.number().min(0).max(100),
  commissionChemicalPct: z.number().min(0).max(100),
  commissionProductPct: z.number().min(0).max(100),
  active: z.boolean(),
});
export type StaffAccount = z.infer<typeof StaffAccountSchema>;

export const ServiceItemSchema = z.object({
  id: z.string().min(2),
  nameVi: z.string().min(2),
  nameEn: z.string().min(2),
  category: z.enum(['haircut', 'chemical', 'spa', 'retail', 'warranty']),
  price: z.number().int().min(0),
  durationMin: z.number().int().min(5).max(300),
  chemicalProcessMin: z.number().int().min(0).optional(),
  descriptionVi: z.string(),
  descriptionEn: z.string(),
  popular: z.boolean().optional(),
  lookbookImageUrl: z.string().optional(),
});
export type ServiceItem = z.infer<typeof ServiceItemSchema>;

export const PosTicketItemSchema = z.object({
  id: z.string().min(2),
  serviceId: z.string().min(2),
  nameVi: z.string().min(2),
  category: z.enum(['haircut', 'chemical', 'spa', 'retail', 'warranty']),
  unitPrice: z.number().int().min(0),
  qty: z.number().int().min(1),
  performerStaffId: z.string().min(2),
  assistantStaffId: z.string().nullable(),
});
export type PosTicketItem = z.infer<typeof PosTicketItemSchema>;

export const ChairStateSchema = z.object({
  id: z.string().min(2),
  branchId: z.string().min(2),
  chairNumber: z.number().int().min(1),
  status: z.enum(['available', 'serving', 'chemical_processing']),
  stylistId: z.string().nullable(),
  clientName: z.string().nullable(),
  clientPhone: z.string().nullable(),
  bookingId: z.string().nullable(),
  ticketId: z.string().nullable(),
  startedAtIso: z.string().nullable(),
  chemicalEndsAtIso: z.string().nullable(),
  isVip: z.boolean(),
  isWarranty: z.boolean(),
  crmNote: z.string(),
  beforePhotoUrl: z.string().nullable().optional(),
  afterPhotoUrl: z.string().nullable().optional(),
  items: z.array(PosTicketItemSchema),
  tipAmount: z.number().int().min(0),
});
export type ChairState = z.infer<typeof ChairStateSchema>;

export const BookingSchema = z.object({
  id: z.string().min(2),
  bookingCode: z.string().min(4),
  branchId: z.string().min(2),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slotTime: z.string().regex(/^\d{2}:\d{2}$/),
  serviceId: z.string().min(2),
  serviceNameVi: z.string().min(2),
  servicePrice: z.number().int().min(0),
  preferredStylistId: z.string().nullable(),
  customerName: z.string().min(1),
  customerPhone: z.string().min(8),
  note: z.string(),
  voucherCode: z.string().nullable(),
  discountAmount: z.number().int().min(0),
  consentServiceProfile: z.boolean(),
  consentPublicGallery: z.boolean(),
  status: z.enum(['confirmed', 'checked_in', 'in_service', 'completed', 'cancelled', 'no_show']),
  source: z.enum(['web_booking', 'walk_in', 'zalo_oa']),
  createdAtIso: z.string(),
  revision: z.number().int().min(1),
});
export type Booking = z.infer<typeof BookingSchema>;

export const PosTicketSchema = z.object({
  id: z.string().min(2),
  receiptCode: z.string().min(6),
  branchId: z.string().min(2),
  taxpayerId: z.string().min(2),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  chairNumber: z.number().int().min(1).nullable(),
  bookingId: z.string().nullable(),
  primaryStylistId: z.string().min(2),
  customerName: z.string().min(1),
  customerPhone: z.string(),
  items: z.array(PosTicketItemSchema),
  subtotal: z.number().int().min(0),
  discountAmount: z.number().int().min(0),
  voucherCode: z.string().nullable(),
  tipAmount: z.number().int().min(0),
  totalAmount: z.number().int().min(0),
  status: z.enum(['checkout_pending', 'payment_pending', 'paid', 'voided', 'refunded']),
  paymentMethod: z.enum(['cash', 'vietqr', 'card', 'split']).nullable(),
  cashPart: z.number().int().min(0),
  transferPart: z.number().int().min(0),
  cardPart: z.number().int().min(0),
  idempotencyKey: z.string().min(6),
  eInvoiceStatus: z.enum(['not_required', 'queued', 'issued', 'failed']),
  eInvoiceCode: z.string().nullable(),
  createdAtIso: z.string(),
  paidAtIso: z.string().nullable(),
  paidByStaffId: z.string().nullable(),
  reprintCount: z.number().int().min(0),
  revision: z.number().int().min(1),
  crmNote: z.string().optional(),
  beforePhotoUrl: z.string().nullable().optional(),
  afterPhotoUrl: z.string().nullable().optional(),
});
export type PosTicket = z.infer<typeof PosTicketSchema>;

export const CustomerProfileSchema = z.object({
  phone: z.string().min(8),
  fullName: z.string(),
  lastBranchId: z.string().nullable().optional(),
  crmNote: z.string(),
  lastBeforePhotoUrl: z.string().nullable().optional(),
  lastAfterPhotoUrl: z.string().nullable().optional(),
  visitsCount: z.number().int().min(0),
  totalSpentVnd: z.number().int().min(0),
  updatedAtIso: z.string(),
});
export type CustomerProfile = z.infer<typeof CustomerProfileSchema>;

export const CommissionRecordSchema = z.object({
  id: z.string().min(2),
  ticketId: z.string().min(2),
  branchId: z.string().min(2),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  staffId: z.string().min(2),
  category: z.enum(['haircut', 'chemical', 'spa', 'retail', 'warranty']),
  grossAmount: z.number().int().min(0),
  ratePct: z.number().min(0).max(100),
  commissionAmount: z.number().int(),
  tipShareAmount: z.number().int(),
  createdAtIso: z.string(),
});
export type CommissionRecord = z.infer<typeof CommissionRecordSchema>;

export const AuditEventSchema = z.object({
  id: z.string().min(2),
  branchId: z.string(),
  actorStaffId: z.string().nullable(),
  actorRole: z.string(),
  action: z.string().min(2),
  entityType: z.string(),
  entityId: z.string(),
  summary: z.string(),
  createdAtIso: z.string(),
});
export type AuditEvent = z.infer<typeof AuditEventSchema>;

export const CashShiftSchema = z.object({
  id: z.string().min(2),
  branchId: z.string().min(2),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  openedByStaffId: z.string().min(2),
  openedAtIso: z.string(),
  openingCashVnd: z.number().int().min(0),
  closedByStaffId: z.string().nullable(),
  closedAtIso: z.string().nullable(),
  expectedCashVnd: z.number().int().min(0),
  countedCashVnd: z.number().int().min(0).nullable(),
  varianceVnd: z.number().int().nullable(),
  note: z.string(),
  status: z.enum(['open', 'closed']),
});
export type CashShift = z.infer<typeof CashShiftSchema>;

export const InventoryItemSchema = z.object({
  id: z.string().min(2),
  branchId: z.string().min(2),
  serviceId: z.string().min(2),
  skuName: z.string().min(2),
  qtyOnHand: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0),
  updatedAtIso: z.string(),
});
export type InventoryItem = z.infer<typeof InventoryItemSchema>;

export const AnnouncementSchema = z.object({
  id: z.string().min(2),
  authorName: z.string().min(2),
  title: z.string().min(2),
  content: z.string().min(2),
  isImportant: z.boolean(),
  createdAtIso: z.string(),
});
export type Announcement = z.infer<typeof AnnouncementSchema>;

export const FeedbackItemSchema = z.object({
  id: z.string().min(2),
  branchId: z.string(),
  category: z.string(),
  authorName: z.string(),
  authorRole: z.string(),
  title: z.string().min(2),
  content: z.string().min(2),
  status: z.enum(['open', 'resolved']),
  createdAtIso: z.string(),
});
export type FeedbackItem = z.infer<typeof FeedbackItemSchema>;

export const ArtShowcaseItemSchema = z.object({
  id: z.string().min(2),
  title: z.string().min(2),
  category: z.enum(['haircut', 'memory', 'branch']),
  author: z.string(),
  dateLabel: z.string(),
  imageUrl: z.string().min(1),
  description: z.string(),
  serviceId: z.string().nullable().optional(),
});
export type ArtShowcaseItem = z.infer<typeof ArtShowcaseItemSchema>;

export const ModuleSettingsSchema = z.object({
  enableRadio: z.boolean(),
  enableLivingThemes: z.boolean(),
  enableDailyFortune: z.boolean(),
  enableLookbook: z.boolean(),
  enableHallOfFame: z.boolean(),
  enableVipPerks: z.boolean(),
  enableReviews: z.boolean(),
  enableAcademy: z.boolean(),
  enableCreatorStudio: z.boolean(),
  allowCustomPricing: z.boolean(),
});
export type ModuleSettings = z.infer<typeof ModuleSettingsSchema>;

export interface HallOfFameState {
  mode: 'auto' | 'manual';
  period: string;
  topBranchName: string;
  topBranchNote: string;
  topBarberName: string;
  topBarberBranch: string;
  topBarberNote: string;
  clientChoiceName: string;
  clientChoiceNote: string;
}

export interface OutboxMutation {
  id: string;
  idempotencyKey: string;
  branchId: string;
  endpoint: string;
  payloadJson: string;
  status: 'pending' | 'synced' | 'failed';
  createdAtIso: string;
  attempts: number;
}

export const AuthSessionSchema = z.object({
  staffId: z.string().min(2),
  name: z.string().min(2),
  role: z.enum(['super_admin', 'boss', 'store_manager', 'stylist', 'color_perm_master', 'cashier', 'security']),
  branchId: z.string().min(2),
  issuedAt: z.number().int(),
  expiresAt: z.number().int(),
  signature: z.string().regex(/^[a-f0-9]{64}$/),
});
export type AuthSession = z.infer<typeof AuthSessionSchema>;

export const BackupPayloadV6Schema = z.object({
  schemaVersion: z.union([z.literal(6), z.literal(7)]),
  exportedAtIso: z.string(),
  taxpayers: z.array(TaxpayerEntitySchema),
  branches: z.array(BranchSchema),
  staff: z.array(StaffAccountSchema),
  services: z.array(ServiceItemSchema),
  chairs: z.array(ChairStateSchema),
  bookings: z.array(BookingSchema),
  tickets: z.array(PosTicketSchema),
  commissions: z.array(CommissionRecordSchema),
  auditEvents: z.array(AuditEventSchema),
  shifts: z.array(CashShiftSchema).optional(),
  inventory: z.array(InventoryItemSchema).optional(),
  announcements: z.array(AnnouncementSchema).optional(),
  feedbacks: z.array(FeedbackItemSchema).optional(),
  artShowcase: z.array(ArtShowcaseItemSchema).optional(),
});
export type BackupPayloadV6 = z.infer<typeof BackupPayloadV6Schema>;

export const BackupEnvelopeV6Schema = z.object({
  format: z.literal('LIEM_BARBER_OS_BACKUP_V6'),
  hmacSha256: z.string().regex(/^[a-f0-9]{64}$/),
  payload: BackupPayloadV6Schema,
});
export type BackupEnvelopeV6 = z.infer<typeof BackupEnvelopeV6Schema>;
