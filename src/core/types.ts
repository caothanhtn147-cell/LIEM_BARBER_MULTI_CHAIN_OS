import { z } from 'zod';

export type Locale = 'vi' | 'en';
export type SurfaceRoute = 'book' | 'pos' | 'hq' | 'queue';

export const StaffRoleSchema = z.enum([
  'super_admin',
  'boss',
  'store_manager',
  'stylist',
  'color_perm_master',
  'cashier',
  'security',
]);
export type StaffRole = z.infer<typeof StaffRoleSchema>;

export const CityKeySchema = z.enum(['hcm', 'hanoi', 'bienhoa']);
export type CityKey = z.infer<typeof CityKeySchema>;

export const TaxpayerEntitySchema = z.object({
  id: z.string().min(1),
  legalName: z.string().min(1),
  taxCode: z.string().min(10),
  eInvoiceProvider: z.enum(['misa_meinvoice', 'viettel_sinvoice', 'vnpt_einvoice', 'sandbox']),
  eInvoiceSerial: z.string().min(1),
  bankBin: z.string().length(6),
  bankShortName: z.string().min(2),
  bankAccountNumber: z.string().min(6),
  bankAccountName: z.string().min(2),
  status: z.enum(['active', 'pending_kyc']),
});
export type TaxpayerEntity = z.infer<typeof TaxpayerEntitySchema>;

export const BranchSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(2),
  city: CityKeySchema,
  cityName: z.string().min(1),
  name: z.string().min(1),
  shortName: z.string().min(1),
  address: z.string().min(1),
  phone: z.string().min(8),
  googleMapUrl: z.string().url().refine(
    (u) => u.startsWith('https://maps.google.com/') || u.startsWith('https://www.google.com/maps/'),
    'Only trusted Google Maps HTTPS URLs allowed'
  ),
  chairsCount: z.number().int().min(1).max(30),
  targetDailyRevenue: z.number().int().nonnegative(),
  openingHours: z.string().min(5),
  status: z.enum(['open', 'maintenance']),
  taxpayerId: z.string().min(1),
});
export type Branch = z.infer<typeof BranchSchema>;

export const StaffAccountSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: StaffRoleSchema,
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  branchId: z.string().min(1), // 'all' for boss/super_admin
  pinSalt: z.string().min(8),
  pinHash: z.string().min(32), // PBKDF2-SHA256 hex
  chairNumber: z.number().int().positive().nullable().optional(),
  baseSalary: z.number().int().nonnegative(),
  commissionCutPct: z.number().min(0).max(100),
  commissionChemicalPct: z.number().min(0).max(100),
  commissionProductPct: z.number().min(0).max(100),
  active: z.boolean(),
});
export type StaffAccount = z.infer<typeof StaffAccountSchema>;

export const ServiceCategorySchema = z.enum(['haircut', 'chemical', 'spa', 'retail', 'warranty']);
export type ServiceCategory = z.infer<typeof ServiceCategorySchema>;

export const ServiceItemSchema = z.object({
  id: z.string().min(1),
  nameVi: z.string().min(1),
  nameEn: z.string().min(1),
  category: ServiceCategorySchema,
  price: z.number().int().nonnegative(), // Explicitly allows 0 VND warranty cuts
  durationMin: z.number().int().min(5).max(300),
  descriptionVi: z.string(),
  descriptionEn: z.string(),
  popular: z.boolean().optional(),
  chemicalProcessMin: z.number().int().nonnegative().optional(),
});
export type ServiceItem = z.infer<typeof ServiceItemSchema>;

export const ChairStatusSchema = z.enum(['available', 'serving', 'chemical_processing', 'cleaning']);
export type ChairStatus = z.infer<typeof ChairStatusSchema>;

export const PosTicketItemSchema = z.object({
  id: z.string().min(1),
  serviceId: z.string().min(1),
  nameVi: z.string().min(1),
  category: ServiceCategorySchema,
  unitPrice: z.number().int().nonnegative(),
  qty: z.number().int().positive(),
  performerStaffId: z.string().min(1),
  assistantStaffId: z.string().nullable().optional(),
});
export type PosTicketItem = z.infer<typeof PosTicketItemSchema>;

export const ChairStateSchema = z.object({
  id: z.string().min(1),
  branchId: z.string().min(1),
  chairNumber: z.number().int().positive(),
  status: ChairStatusSchema,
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
  items: z.array(PosTicketItemSchema),
  tipAmount: z.number().int().nonnegative(),
});
export type ChairState = z.infer<typeof ChairStateSchema>;

export const BookingStatusSchema = z.enum([
  'confirmed',
  'checked_in',
  'in_service',
  'completed',
  'cancelled',
  'no_show',
]);
export type BookingStatus = z.infer<typeof BookingStatusSchema>;

export const BookingSchema = z.object({
  id: z.string().min(1),
  bookingCode: z.string().min(4),
  branchId: z.string().min(1),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // Asia/Ho_Chi_Minh YYYY-MM-DD
  slotTime: z.string().regex(/^\d{2}:\d{2}$/),
  serviceId: z.string().min(1),
  serviceNameVi: z.string().min(1),
  servicePrice: z.number().int().nonnegative(),
  preferredStylistId: z.string().nullable(),
  customerName: z.string().min(1),
  customerPhone: z.string().min(9).max(15),
  note: z.string(),
  voucherCode: z.string().nullable(),
  discountAmount: z.number().int().nonnegative(),
  consentServiceProfile: z.boolean(),
  consentPublicGallery: z.boolean(),
  status: BookingStatusSchema,
  source: z.enum(['web_booking', 'walk_in', 'zalo_oa']),
  createdAtIso: z.string(),
  revision: z.number().int().positive(),
});
export type Booking = z.infer<typeof BookingSchema>;

export const TicketStatusSchema = z.enum([
  'checkout_pending',
  'payment_pending',
  'paid',
  'voided',
  'refunded',
]);
export type TicketStatus = z.infer<typeof TicketStatusSchema>;

export const PaymentMethodSchema = z.enum(['cash', 'vietqr', 'card', 'split']);
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export const PosTicketSchema = z.object({
  id: z.string().min(1),
  receiptCode: z.string().min(6),
  branchId: z.string().min(1),
  taxpayerId: z.string().min(1),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  chairNumber: z.number().int().positive().nullable(),
  bookingId: z.string().nullable(),
  primaryStylistId: z.string().min(1),
  customerName: z.string().min(1),
  customerPhone: z.string(),
  items: z.array(PosTicketItemSchema).min(1),
  subtotal: z.number().int().nonnegative(),
  discountAmount: z.number().int().nonnegative(),
  voucherCode: z.string().nullable(),
  tipAmount: z.number().int().nonnegative(),
  totalAmount: z.number().int().nonnegative(),
  status: TicketStatusSchema,
  paymentMethod: PaymentMethodSchema.nullable(),
  cashPart: z.number().int().nonnegative(),
  transferPart: z.number().int().nonnegative(),
  cardPart: z.number().int().nonnegative(),
  idempotencyKey: z.string().min(8),
  eInvoiceStatus: z.enum(['not_required', 'queued', 'issued', 'failed']),
  eInvoiceCode: z.string().nullable(),
  createdAtIso: z.string(),
  paidAtIso: z.string().nullable(),
  paidByStaffId: z.string().nullable(),
  reprintCount: z.number().int().nonnegative(),
  revision: z.number().int().positive(),
});
export type PosTicket = z.infer<typeof PosTicketSchema>;

export const CommissionRecordSchema = z.object({
  id: z.string().min(1),
  ticketId: z.string().min(1),
  branchId: z.string().min(1),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  staffId: z.string().min(1),
  category: ServiceCategorySchema,
  grossAmount: z.number().int().nonnegative(),
  ratePct: z.number().min(0).max(100),
  commissionAmount: z.number().int(), // Can be negative on refund reversal
  tipShareAmount: z.number().int(),
  createdAtIso: z.string(),
});
export type CommissionRecord = z.infer<typeof CommissionRecordSchema>;

export const AuditEventSchema = z.object({
  id: z.string().min(1),
  branchId: z.string().min(1),
  actorStaffId: z.string().nullable(),
  actorRole: z.string().min(1),
  action: z.string().min(1),
  entityType: z.string().min(1),
  entityId: z.string().min(1),
  summary: z.string().min(1),
  createdAtIso: z.string(),
});
export type AuditEvent = z.infer<typeof AuditEventSchema>;

export const OutboxMutationSchema = z.object({
  id: z.string().min(1),
  idempotencyKey: z.string().min(8),
  branchId: z.string().min(1),
  endpoint: z.string().min(1),
  payloadJson: z.string(),
  status: z.enum(['pending', 'synced', 'conflict']),
  createdAtIso: z.string(),
  attempts: z.number().int().nonnegative(),
});
export type OutboxMutation = z.infer<typeof OutboxMutationSchema>;

export const AuthSessionSchema = z.object({
  staffId: z.string().min(1),
  name: z.string().min(1),
  role: StaffRoleSchema,
  branchId: z.string().min(1),
  issuedAt: z.number().int(),
  expiresAt: z.number().int(),
  signature: z.string().min(32),
});
export type AuthSession = z.infer<typeof AuthSessionSchema>;

export const BackupPayloadV6Schema = z.object({
  schemaVersion: z.literal(6),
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
});
export type BackupPayloadV6 = z.infer<typeof BackupPayloadV6Schema>;

export const BackupEnvelopeV6Schema = z.object({
  format: z.literal('LIEM_BARBER_OS_BACKUP_V6'),
  hmacSha256: z.string().length(64),
  payload: BackupPayloadV6Schema,
});
export type BackupEnvelopeV6 = z.infer<typeof BackupEnvelopeV6Schema>;
