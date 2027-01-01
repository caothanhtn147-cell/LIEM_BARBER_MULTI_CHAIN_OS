import {
  Announcement,
  ArtShowcaseItem,
  Booking,
  Branch,
  ChairState,
  FeedbackItem,
  HallOfFameState,
  InventoryItem,
  ModuleSettings,
  PosTicket,
  ServiceItem,
  StaffAccount,
  TaxpayerEntity,
} from './types';
import { getVnBusinessDate } from './time';

export const CANONICAL_ORIGIN = 'https://liembarbershop-os.pages.dev';

export const BRAND_PROFILE = {
  name: 'LIEM BARBER SHOP',
  since: 'SINCE 2015',
  taglineVi: 'Cắt đúng ý khách hàng',
  taglineEn: 'Tailored exactly to every gentleman',
  subTaglineVi: 'Thương hiệu Barber Chicano tiên phong tại Việt Nam — Từ 2015',
  subTaglineEn: 'Vietnam’s pioneering Chicano craft barbershop — Since 2015',
  founderName: 'Nguyễn Huỳnh Thanh Liêm (Liêm Barber)',
  hotlineHCM: '0986 871 271',
  hotlineHN: '0916 583 399',
  email: 'liembarbershop@gmail.com',
  website: 'https://www.liembarbershop.com',
  facebook: 'https://www.facebook.com/liembarbershop',
  tiktok: 'https://www.tiktok.com/@liembarbershop_official',
  crestUrl: '/media/liem-crest.webp',
  founderUrl: '/media/liem-founder.webp',
  familyUrl: '/media/liem-family.webp',
  bannerUrl: '/media/liem-branches-banner.webp',
  interiorUrl: '/media/shop-interior.webp',
} as const;

export const BRANCH_AMENITIES_DEFAULT = [
  'Giữ xe miễn phí',
  'Khăn lạnh thơm & Nước suối',
  'Cà phê miễn phí',
  'Wi-Fi tốc độ cao',
  'Bảo hành tóc 3 ngày 0đ',
];

/**
 * Single verified original bank account preserved per Master directive ("QR để từ từ").
 * Multi-entity MST/VietQR separation remains ready for future activation without placeholder accounts.
 */
export const SEED_TAXPAYERS: TaxpayerEntity[] = [
  {
    id: 'tp_hcm_central',
    legalName: 'LIEM BARBER SHOP — Tài Khoản Mặc Định (Cấu hình QR/MST mở rộng sau)',
    taxCode: 'PENDING_CONFIG',
    eInvoiceProvider: 'sandbox',
    eInvoiceSerial: '1C26TML',
    bankBin: '970422',
    bankShortName: 'MB Bank',
    bankAccountNumber: '0986871271',
    bankAccountName: 'NGUYEN HUYNH THANH LIEM',
    status: 'active',
  },
];

export const SEED_BRANCHES: Branch[] = [
  // TP. HỒ CHÍ MINH (15 branches)
  { id: 'b_q1', code: 'HCMQ1', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Quận 1', shortName: 'Quận 1 (Đặng Dung)', address: '51 Đặng Dung, Phường Tân Định, Quận 1', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=51+Dang+Dung+Tan+Dinh+Quan+1+HCM', chairsCount: 6, targetDailyRevenue: 30000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_q3', code: 'HCMQ3', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Quận 3', shortName: 'Quận 3 (Nguyễn Đình Chiểu)', address: '473 Nguyễn Đình Chiểu, Phường Bàn Cờ, Quận 3', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=473+Nguyen+Dinh+Chieu+Quan+3+HCM', chairsCount: 5, targetDailyRevenue: 25000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_q4', code: 'HCMQ4', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Quận 4', shortName: 'Quận 4 (Đường 41)', address: '17 Đường 41, Phường Khánh Hội, Quận 4', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=17+Duong+41+Khanh+Hoi+Quan+4+HCM', chairsCount: 4, targetDailyRevenue: 20000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_q6', code: 'HCMQ6', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Quận 6', shortName: 'Quận 6 (Hậu Giang)', address: '303 Hậu Giang, Phường Bình Tây, Quận 6', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=303+Hau+Giang+Binh+Tay+Quan+6+HCM', chairsCount: 4, targetDailyRevenue: 18000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_q7_1', code: 'HCMQ7A', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Quận 7 (Trần Trọng Cung)', shortName: 'Quận 7 (Trần Trọng Cung)', address: '105 Trần Trọng Cung, Phường Tân Thuận, Quận 7', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=105+Tran+Trong+Cung+Tan+Thuan+Quan+7+HCM', chairsCount: 5, targetDailyRevenue: 22000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_q7_2', code: 'HCMQ7B', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Quận 7 (Đường 14A)', shortName: 'Quận 7 (Đường 14A)', address: '62 Đường Số 14A, Phường Tân Thuận, Quận 7', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=62+Duong+14A+Tan+Thuan+Quan+7+HCM', chairsCount: 4, targetDailyRevenue: 18000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_q7_3', code: 'HCMQ7C', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Quận 7 (Đường Số 9)', shortName: 'Quận 7 (Đường Số 9)', address: '108 Đường Số 9, Phường Tân Phú, Quận 7', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=108+Duong+9+Tan+Phu+Quan+7+HCM', chairsCount: 4, targetDailyRevenue: 17000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_q8', code: 'HCMQ8', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Quận 8', shortName: 'Quận 8 (Dạ Nam)', address: '44 Dạ Nam, Phường Chánh Hưng, Quận 8', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=44+Da+Nam+Chanh+Hung+Quan+8+HCM', chairsCount: 4, targetDailyRevenue: 16000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_q10', code: 'HCMQ10', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Quận 10', shortName: 'Quận 10 (Nguyễn Tiểu La)', address: '254 Nguyễn Tiểu La, Phường Diên Hồng, Quận 10', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=254+Nguyen+Tieu+La+Dien+Hong+Quan+10+HCM', chairsCount: 5, targetDailyRevenue: 24000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_tanphu', code: 'HCMTP', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Tân Phú', shortName: 'Tân Phú (Hoà Bình)', address: '67 Hoà Bình, Phường Tân Phú, Quận Tân Phú', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=67+Hoa+Binh+Tan+Phu+HCM', chairsCount: 4, targetDailyRevenue: 18000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_govap_1', code: 'HCMGV1', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Gò Vấp (Nguyễn Oanh)', shortName: 'Gò Vấp (Nguyễn Oanh)', address: '119 Nguyễn Oanh, Phường Gò Vấp, Quận Gò Vấp', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=119+Nguyen+Oanh+Go+Vap+HCM', chairsCount: 5, targetDailyRevenue: 23000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_govap_2', code: 'HCMGV2', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Gò Vấp (Nguyễn Thái Sơn)', shortName: 'Gò Vấp (Nguyễn Thái Sơn)', address: '65 Nguyễn Thái Sơn, Phường Hạnh Thông, Quận Gò Vấp', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=65+Nguyen+Thai+Son+Hanh+Thong+Go+Vap+HCM', chairsCount: 4, targetDailyRevenue: 18000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_thuduc', code: 'HCMTD', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Thủ Đức', shortName: 'Thủ Đức (Linh Xuân)', address: '15 Đường Số 1 Khu 301, Phường Linh Xuân, TP. Thủ Đức', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=15+Duong+1+Khu+301+Linh+Xuan+Thu+Duc', chairsCount: 4, targetDailyRevenue: 17000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_binhthanh_1', code: 'HCMBT1', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Bình Thạnh (Phan Văn Trị)', shortName: 'Bình Thạnh (Phan Văn Trị)', address: '2 Phan Văn Trị, Phường Bình Thạnh, Quận Bình Thạnh', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=2+Phan+Van+Tri+Binh+Thanh+HCM', chairsCount: 5, targetDailyRevenue: 22000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_binhthanh_2', code: 'HCMBT2', city: 'hcm', cityName: 'TP. Hồ Chí Minh', name: 'Liem Barber Shop — Bình Thạnh (Nguyễn Văn Lạc)', shortName: 'Bình Thạnh (Nguyễn Văn Lạc)', address: '72 Nguyễn Văn Lạc, Phường Thạnh Mỹ Tây, Quận Bình Thạnh', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=72+Nguyen+Van+Lac+Thanh+My+Tay+Binh+Thanh+HCM', chairsCount: 4, targetDailyRevenue: 18000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  // BIÊN HÒA — ĐỒNG NAI (1 branch)
  { id: 'b_bienhoa', code: 'DNBH1', city: 'bienhoa', cityName: 'Biên Hòa — Đồng Nai', name: 'Liem Barber Shop — Biên Hòa', shortName: 'Biên Hòa (Nguyễn Ái Quốc)', address: '11 Nguyễn Ái Quốc, Khu Phố 2, Phường Tân Triều, TP. Biên Hòa', phone: '0986 871 271', googleMapUrl: 'https://maps.google.com/?q=11+Nguyen+Ai+Quoc+Tan+Trieu+Bien+Hoa+Dong+Nai', chairsCount: 5, targetDailyRevenue: 20000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  // HÀ NỘI (5 branches)
  { id: 'b_hn_phohue', code: 'HNPH1', city: 'hanoi', cityName: 'Hà Nội', name: 'Liem Barber Shop — Phố Huế (Cửa Nam)', shortName: 'Phố Huế (Hoàn Kiếm)', address: '15A Phố Huế, Phường Cửa Nam, Quận Hoàn Kiếm, Hà Nội', phone: '0916 583 399', googleMapUrl: 'https://maps.google.com/?q=15A+Pho+Hue+Cua+Nam+Hoan+Kiem+Ha+Noi', chairsCount: 6, targetDailyRevenue: 28000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_hn_doican', code: 'HNDC1', city: 'hanoi', cityName: 'Hà Nội', name: 'Liem Barber Shop — Đội Cấn (Ba Đình)', shortName: 'Đội Cấn (Ba Đình)', address: '93 Đội Cấn, Phường Ba Đình, Hà Nội', phone: '0916 583 399', googleMapUrl: 'https://maps.google.com/?q=93+Doi+Can+Ba+Dinh+Ha+Noi', chairsCount: 5, targetDailyRevenue: 23000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_hn_tranthaitong', code: 'HNTTT', city: 'hanoi', cityName: 'Hà Nội', name: 'Liem Barber Shop — Trần Thái Tông (Cầu Giấy)', shortName: 'Trần Thái Tông (Cầu Giấy)', address: '6 Trần Thái Tông, Phường Cầu Giấy, Hà Nội', phone: '0916 583 399', googleMapUrl: 'https://maps.google.com/?q=6+Tran+Thai+Tong+Cau+Giay+Ha+Noi', chairsCount: 5, targetDailyRevenue: 22000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_hn_nguyenvancu', code: 'HNLB1', city: 'hanoi', cityName: 'Hà Nội', name: 'Liem Barber Shop — Long Biên (Nguyễn Văn Cừ)', shortName: 'Long Biên (Nguyễn Văn Cừ)', address: '69 Nguyễn Văn Cừ, Phường Bồ Đề, Quận Long Biên, Hà Nội', phone: '0916 583 399', googleMapUrl: 'https://maps.google.com/?q=69+Nguyen+Van+Cu+Bo+De+Long+Bien+Ha+Noi', chairsCount: 4, targetDailyRevenue: 19000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
  { id: 'b_hn_vinhtuy', code: 'HNVT1', city: 'hanoi', cityName: 'Hà Nội', name: 'Liem Barber Shop — Vĩnh Tuy (Hai Bà Trưng)', shortName: 'Vĩnh Tuy (Nguyễn Văn Viên)', address: '7 Phố Nguyễn Văn Viên, Phường Vĩnh Tuy, Hà Nội', phone: '0916 583 399', googleMapUrl: 'https://maps.google.com/?q=7+Pho+Nguyen+Van+Vien+Vinh+Tuy+Ha+Noi', chairsCount: 4, targetDailyRevenue: 18000000, openingHours: '08:30 - 20:30', status: 'open', taxpayerId: 'tp_hcm_central', amenities: BRANCH_AMENITIES_DEFAULT },
];

export const SEED_SERVICES: ServiceItem[] = [
  {
    id: 'srv_signature',
    nameVi: 'Combo Liem Signature (Cắt + Cạo Mặt + Gội Khăn Nóng)',
    nameEn: 'Liem Signature Combo (Cut + Hot Towel Shave + Wash)',
    category: 'haircut',
    price: 150000,
    durationMin: 45,
    descriptionVi: 'Tư vấn dáng mặt, Fade chuẩn Chicano, cạo mặt khăn nóng tinh dầu, gội đầu và tạo kiểu Pomade.',
    descriptionEn: 'Face-shape consultation, crisp Chicano fade, hot-towel straight-razor shave, wash and pomade finish.',
    popular: true,
    lookbookImageUrl: '/media/lookbook-pompadour.webp',
  },
  {
    id: 'srv_fade_vip',
    nameVi: 'Taper Fade / Skin Fade Nghệ Thuật Chicano',
    nameEn: 'Artisan Chicano Taper / Skin Fade',
    category: 'haircut',
    price: 120000,
    durationMin: 35,
    descriptionVi: 'Fade trắng chân tóc 0.0mm, xóa ngấn mượt và kẻ line sắc nét.',
    descriptionEn: '0.0mm skin fade blending with crisp razor line-up.',
    popular: true,
    lookbookImageUrl: '/media/lookbook-fade.webp',
  },
  {
    id: 'srv_shave_spa',
    nameVi: 'Cạo Râu Khăn Nóng & Chăm Sóc Mặt Tinh Dầu',
    nameEn: 'Classic Hot Towel Shave & Facial Care',
    category: 'spa',
    price: 80000,
    durationMin: 25,
    descriptionVi: 'Ủ khăn nóng giãn lỗ chân lông, cạo lưỡi lam êm ái, dưỡng ẩm chống kích ứng.',
    descriptionEn: 'Warm towel prep, smooth straight-razor shave, soothing after-shave balm.',
    lookbookImageUrl: '/media/shop-interior.webp',
  },
  {
    id: 'srv_layer_perm',
    nameVi: 'Uốn Layer Con Sâu / Texture Bồng Bềnh',
    nameEn: 'Textured Layer Perm',
    category: 'chemical',
    price: 450000,
    durationMin: 90,
    chemicalProcessMin: 40,
    descriptionVi: 'Uốn phồng chân tóc tự nhiên, dễ vuốt tạo kiểu tại nhà.',
    descriptionEn: 'Natural volume perm engineered for effortless daily styling.',
    lookbookImageUrl: '/media/lookbook-premlock.webp',
  },
  {
    id: 'srv_color_silver',
    nameVi: 'Tẩy Nhuộm Khói Bạc / Xám Tro / Bạch Kim',
    nameEn: 'Platinum / Ash Silver Bleach & Color',
    category: 'chemical',
    price: 600000,
    durationMin: 120,
    chemicalProcessMin: 50,
    descriptionVi: 'Tẩy an toàn kèm màng bảo vệ da đầu và phục hồi protein.',
    descriptionEn: 'Scalp-protected lightening with protein bond repair.',
    lookbookImageUrl: '/media/lookbook-fade.webp',
  },
  {
    id: 'srv_premlock',
    nameVi: 'Uốn Premlock / Dreadlock Chicano',
    nameEn: 'Chicano Premlock / Dreadlock Perm',
    category: 'chemical',
    price: 750000,
    durationMin: 150,
    chemicalProcessMin: 60,
    descriptionVi: 'Uốn lọn xoăn đặc sản Chicano, giữ nếp bền đến 6 tháng.',
    descriptionEn: 'Signature coiled Chicano premlock texture lasting up to 6 months.',
    lookbookImageUrl: '/media/lookbook-premlock.webp',
  },
  {
    id: 'srv_warranty_3d',
    nameVi: 'Bảo Hành Chỉnh Form Tóc 3 Ngày (0đ)',
    nameEn: '3-Day Complimentary Cut Touch-Up (0 VND)',
    category: 'warranty',
    price: 0,
    durationMin: 15,
    descriptionVi: 'Chỉnh sửa miễn phí 100% trong vòng 3 ngày nếu chưa đúng ý khách hàng.',
    descriptionEn: '100% complimentary adjustment within 3 days of your visit.',
  },
  {
    id: 'ret_pomade_suavecito',
    nameVi: 'Sáp Vuốt Tóc Pomade Suavecito Firme Hold',
    nameEn: 'Suavecito Firme Hold Pomade',
    category: 'retail',
    price: 320000,
    durationMin: 5,
    descriptionVi: 'Pomade gốc nước chuẩn Chicano California, giữ nếp mạnh dễ gội sạch.',
    descriptionEn: 'Authentic California water-soluble strong-hold pomade.',
  },
  {
    id: 'ret_tonic_clubman',
    nameVi: 'Nước Hoa & Tonic Sau Cạo Pinaud Clubman',
    nameEn: 'Pinaud Clubman Aftershave Tonic',
    category: 'retail',
    price: 260000,
    durationMin: 5,
    descriptionVi: 'Hương gỗ cổ điển sảng khoái sau cạo râu.',
    descriptionEn: 'Classic barbershop cooling wood-spice aftershave.',
  },
];

export const SEED_STAFF: StaffAccount[] = [
  {
    id: 'u_boss',
    name: 'Nguyễn Huỳnh Thanh Liêm',
    role: 'boss',
    titleVi: 'Nhà Sáng Lập & Chủ Chuỗi',
    titleEn: 'Brand Founder & Owner',
    branchId: 'all',
    pinSalt: 'lb_s_boss_v6',
    pinHash: '23a84ba706796ad2a49dd99adc24ecb955bc000c810030d238485e374b115f57',
    chairNumber: null,
    baseSalary: 0,
    commissionCutPct: 0,
    commissionChemicalPct: 0,
    commissionProductPct: 0,
    active: true,
  },
  {
    id: 'u_mgr_q1',
    name: 'Hoàng Phong',
    role: 'store_manager',
    titleVi: 'Quản Lý Cơ Sở Q.1 & Senior Barber',
    titleEn: 'Q.1 Store Manager & Senior Barber',
    branchId: 'b_q1',
    pinSalt: 'lb_s_mgrq1_v6',
    pinHash: '9401e692b0a8a9001b7dc47712dd2aed06d769eb254aefaac27201a7f6a77ab6',
    chairNumber: 1,
    baseSalary: 12000000,
    commissionCutPct: 45,
    commissionChemicalPct: 30,
    commissionProductPct: 15,
    active: true,
  },
  {
    id: 'u_barber_nam',
    name: 'Nam Chicano',
    role: 'stylist',
    titleVi: 'Senior Barber (Fade Master)',
    titleEn: 'Senior Barber (Fade Master)',
    branchId: 'b_q1',
    pinSalt: 'lb_s_nam_v6',
    pinHash: '2325b4e320912db636b674a74576082a67d3bd25c012e69fbd20f74d367837e4',
    chairNumber: 2,
    baseSalary: 6000000,
    commissionCutPct: 40,
    commissionChemicalPct: 25,
    commissionProductPct: 10,
    active: true,
  },
  {
    id: 'u_chem_long',
    name: 'Long Colorist',
    role: 'color_perm_master',
    titleVi: 'Chuyên Gia Uốn & Nhuộm',
    titleEn: 'Color & Perm Specialist',
    branchId: 'b_q1',
    pinSalt: 'lb_s_long_v6',
    pinHash: 'c9ca2d8d7b4c80001b63411f73c0c55f0cb05b40461d231ee6d01a7022ad16bd',
    chairNumber: 3,
    baseSalary: 7000000,
    commissionCutPct: 35,
    commissionChemicalPct: 35,
    commissionProductPct: 10,
    active: true,
  },
  {
    id: 'u_cashier_lan',
    name: 'Bảo Trâm',
    role: 'cashier',
    titleVi: 'Thu Ngân & Lễ Tân Q.1',
    titleEn: 'Head Cashier & Reception Q.1',
    branchId: 'b_q1',
    pinSalt: 'lb_s_lan_v6',
    pinHash: 'b82f00982e424596207a5a3b2e20cc8815ee44ce717d8a424c8e73c501bf171b',
    chairNumber: null,
    baseSalary: 8500000,
    commissionCutPct: 0,
    commissionChemicalPct: 0,
    commissionProductPct: 5,
    active: true,
  },
  {
    id: 'u_sec_hung',
    name: 'Chú Hùng',
    role: 'security',
    titleVi: 'Bảo Vệ & Điều Phối Đón Khách',
    titleEn: 'Concierge & Security',
    branchId: 'b_q1',
    pinSalt: 'lb_s_hung_v6',
    pinHash: '5a9afac40e0a27e5876de6d6c5e4df2421b7301303c0b81862f7d43e05a3bd71',
    chairNumber: null,
    baseSalary: 7500000,
    commissionCutPct: 0,
    commissionChemicalPct: 0,
    commissionProductPct: 0,
    active: true,
  },
  {
    id: 'u_mgr_hn',
    name: 'Tuấn Phố Huế',
    role: 'store_manager',
    titleVi: 'Quản Lý Cơ Sở Phố Huế (Hà Nội)',
    titleEn: 'Pho Hue Store Manager (Hanoi)',
    branchId: 'b_hn_phohue',
    pinSalt: 'lb_s_mgrhn_v6',
    pinHash: 'ccda4893529a61d2f752bf628fd35bb71d589c5288af52fb5870b3e568b91938',
    chairNumber: 1,
    baseSalary: 12000000,
    commissionCutPct: 45,
    commissionChemicalPct: 30,
    commissionProductPct: 15,
    active: true,
  },
];

export const SEED_ART_SHOWCASE: ArtShowcaseItem[] = [
  {
    id: 'art_fade_2026',
    title: 'Low Skin Taper Fade — Kẻ Line Sắc Nét',
    category: 'haircut',
    author: 'Nam Chicano · Quận 1',
    dateLabel: 'LOOKBOOK',
    imageUrl: '/media/lookbook-fade.webp',
    description: 'Chuyển sắc 0.0mm mượt không ngấn, phù hợp dáng mặt quý ông Việt Nam.',
    serviceId: 'srv_fade_vip',
  },
  {
    id: 'art_pompadour_2026',
    title: 'Classic Chicano Pompadour & Hot Towel',
    category: 'haircut',
    author: 'Hoàng Phong · Quận 1',
    dateLabel: 'LOOKBOOK',
    imageUrl: '/media/lookbook-pompadour.webp',
    description: 'Form tóc cổ điển vuốt Pomade bóng mờ chuẩn văn hóa California.',
    serviceId: 'srv_signature',
  },
  {
    id: 'art_premlock_2026',
    title: 'Uốn Premlock & Textured Layer Bồng Bềnh',
    category: 'haircut',
    author: 'Long Colorist · Quận 1',
    dateLabel: 'LOOKBOOK',
    imageUrl: '/media/lookbook-premlock.webp',
    description: 'Lọn xoăn tự nhiên dễ chăm sóc, giữ form bền bỉ chuẩn nghệ nhân hóa chất.',
    serviceId: 'srv_premlock',
  },
  {
    id: 'art_interior_2026',
    title: 'Không Gian Di Sản Ghế Da & Gương Đồng Thau',
    category: 'branch',
    author: 'Chuỗi 21 Chi Nhánh LIEM',
    dateLabel: 'FLAGSHIP',
    imageUrl: '/media/shop-interior.webp',
    description: 'Ghế cắt cổ điển, máy hấp khăn nóng tinh dầu và không gian âm nhạc Chicano.',
    serviceId: 'srv_shave_spa',
  },
  {
    id: 'art_founder',
    title: 'Nghệ Nhân Nguyễn Huỳnh Thanh Liêm — Người Đặt Nền Móng',
    category: 'memory',
    author: 'Nguyễn Huỳnh Thanh Liêm',
    dateLabel: 'SINCE 2015',
    imageUrl: '/media/liem-founder.webp',
    description: 'Tinh thần Respect & Loyalty — Cắt đúng ý khách hàng từ ngày đầu tiên tại Sài Gòn.',
    serviceId: null,
  },
  {
    id: 'art_family',
    title: 'Gia Đình Liêm Barber — Điểm Tựa & Tình Huynh Đệ',
    category: 'memory',
    author: 'Gia Đình Liêm Barber',
    dateLabel: 'SINCE 2015',
    imageUrl: '/media/liem-family.webp',
    description: 'Văn hóa huynh đệ đồng hành xây dựng thương hiệu Việt bền vững suốt hơn một thập kỷ.',
    serviceId: null,
  },
  {
    id: 'art_network',
    title: 'Hệ Thống 21 Chi Nhánh Bắc – Nam',
    category: 'branch',
    author: 'Toàn Hệ Thống LIEM',
    dateLabel: '21 CHI NHÁNH',
    imageUrl: '/media/liem-branches-banner.webp',
    description: '15 cơ sở TP.HCM, 1 cơ sở Biên Hòa và 5 cơ sở Hà Nội cùng một chuẩn chất lượng.',
    serviceId: null,
  },
];

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann_1',
    authorName: 'Nguyễn Huỳnh Thanh Liêm (Boss)',
    title: 'Thưởng Nóng Chi Nhánh Vượt Chỉ Tiêu Tuần',
    content: 'Toàn bộ thợ đạt trên 100 đầu cắt trong tháng và giữ tỷ lệ hài lòng cao sẽ được thưởng nóng 2.000.000đ.',
    isImportant: true,
    createdAtIso: new Date().toISOString(),
  },
  {
    id: 'ann_2',
    authorName: 'Ban Quản Trị Hệ Thống',
    title: 'Quy Trình Đón Tiếp & Phục Vụ Đồ Uống Miễn Phí',
    content: 'Lễ tân, Thu ngân và Bảo vệ luôn chủ động mời nước suối, cà phê và khăn lạnh thơm ngay khi khách bước vào tiệm.',
    isImportant: false,
    createdAtIso: new Date().toISOString(),
  },
];

export const SEED_FEEDBACKS: FeedbackItem[] = [
  {
    id: 'fb_seed_1',
    branchId: 'b_q1',
    category: 'Khen thưởng dịch vụ',
    authorName: 'Anh Quốc Bảo',
    authorRole: 'customer',
    title: 'Fade rất mượt, khăn nóng dễ chịu',
    content: 'Cắt ở 51 Đặng Dung cực kỳ ưng ý, bạn thợ tư vấn form hợp mặt và mời cà phê rất chu đáo.',
    status: 'open',
    createdAtIso: new Date().toISOString(),
  },
];

export const SEED_HALL_OF_FAME: HallOfFameState = {
  mode: 'auto',
  period: 'Tháng hiện tại',
  topBranchName: 'Liem Barber Shop — Quận 1 (Đặng Dung)',
  topBranchNote: 'Dẫn đầu toàn hệ thống 21 chi nhánh về tỷ lệ khách quay lại và độ hài lòng.',
  topBarberName: 'Nam Chicano',
  topBarberBranch: 'Quận 1',
  topBarberNote: 'Tay nghề Skin Fade 0.0mm sắc nét, giữ chuẩn thủ công Chicano.',
  clientChoiceName: 'Long Colorist',
  clientChoiceNote: 'Chuyên gia Uốn Premlock & Tẩy Khói Bạc được khách hàng yêu thích nhất.',
};

export const DEFAULT_MODULE_SETTINGS: ModuleSettings = {
  enableRadio: true,
  enableLivingThemes: true,
  enableDailyFortune: true,
  enableLookbook: true,
  enableHallOfFame: true,
  enableVipPerks: true,
  enableReviews: true,
  enableAcademy: false,
  enableCreatorStudio: false,
  allowCustomPricing: true,
};

export const SEED_VIP_PERKS = [
  {
    titleVi: 'Bảo Hành Form Tóc 3 Ngày — 0đ',
    titleEn: '3-Day Complimentary Form Touch-Up',
    descVi: 'Quay lại bất kỳ chi nhánh nào trong 21 tiệm trong vòng 72 giờ để chỉnh miễn phí.',
    descEn: 'Return to any of our 21 shops within 72 hours for a complimentary adjustment.',
  },
  {
    titleVi: 'Đặc Quyền Thẻ VIP Chicano',
    titleEn: 'Physical Chicano VIP Card',
    descVi: 'Ưu tiên giữ thợ ruột giờ cao điểm, tặng gói cạo khăn nóng tinh dầu mỗi lần sinh nhật.',
    descEn: 'Priority peak-hour barber booking plus complimentary birthday hot-towel shave.',
  },
  {
    titleVi: 'Nước Uống & Khăn Lạnh Miễn Phí',
    titleEn: 'Complimentary Coffee & Cold Towels',
    descVi: 'Mọi khách hàng ghé tiệm đều được phục vụ cà phê, nước suối, khăn thơm và giữ xe miễn phí.',
    descEn: 'Complimentary iced coffee, mineral water, scented cold towels, and free parking.',
  },
];

export const SEED_REVIEWS = [
  { author: 'Minh Khang', branch: 'Quận 1 (Đặng Dung)', rating: 5, text: 'Cắt Fade rất kỹ, hỏi đúng ý trước khi bấm tông đơ. Không gian nhạc nghe cực kỳ thư giãn.' },
  { author: 'Tuấn Anh', branch: 'Phố Huế (Hà Nội)', rating: 5, text: 'Đặt lịch trên web mất 15 giây, đến tiệm được mời vào ghế ngay không phải chờ lâu.' },
  { author: 'Hoàng Duy', branch: 'Quận 10 (Nguyễn Tiểu La)', rating: 5, text: 'Uốn Layer tự nhiên, dễ vuốt ở nhà. 2 ngày sau quay lại tỉa nhẹ phần mai được bảo hành 0đ rất vui vẻ.' },
];

export function buildInitialChairs(branches: Branch[]): ChairState[] {
  const nowIso = new Date().toISOString();
  const chairs: ChairState[] = [];
  for (const branch of branches) {
    for (let num = 1; num <= branch.chairsCount; num += 1) {
      const id = `${branch.id}_c${num}`;
      if (branch.id === 'b_q1' && num === 1) {
        chairs.push({
          id,
          branchId: branch.id,
          chairNumber: num,
          status: 'serving',
          stylistId: 'u_mgr_q1',
          clientName: 'Anh Minh Khang',
          clientPhone: '0909123456',
          bookingId: null,
          ticketId: null,
          startedAtIso: nowIso,
          chemicalEndsAtIso: null,
          isVip: true,
          isWarranty: false,
          crmNote: 'Low taper fade, giữ mái tự nhiên, cà phê sữa ít đường.',
          beforePhotoUrl: null,
          afterPhotoUrl: null,
          items: [
            {
              id: 'it_seed_1',
              serviceId: 'srv_signature',
              nameVi: 'Combo Liem Signature (Cắt + Cạo Mặt + Gội Khăn Nóng)',
              category: 'haircut',
              unitPrice: 150000,
              qty: 1,
              performerStaffId: 'u_mgr_q1',
              assistantStaffId: null,
            },
          ],
          tipAmount: 0,
        });
      } else {
        chairs.push({
          id,
          branchId: branch.id,
          chairNumber: num,
          status: 'available',
          stylistId: branch.id === 'b_q1' && num === 2 ? 'u_barber_nam' : branch.id === 'b_q1' && num === 3 ? 'u_chem_long' : null,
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
  }
  return chairs;
}

export function buildInitialBookings(): Booking[] {
  const today = getVnBusinessDate();
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'bk_seed_1',
      bookingCode: 'LB-HCMQ1-101',
      branchId: 'b_q1',
      businessDate: today,
      slotTime: '17:00',
      serviceId: 'srv_signature',
      serviceNameVi: 'Combo Liem Signature (Cắt + Cạo Mặt + Gội Khăn Nóng)',
      servicePrice: 150000,
      preferredStylistId: 'u_barber_nam',
      customerName: 'Anh Quốc Bảo',
      customerPhone: '0912345678',
      note: 'Fade thấp, cạo khăn nóng',
      voucherCode: null,
      discountAmount: 0,
      consentServiceProfile: true,
      consentPublicGallery: false,
      status: 'confirmed',
      source: 'web_booking',
      createdAtIso: nowIso,
      revision: 1,
    },
    {
      id: 'bk_seed_2',
      bookingCode: 'LB-HNPH1-101',
      branchId: 'b_hn_phohue',
      businessDate: today,
      slotTime: '18:00',
      serviceId: 'srv_fade_vip',
      serviceNameVi: 'Taper Fade / Skin Fade Nghệ Thuật Chicano',
      servicePrice: 120000,
      preferredStylistId: 'u_mgr_hn',
      customerName: 'Anh Đức Huy',
      customerPhone: '0987654321',
      note: 'Giữ mái gọn',
      voucherCode: null,
      discountAmount: 0,
      consentServiceProfile: true,
      consentPublicGallery: false,
      status: 'confirmed',
      source: 'web_booking',
      createdAtIso: nowIso,
      revision: 1,
    },
  ];
}

export function buildInitialTickets(): PosTicket[] {
  const today = getVnBusinessDate();
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'tkt_seed_1',
      receiptCode: `HD-HCMQ1-${today.replace(/-/g, '')}-0001`,
      branchId: 'b_q1',
      taxpayerId: 'tp_hcm_central',
      businessDate: today,
      chairNumber: 2,
      bookingId: null,
      primaryStylistId: 'u_barber_nam',
      customerName: 'Anh Tuấn Kiệt',
      customerPhone: '0933445566',
      items: [
        {
          id: 'it_paid_1',
          serviceId: 'srv_signature',
          nameVi: 'Combo Liem Signature (Cắt + Cạo Mặt + Gội Khăn Nóng)',
          category: 'haircut',
          unitPrice: 150000,
          qty: 1,
          performerStaffId: 'u_barber_nam',
          assistantStaffId: null,
        },
      ],
      subtotal: 150000,
      discountAmount: 0,
      voucherCode: null,
      tipAmount: 0,
      totalAmount: 150000,
      status: 'paid',
      paymentMethod: 'vietqr',
      cashPart: 0,
      transferPart: 150000,
      cardPart: 0,
      idempotencyKey: 'idem_seed_0001',
      eInvoiceStatus: 'queued',
      eInvoiceCode: null,
      createdAtIso: nowIso,
      paidAtIso: nowIso,
      paidByStaffId: 'u_cashier_lan',
      reprintCount: 0,
      revision: 1,
    },
  ];
}

export function buildInitialInventory(branches: Branch[]): InventoryItem[] {
  const nowIso = new Date().toISOString();
  const items: InventoryItem[] = [];
  for (const b of branches) {
    items.push(
      {
        id: `${b.id}_pomade`,
        branchId: b.id,
        serviceId: 'ret_pomade_suavecito',
        skuName: 'Pomade Suavecito Firme Hold',
        qtyOnHand: 18,
        lowStockThreshold: 5,
        updatedAtIso: nowIso,
      },
      {
        id: `${b.id}_tonic`,
        branchId: b.id,
        serviceId: 'ret_tonic_clubman',
        skuName: 'Tonic Pinaud Clubman',
        qtyOnHand: 15,
        lowStockThreshold: 5,
        updatedAtIso: nowIso,
      }
    );
  }
  return items;
}
