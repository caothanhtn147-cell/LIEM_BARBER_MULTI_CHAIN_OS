// ==========================================
// LIEM BARBER SHOP — REAL ENTERPRISE DATA
// SINCE 2015 — CHICANO VINTAGE EDITION
// ==========================================
import liemLogo from '../assets/liem_logo_sacred_heart.png';
import liemFounder from '../assets/liem_founder_chicano.jpg';
import liemFamily from '../assets/liem_family.png';
import liemBanner from '../assets/liem_branches_banner.png';

export { liemLogo, liemFounder, liemFamily, liemBanner };

export const BRAND_CONFIG = {
  name: 'LIEM BARBER SHOP',
  tagline: 'TIÊU CHÍ: CẮT ĐÚNG Ý KHÁCH HÀNG',
  subTagline: 'Thương hiệu Barber đầu tiên tại Việt Nam — SINCE 2015',
  logoUrl: liemLogo,
  bannerUrl: liemBanner,
  hotlineHCM: '0986 871 271',
  hotlineHN: '0916 583 399',
  email: 'liembarbershop@gmail.com',
  website: 'www.liembarbershop.com',
  founder: {
    name: 'Nguyễn Huỳnh Thanh Liêm (Liêm Barber)',
    title: 'Nhà Sáng Lập & Nghệ Nhân Barber Chicano',
    facebook: 'https://www.facebook.com/liembarbershop',
    tiktok: 'https://www.tiktok.com/@liembarbershop_official',
    avatar: '🧔‍♂️',
    imageUrl: liemFounder,
    familyImageUrl: liemFamily
  }
};

// 20+ Real Branches across TP.HCM, Hà Nội & Biên Hòa
export const INITIAL_BRANCHES = [
  // TP. HỒ CHÍ MINH
  {
    id: 'b_q1',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Quận 1',
    address: '51 Đặng Dung, Phường Tân Định, Quận 1',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=51+Dang+Dung+Tan+Dinh+Quan+1+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&auto=format&fit=crop&q=80',
    chairsCount: 6,
    todayRevenue: 28500000,
    targetRevenue: 30000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_q3',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Quận 3',
    address: '473 Nguyễn Đình Chiểu, Phường Bàn Cờ, Quận 3',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=473+Nguyen+Dinh+Chieu+Quan+3+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80',
    chairsCount: 5,
    todayRevenue: 22400000,
    targetRevenue: 25000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_q4',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Quận 4',
    address: '17 Đường 41, Phường Khánh Hội, Quận 4',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=17+Duong+41+Khanh+Hoi+Quan+4+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=800&auto=format&fit=crop&q=80',
    chairsCount: 4,
    todayRevenue: 16800000,
    targetRevenue: 20000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_q6',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Quận 6',
    address: '303 Hậu Giang, Phường Bình Tây, Quận 6',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=303+Hau+Giang+Binh+Tay+Quan+6+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1512690459411-b9245aed614b?w=800&auto=format&fit=crop&q=80',
    chairsCount: 4,
    todayRevenue: 14500000,
    targetRevenue: 18000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_q7_1',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Quận 7 (Trần Trọng Cung)',
    address: '105 Trần Trọng Cung, Phường Tân Thuận, Quận 7',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=105+Tran+Trong+Cung+Tan+Thuan+Quan+7+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=800&auto=format&fit=crop&q=80',
    chairsCount: 5,
    todayRevenue: 19800000,
    targetRevenue: 22000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_q7_2',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Quận 7 (Đường 14A)',
    address: '62 Đường Số 14A, Phường Tân Thuận, Quận 7',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=62+Duong+14A+Tan+Thuan+Quan+7+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&auto=format&fit=crop&q=80',
    chairsCount: 4,
    todayRevenue: 15200000,
    targetRevenue: 18000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_q7_3',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Quận 7 (Đường Số 9)',
    address: '108 Đường Số 9, Phường Tân Phú, Quận 7',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=108+Duong+9+Tan+Phu+Quan+7+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80',
    chairsCount: 4,
    todayRevenue: 13900000,
    targetRevenue: 17000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_q8',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Quận 8',
    address: '44 Dạ Nam, Phường Chánh Hưng, Quận 8',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=44+Da+Nam+Chanh+Hung+Quan+8+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=800&auto=format&fit=crop&q=80',
    chairsCount: 4,
    todayRevenue: 14200000,
    targetRevenue: 16000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_q10',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Quận 10',
    address: '254 Nguyễn Tiểu La, Phường Diên Hồng, Quận 10',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=254+Nguyen+Tieu+La+Dien+Hong+Quan+10+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1512690459411-b9245aed614b?w=800&auto=format&fit=crop&q=80',
    chairsCount: 5,
    todayRevenue: 21500000,
    targetRevenue: 24000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_tanphu',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Tân Phú',
    address: '67 Hoà Bình, Phường Tân Phú, Quận Tân Phú',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=67+Hoa+Binh+Tan+Phu+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=800&auto=format&fit=crop&q=80',
    chairsCount: 4,
    todayRevenue: 16100000,
    targetRevenue: 18000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_govap_1',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Gò Vấp (Nguyễn Oanh)',
    address: '119 Nguyễn Oanh, Phường Gò Vấp, Quận Gò Vấp',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=119+Nguyen+Oanh+Go+Vap+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&auto=format&fit=crop&q=80',
    chairsCount: 5,
    todayRevenue: 20400000,
    targetRevenue: 23000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_govap_2',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Gò Vấp (Nguyễn Thái Sơn)',
    address: '65 Nguyễn Thái Sơn, Phường Hạnh Thông, Quận Gò Vấp',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=65+Nguyen+Thai+Son+Hanh+Thong+Go+Vap+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80',
    chairsCount: 4,
    todayRevenue: 15600000,
    targetRevenue: 18000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_thuduc',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Thủ Đức',
    address: '15 Đường Số 1 Khu 301, Phường Linh Xuân, TP. Thủ Đức',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=15+Duong+1+Khu+301+Linh+Xuan+Thu+Duc',
    imageUrl: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=800&auto=format&fit=crop&q=80',
    chairsCount: 4,
    todayRevenue: 14700000,
    targetRevenue: 17000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_binhthanh_1',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Bình Thạnh (Phan Văn Trị)',
    address: '2 Phan Văn Trị, Phường Bình Thạnh, Quận Bình Thạnh',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=2+Phan+Van+Tri+Binh+Thanh+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1512690459411-b9245aed614b?w=800&auto=format&fit=crop&q=80',
    chairsCount: 5,
    todayRevenue: 18900000,
    targetRevenue: 22000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_binhthanh_2',
    city: 'hcm',
    cityName: 'TP. Hồ Chí Minh',
    name: 'Liem Barber Shop — Bình Thạnh (Nguyễn Văn Lạc)',
    address: '72 Nguyễn Văn Lạc, Phường Thạnh Mỹ Tây, Quận Bình Thạnh',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=72+Nguyen+Van+Lac+Thanh+My+Tay+Binh+Thanh+HCM',
    imageUrl: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=800&auto=format&fit=crop&q=80',
    chairsCount: 4,
    todayRevenue: 15300000,
    targetRevenue: 18000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },

  // BIÊN HÒA - ĐỒNG NAI
  {
    id: 'b_bienhoa',
    city: 'bienhoa',
    cityName: 'Biên Hòa — Đồng Nai',
    name: 'Liem Barber Shop — Biên Hòa',
    address: '11 Nguyễn Ái Quốc, Khu Phố 2, Phường Tân Triều, TP. Biên Hòa, Đồng Nai',
    phone: '0986 871 271',
    googleMapUrl: 'https://maps.google.com/?q=11+Nguyen+Ai+Quoc+Tan+Trieu+Bien+Hoa+Dong+Nai',
    imageUrl: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&auto=format&fit=crop&q=80',
    chairsCount: 5,
    todayRevenue: 17800000,
    targetRevenue: 20000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },

  // HÀ NỘI
  {
    id: 'b_hn_phohue',
    city: 'hanoi',
    cityName: 'Hà Nội',
    name: 'Liem Barber Shop — Phố Huế (Cửa Nam)',
    address: '15A Phố Huế, Phường Cửa Nam, Quận Hoàn Kiếm, Hà Nội',
    phone: '0916 583 399',
    googleMapUrl: 'https://maps.google.com/?q=15A+Pho+Hue+Cua+Nam+Hoan+Kiem+Ha+Noi',
    imageUrl: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80',
    chairsCount: 6,
    todayRevenue: 26500000,
    targetRevenue: 28000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_hn_doican',
    city: 'hanoi',
    cityName: 'Hà Nội',
    name: 'Liem Barber Shop — Đội Cấn (Ba Đình)',
    address: '93 Đội Cấn, Phường Ba Đình, Hà Nội',
    phone: '0916 583 399',
    googleMapUrl: 'https://maps.google.com/?q=93+Doi+Can+Ba+Dinh+Ha+Noi',
    imageUrl: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=800&auto=format&fit=crop&q=80',
    chairsCount: 5,
    todayRevenue: 21200000,
    targetRevenue: 23000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_hn_tranthaitong',
    city: 'hanoi',
    cityName: 'Hà Nội',
    name: 'Liem Barber Shop — Trần Thái Tông (Cầu Giấy)',
    address: '6 Trần Thái Tông, Phường Cầu Giấy, Hà Nội',
    phone: '0916 583 399',
    googleMapUrl: 'https://maps.google.com/?q=6+Tran+Thai+Tong+Cau+Giay+Ha+Noi',
    imageUrl: 'https://images.unsplash.com/photo-1512690459411-b9245aed614b?w=800&auto=format&fit=crop&q=80',
    chairsCount: 5,
    todayRevenue: 19400000,
    targetRevenue: 22000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_hn_nguyenvancu',
    city: 'hanoi',
    cityName: 'Hà Nội',
    name: 'Liem Barber Shop — Long Biên (Nguyễn Văn Cừ)',
    address: '69 Nguyễn Văn Cừ, Phường Bồ Đề, Quận Long Biên, Hà Nội',
    phone: '0916 583 399',
    googleMapUrl: 'https://maps.google.com/?q=69+Nguyen+Van+Cu+Bo+De+Long+Bien+Ha+Noi',
    imageUrl: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=800&auto=format&fit=crop&q=80',
    chairsCount: 4,
    todayRevenue: 17200000,
    targetRevenue: 19000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  },
  {
    id: 'b_hn_vinhtuy',
    city: 'hanoi',
    cityName: 'Hà Nội',
    name: 'Liem Barber Shop — Vĩnh Tuy (Hai Bà Trưng)',
    address: '7 Phố Nguyễn Văn Viên, Phường Vĩnh Tuy, Hà Nội',
    phone: '0916 583 399',
    googleMapUrl: 'https://maps.google.com/?q=7+Pho+Nguyen+Van+Vien+Vinh+Tuy+Ha+Noi',
    imageUrl: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&auto=format&fit=crop&q=80',
    chairsCount: 4,
    todayRevenue: 15800000,
    targetRevenue: 18000000,
    status: 'open',
    openingHours: '08:30 - 20:30'
  }
];

// 6 Staff Roles Definition
export const STAFF_ROLES = [
  { id: 'senior_barber', nameVi: 'Thợ Cắt Chính (Senior Barber)', nameEn: 'Senior Barber', icon: '💈' },
  { id: 'color_perm_master', nameVi: 'Thợ Hóa Chất (Uốn / Nhuộm / Tẩy)', nameEn: 'Color & Perm Master', icon: '🧪' },
  { id: 'cashier', nameVi: 'Thu Ngân (Cashier & Reception)', nameEn: 'Cashier & Reception', icon: '💵' },
  { id: 'security', nameVi: 'Bảo Vệ / Giữ Xe & Tiếp Đón', nameEn: 'Security & Concierge', icon: '🛡️' },
  { id: 'store_manager', nameVi: 'Quản Lý Cơ Sở Độc Lập', nameEn: 'Store Manager', icon: '👔' },
  { id: 'manager_barber', nameVi: 'Quản Lý Cơ Sở Kiêm Barber', nameEn: 'Manager & Senior Barber', icon: '👑' },
  { id: 'boss', nameVi: 'Chủ Chuỗi / Ban Giám Đốc (Boss)', nameEn: 'Brand Founder / Boss', icon: '💎' }
];

// Multi-Role Staff List with 5 Commission Rates + Base Salary + Moving Photo Portfolios
export const INITIAL_USERS = [
  {
    id: 'u_boss',
    name: 'Nguyễn Huỳnh Thanh Liêm (Chủ Sáng Lập)',
    pin: '9999',
    role: 'boss',
    roleCategory: 'boss',
    branchId: 'all',
    avatar: '🧔‍♂️',
    level: 'Grand Master Founder',
    experienceYears: 12,
    baseSalary: 0,
    commissionProduct: 0,
    commissionChemical: 0,
    commissionCut: 0,
    commissionRevenue: 100,
    bio: 'Người sáng lập Liem Barber Shop từ năm 2015, đưa phong cách Chicano cổ điển về Việt Nam.',
    portfolioImages: [
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=500&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=500&auto=format&fit=crop&q=80'
    ]
  },
  {
    id: 'u_mgr_q1',
    name: 'Hoàng Phong (Manager Q.1)',
    pin: '8888',
    role: 'stylist',
    roleCategory: 'manager_barber',
    branchId: 'b_q1',
    avatar: '👔',
    level: 'Quản Lý Kiêm Senior Barber',
    chairNumber: 1,
    experienceYears: 8,
    baseSalary: 12000000,
    commissionProduct: 15,
    commissionChemical: 30,
    commissionCut: 45,
    commissionRevenue: 5,
    todayRevenue: 4200000,
    cutsCount: 9,
    rating: 4.95,
    bio: 'Chuyên gia Fade sắc bén, phong cách Chicano đường phố và quản lý vận hành cơ sở Q.1.',
    portfolioImages: [
      'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=500&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=500&auto=format&fit=crop&q=80'
    ]
  },
  {
    id: 'u_barber_nam',
    name: 'Nam Chicano (Barber Ghế 2)',
    pin: '1111',
    role: 'stylist',
    roleCategory: 'senior_barber',
    branchId: 'b_q1',
    avatar: '💈',
    level: 'Senior Barber (Fade Master)',
    chairNumber: 2,
    experienceYears: 5,
    baseSalary: 6000000,
    commissionProduct: 10,
    commissionChemical: 25,
    commissionCut: 40,
    commissionRevenue: 0,
    todayRevenue: 3450000,
    cutsCount: 8,
    rating: 4.9,
    bio: 'Kỹ thuật Taper Fade & Skin Fade xóa ngấn mượt như nhung, cạo râu khăn nóng thư giãn.',
    portfolioImages: [
      'https://images.unsplash.com/photo-1512690459411-b9245aed614b?w=500&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=500&auto=format&fit=crop&q=80'
    ]
  },
  {
    id: 'u_chem_long',
    name: 'Long Colorist (Thợ Hóa Chất Ghế 3)',
    pin: '2222',
    role: 'stylist',
    roleCategory: 'color_perm_master',
    branchId: 'b_q1',
    avatar: '🧪',
    level: 'Color & Perm Specialist',
    chairNumber: 3,
    experienceYears: 6,
    baseSalary: 7000000,
    commissionProduct: 10,
    commissionChemical: 35,
    commissionCut: 35,
    commissionRevenue: 0,
    todayRevenue: 4900000,
    cutsCount: 6,
    rating: 4.88,
    bio: 'Bậc thầy Uốn Premlock, Dreadlock châu Phi, Uốn Mullet và tẩy nhuộm khói xám bạch kim.',
    portfolioImages: [
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=500&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=500&auto=format&fit=crop&q=80'
    ]
  },
  {
    id: 'u_cashier_lan',
    name: 'Bảo Trâm (Thu Ngân Q.1)',
    pin: '3333',
    role: 'cashier',
    roleCategory: 'cashier',
    branchId: 'b_q1',
    avatar: '💵',
    level: 'Head Cashier',
    experienceYears: 3,
    baseSalary: 8500000,
    commissionProduct: 5,
    commissionChemical: 0,
    commissionCut: 0,
    commissionRevenue: 1,
    bio: 'Phụ trách thu ngân, in bill, điều phối lịch hẹn và tiếp đón khách hàng chu đáo.'
  },
  {
    id: 'u_sec_hung',
    name: 'Chú Hùng (Bảo Vệ & Concierge)',
    pin: '4444',
    role: 'security',
    roleCategory: 'security',
    branchId: 'b_q1',
    avatar: '🛡️',
    level: 'Security & Hospitality Lead',
    experienceYears: 6,
    baseSalary: 7500000,
    commissionProduct: 0,
    commissionChemical: 0,
    commissionCut: 0,
    commissionRevenue: 0,
    bio: 'Bảo vệ an ninh, dắt xe ô tô/xe máy cẩn thận, mở cửa chào đón khách chuẩn 5 sao.'
  }
];

// Liem Barber Shop Signature Services Menu
export const INITIAL_SERVICES = [
  {
    id: 'srv_signature',
    name: 'Combo Liem Signature (Cắt + Cạo Mặt + Gội Khăn Nóng)',
    category: 'haircut',
    price: 150000,
    durationMin: 45,
    description: 'Quy trình chuẩn Barber Chicano: Tư vấn dáng mặt, Fade xóa ngấn, cạo mặt lưỡi lam khăn nóng, gội đầu bấm huyệt và vuốt sáp Pomade tạo kiểu.',
    badge: 'ĐẶC TRƯNG LIEM',
    imageUrl: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&auto=format&fit=crop&q=80'
  },
  {
    id: 'srv_fade_vip',
    name: 'Taper Fade / Skin Fade Nghệ Thuật Chicano',
    category: 'haircut',
    price: 120000,
    durationMin: 35,
    description: 'Kỹ thuật Fade cạo trắng chân tóc 0.0mm, kẻ line góc cạnh sắc nét tôn nét nam tính.',
    badge: 'BÁN CHẠY NHẤT',
    imageUrl: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=600&auto=format&fit=crop&q=80'
  },
  {
    id: 'srv_premlock',
    name: 'Uốn Premlock / Dreadlock Phong Cách Châu Phi',
    category: 'chemical',
    price: 750000,
    durationMin: 150,
    description: 'Đặc sản uốn lọn xoăn tít siêu cá tính, bảo hành giữ nếp 6 tháng, tặng kèm chai dưỡng chuyên dụng.',
    badge: 'HOT TREND CHICANO',
    imageUrl: 'https://images.unsplash.com/photo-1512690459411-b9245aed614b?w=600&auto=format&fit=crop&q=80'
  },
  {
    id: 'srv_layer_perm',
    name: 'Uốn Layer Con Sâu / Texture Hàn Quốc Bồng Bềnh',
    category: 'chemical',
    price: 450000,
    durationMin: 90,
    description: 'Uốn phồng chân tóc tự nhiên, tạo độ dày cho tóc mỏng xẹp, sáng ngủ dậy chỉ cần cào tay là đẹp.',
    badge: 'LÃNG TỬ OPPA',
    imageUrl: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=600&auto=format&fit=crop&q=80'
  },
  {
    id: 'srv_color_silver',
    name: 'Tẩy Nhuộm Khói Bạc / Xám Tro / Bạch Kim Cao Cấp',
    category: 'chemical',
    price: 600000,
    durationMin: 120,
    description: 'Tẩy an toàn màng bảo vệ da đầu không xót, lên màu chuẩn sáng gương mặt, kèm phục hồi protein.',
    badge: 'COLOR VIP',
    imageUrl: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=600&auto=format&fit=crop&q=80'
  },
  {
    id: 'srv_shave_spa',
    name: 'Cạo Râu Truyền Thống Khăn Nóng & Massage Mặt Tinh Dầu',
    category: 'spa',
    price: 80000,
    durationMin: 25,
    description: 'Ủ khăn nóng tinh dầu tràm trà giãn nở lỗ chân lông, cạo êm ái, bôi kem dưỡng sau cạo chống kích ứng.',
    badge: 'THƯ GIÃN MASTER',
    imageUrl: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&auto=format&fit=crop&q=80'
  }
];

// Free Amenities for Clients (Editable per branch)
export const INITIAL_AMENITIES_LIST = [
  { id: 'am_coffee', nameVi: 'Cà phê đen / Cà phê sữa đá pha phin', nameEn: 'Vietnamese Filter Coffee (Black/Milk)', icon: '☕' },
  { id: 'am_tea', nameVi: 'Trà thảo mộc cung đình ướp lạnh', nameEn: 'Chilled Herbal Royal Tea', icon: '🍵' },
  { id: 'am_water', nameVi: 'Nước suối khoáng lạnh nguyên chai', nameEn: 'Chilled Mineral Water', icon: '💧' },
  { id: 'am_snack', nameVi: 'Bánh snack giòn & kẹo bạc hà', nameEn: 'Crispy Snacks & Mint Candies', icon: '🍪' },
  { id: 'am_towel', nameVi: 'Khăn lạnh thơm tinh dầu bạc hà sảng khoái', nameEn: 'Menthol Cold Towel', icon: '❄️' },
  { id: 'am_wifi', nameVi: 'Wifi cáp quang 500Mbps & Ổ cắm sạc nhanh', nameEn: 'High-Speed Wifi & Fast Charging', icon: '⚡' },
  { id: 'am_whisky', nameVi: 'Rượu Vang & Cocktail Chicano Đón Tiếp (Chi nhánh VIP)', nameEn: 'Complimentary Welcome Drink (VIP Branch)', icon: '🥃' },
  { id: 'am_ps5', nameVi: 'Máy Game PS5 & Bàn Bida Giải Trí Khi Chờ', nameEn: 'PS5 Gaming & Billiards Lounge', icon: '🎮' }
];

export const AMENITIES_LIST = INITIAL_AMENITIES_LIST;

// Dynamic Tabs Configuration (Full CRUD for Master Super Admin)
export const INITIAL_CUSTOM_TABS = [
  { id: 'boss', nameVi: 'Tổng Tư Lệnh Boss', nameEn: 'Boss HQ Dashboard', icon: 'Building2', isEnabled: true, isSystem: true },
  { id: 'stylist', nameVi: 'Bàn Thợ Làm Việc', nameEn: 'Barber Workstation', icon: 'Scissors', isEnabled: true, isSystem: true },
  { id: 'cashier', nameVi: 'Thu Ngân & In Bill', nameEn: 'Cashier & POS Print', icon: 'CreditCard', isEnabled: true, isSystem: true },
  { id: 'creator', nameVi: 'CapCut Video Studio', nameEn: 'CapCut Video Studio', icon: 'Video', isEnabled: true, isSystem: true },
  { id: 'booking', nameVi: 'Khách Đặt Lịch Online', nameEn: 'Book Appointment', icon: 'Calendar', isEnabled: true, isSystem: true }
];


// Chairs Real-time State
export const INITIAL_CHAIRS = [
  {
    id: 'c1',
    chairNumber: 1,
    status: 'serving',
    stylistId: 'u_mgr_q1',
    stylistName: 'Hoàng Phong',
    clientName: 'Anh Quốc Bảo',
    clientPhone: '0912 345 678',
    serviceName: 'Combo Liem Signature',
    amount: 150000,
    startTime: '16:15',
    elapsedMin: 32,
    isVip: true,
    isTip: true,
    photoUrl: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=400&auto=format&fit=crop&q=80',
    notes: 'Khách VIP thích Fade cao 0.0mm, cạo êm, uống cafe sữa ít đường.'
  },
  {
    id: 'c2',
    chairNumber: 2,
    status: 'serving',
    stylistId: 'u_barber_nam',
    stylistName: 'Nam Chicano',
    clientName: 'Anh Minh Tiến',
    clientPhone: '0988 776 554',
    serviceName: 'Taper Fade Nghệ Thuật',
    amount: 120000,
    startTime: '16:30',
    elapsedMin: 18,
    isVip: false,
    isTip: true,
    photoUrl: null,
    notes: 'Khách thích cạo râu kỹ, cạo lông mày tự nhiên.'
  },
  {
    id: 'c3',
    chairNumber: 3,
    status: 'serving',
    stylistId: 'u_chem_long',
    stylistName: 'Long Colorist',
    clientName: 'Anh Tuấn Anh (Việt kiều)',
    clientPhone: '0903 888 999',
    serviceName: 'Uốn Premlock Chicano',
    amount: 750000,
    startTime: '15:30',
    elapsedMin: 75,
    isVip: true,
    isTip: true,
    photoUrl: 'https://images.unsplash.com/photo-1512690459411-b9245aed614b?w=400&auto=format&fit=crop&q=80',
    notes: 'Khách VIP - Đi xe hơi, tip hậu hĩnh, làm xong chụp ảnh lưu album.'
  },
  {
    id: 'c4',
    chairNumber: 4,
    status: 'idle',
    stylistId: null,
    stylistName: 'Ghế Trống (Sẵn Sàng Đón Khách)',
    clientName: null,
    clientPhone: null,
    serviceName: null,
    amount: 0,
    startTime: null,
    elapsedMin: 0
  }
];

// System Broadcast Announcements
export const INITIAL_ANNOUNCEMENTS = [
  {
    id: 'ann_1',
    date: '30/08/2026',
    author: 'Liêm Barber (Boss)',
    title: '🔥 Thưởng Nóng Chi Nhánh Quận 1 & Chuẩn Bị Họp Toàn Chuỗi',
    content: 'Chúc mừng chi nhánh Q.1 và Q.10 đã vượt chỉ tiêu doanh thu tuần. Toàn bộ thợ đạt trên 100 đầu cắt trong tháng sẽ được thưởng nóng 2.000.000đ. Buổi họp toàn hệ thống sẽ diễn ra lúc 21h30 Thứ Hai tới.',
    isImportant: true
  },
  {
    id: 'ann_2',
    date: '28/08/2026',
    author: 'Ban Quản Trị Hệ Thống',
    title: '📌 Cập Nhật Quy Trình Đón Tiếp & Chuẩn Bị Đồ Uống Miễn Phí',
    content: 'Đề nghị đội ngũ Lễ tân, Thu ngân và Bảo vệ luôn chủ động mời nước suối, cafe và khăn lạnh thơm cho khách ngay khi khách bước chân vào tiệm.',
    isImportant: false
  }
];

// Cashier Bills Queue
export const INITIAL_CASHIER_QUEUE = [
  {
    id: 'bill_001',
    code: 'HD-20260830-01',
    branchId: 'b_q1',
    chairNumber: 1,
    clientName: 'Anh Quốc Bảo',
    clientPhone: '0912 345 678',
    stylistName: 'Hoàng Phong',
    items: [
      { name: 'Combo Liem Signature', price: 150000 },
      { name: 'Sáp Vuốt Tóc Pomade Suavecito', price: 320000 }
    ],
    totalAmount: 470000,
    tipAmount: 50000,
    status: 'paid',
    paymentMethod: 'Chuyển Khoản QR',
    time: '16:45'
  },
  {
    id: 'bill_002',
    code: 'HD-20260830-02',
    branchId: 'b_q1',
    chairNumber: 2,
    clientName: 'Anh Minh Tiến',
    clientPhone: '0988 776 554',
    stylistName: 'Nam Chicano',
    items: [
      { name: 'Taper Fade Nghệ Thuật', price: 120000 }
    ],
    totalAmount: 120000,
    tipAmount: 20000,
    status: 'pending_cashier',
    paymentMethod: 'Tiền Mặt',
    time: '16:50'
  }
];

// Real CapCut & In-App Video Templates
export const CAPCUT_TEMPLATES = [
  {
    id: 'cc_fade_chicano',
    title: 'Biến Hình Fade Chicano 4K Siêu Nét',
    badge: 'TRIỆU VIEW TIKTOK',
    durationSec: 15,
    capcutDeepLink: 'https://www.capcut.com/t/Zs82hQ9w/',
    hookText: '“Đừng bao giờ đánh giá thấp sức mạnh của một đường Fade sạch sẽ! Xem cú lột xác này... 🔥”',
    caption: 'Màn biến hình Taper Fade Chicano chuẩn nét tại Liem Barber Shop. Ae chấm cho tay nghề mấy điểm?',
    hashtags: '#liembarbershop #barbervietnam #chicano #fade #haircuttransformation #fyp',
    soundTitle: 'Phonk Brazil Trending Beat',
    soundUrl: 'https://www.tiktok.com/music/brazilian-phonk-viral',
    storyboard: [
      '0s-3s: Cận mặt Before tóc xù chưa cắt (Gương mặt hơi buồn)',
      '3s-7s: Lia tông đơ 45 độ đẩy đường cạo 0.0mm trắng chân tóc',
      '7s-11s: Xịt bọt cạo khăn nóng vuốt Pomade bóng bẩy',
      '11s-15s: After 360 độ quay chậm Soái ca Chicano cười tươi'
    ]
  },
  {
    id: 'cc_premlock',
    title: 'Quy Trình Uốn Premlock Quái Vật Đường Phố',
    badge: 'TRENDING REELS',
    durationSec: 20,
    capcutDeepLink: 'https://www.capcut.com/t/Zs82kP1v/',
    hookText: '“Tóc thẳng chán rồi, thử quả đầu Premlock này gái nhìn chỉ có lác mắt! 💥”',
    caption: 'Uốn Premlock châu Phi cực cháy tại Liem Barber Shop. Giữ nếp 6 tháng tha hồ chơi!',
    hashtags: '#premlock #uontocnam #liembarber #streetstyle #dreadlock #xuhuong',
    soundTitle: 'HipHop BoomBap Classic',
    soundUrl: 'https://www.tiktok.com/music/boombap-classic',
    storyboard: [
      '0s-4s: Tóc thẳng xẹp bình thường',
      '4s-12s: Quấn sợi kẽm xoắn tít & vào thuốc uốn nghệ thuật',
      '12s-20s: Bung lọn xoăn tít siêu ngầu kết hợp áo Chicano'
    ]
  },
  {
    id: 'cc_silver_fox',
    title: 'Tẩy Nhuộm Khói Bạc Trắng Xóa Không Xót Da Đầu',
    badge: 'VIRAL SHORTS',
    durationSec: 18,
    capcutDeepLink: 'https://www.capcut.com/t/Zs82mX7z/',
    hookText: '“Bí mật tẩy tóc cấp 10 trắng phau mà khách vẫn ngồi ngủ gật êm ru! ✨”',
    caption: 'Tẩy nhuộm Khói Bạch Kim đỉnh cao tại Liem Barber Shop. Màu sáng bật tone da!',
    hashtags: '#nhuomtocnam #khoibac #liembarbershop #haircolor #viral',
    soundTitle: 'Lofi Chill Aesthetic Vibe',
    soundUrl: 'https://www.tiktok.com/music/lofi-chill-aesthetic',
    storyboard: [
      '0s-4s: Tóc đen nguyên thủy',
      '4s-10s: Quét kem tẩy chuyên dụng màng bảo vệ',
      '10s-18s: Xả nước lên màu khói ánh bạc phản quang lấp lánh'
    ]
  }
];

export const INITIAL_BOOKINGS = [
  {
    id: 'bk_1',
    branchId: 'b_q1',
    clientName: 'Anh Hoàng Gia',
    clientPhone: '0903 123 456',
    stylistId: 'u_mgr_q1',
    stylistName: 'Hoàng Phong',
    serviceId: 'srv_signature',
    serviceName: 'Combo Liem Signature',
    timeSlot: '17:30 Hôm nay',
    status: 'confirmed',
    amount: 150000,
    notes: 'Khách quen - Chuẩn bị 1 ly cafe sữa đá.'
  }
];

// 5 BESPOKE LUXURY LIVING THEMES (GPU ACCELERATED & EYE-CARE BALANCED)
export const INITIAL_THEMES = [
  {
    id: 'chicano_gold',
    nameVi: '👑 Chicano Sacred Gold (Hoàng Kim Thánh Tâm & Logo 2015)',
    nameEn: '👑 Chicano Sacred Gold (Sacred Heart 24K & Obsidian)',
    bgGradient: 'from-[#07090d] via-[#050608] to-[#020304]',
    accentColor: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.12)',
    particlesType: 'embers', // Golden Embers
    bgImageUrl: liemLogo,
    descriptionVi: 'Biểu tượng Sacred Heart trứ danh Since 2015 với tàn lửa vàng hoàng kim êm dịu.'
  },
  {
    id: 'chicano_founder',
    nameVi: '🏴‍☠️ Chicano Tattoo Heritage (Nghệ Nhân Sáng Lập Liêm Barber)',
    nameEn: '🏴‍☠️ Chicano Tattoo Heritage (Founder Liem Barber & Street Art)',
    bgGradient: 'from-[#0a0a0a] via-[#050505] to-[#000000]',
    accentColor: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.15)',
    particlesType: 'bandana_stars',
    bgImageUrl: liemFounder,
    descriptionVi: 'Hình tượng Anh Liêm Barber với hình xăm Chicano toàn thân và phong cách đường phố đích thực.'
  },
  {
    id: 'liem_family',
    nameVi: '❤️‍🔥 Liêm Barber Family (Gia Đình & Tình Huynh Đệ)',
    nameEn: '❤️‍🔥 Liêm Barber Family (Family Legacy & Chicano Soul)',
    bgGradient: 'from-[#04110b] via-[#020a06] to-[#010402]',
    accentColor: '#10b981',
    glowColor: 'rgba(16, 185, 129, 0.12)',
    particlesType: 'smoke',
    bgImageUrl: liemFamily,
    descriptionVi: 'Bức chân dung gia đình Liêm Barber — Biểu tượng của sự gắn kết và đam mê bất tận Since 2015.'
  },
  {
    id: 'chicano_network',
    nameVi: '🏢 Liêm Barber 20+ Branches (Mạng Lưới Toàn Quốc & Tiêu Chí Cắt Đúng Ý)',
    nameEn: '🏢 Liêm Barber 20+ Branches (Nationwide Network)',
    bgGradient: 'from-[#120407] via-[#0a0204] to-[#040102]',
    accentColor: '#ef4444',
    glowColor: 'rgba(239, 68, 68, 0.12)',
    particlesType: 'velvet',
    bgImageUrl: liemBanner,
    descriptionVi: 'Mạng lưới 20+ chi nhánh toàn quốc TP.HCM, Hà Nội, Biên Hòa cùng tiêu chí Cắt Đúng Ý Khách Hàng.'
  },
  {
    id: 'midnight_titanium',
    nameVi: '🏙️ Midnight Titanium (Titan Sắc Lạnh & Xanh Đêm)',
    nameEn: '🏙️ Midnight Titanium (Cyber Fade & Deep Navy)',
    bgGradient: 'from-[#030914] via-[#02050c] to-[#010206]',
    accentColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.12)',
    particlesType: 'titanium',
    bgImageUrl: liemFounder,
    descriptionVi: 'Kỹ thuật Fade cạo trắng đỉnh cao và ánh thép Titanium từ lưỡi kéo sắc lẹm.'
  }
];


// SMART AI KPI & AUTO HALL OF FAME HONOR STATE
export const INITIAL_HALL_OF_FAME = {
  mode: 'auto', // 'auto' (AI tính toán theo dữ liệu) | 'manual' (Boss tự chọn)
  period: 'Tháng 08/2026',
  topBranch: {
    branchId: 'b_q1',
    branchName: 'Liem Barber Shop — Quận 1',
    cityName: 'TP. Hồ Chí Minh',
    revenue: 28500000,
    target: 30000000,
    achievementRate: '118%',
    badge: '🏆 CHI NHÁNH VÔ ĐỊCH TOÀN CHUỖI',
    tributeMessage: 'Xuất sắc dẫn đầu 20+ chi nhánh với kỷ lục 380 lượt khách phục vụ trong tuần!',
    avatar: '🏢'
  },
  topBarber: {
    stylistId: 'u_barber_nam',
    stylistName: 'Nam Chicano',
    branchName: 'Quận 1',
    haircutsCount: 142,
    ratingScore: '5.0 ⭐',
    badge: '✂️ BÀN TAY VÀNG — NGHỆ NHÂN XUẤT SẮC',
    tributeMessage: 'Tay nghề Fade cạo trắng đỉnh cao, 100% khách hàng hài lòng tuyệt đối!',
    avatar: '🧔‍♂️'
  },
  clientChoice: {
    stylistId: 'u_chem_long',
    stylistName: 'Long Colorist',
    branchName: 'Quận 3',
    reviewsCount: 98,
    badge: '⭐ THỢ ĐƯỢC KHÁCH HÀNG YÊU THÍCH NHẤT',
    tributeMessage: 'Chuyên gia uốn Premlock & Tẩy khói bạc, nhận tiền tip nhiều nhất chuỗi!',
    avatar: '💇‍♂️'
  },
  breakthrough: {
    branchId: 'b_hn_hoankiem',
    branchName: 'Liem Barber Shop — Hoàn Kiếm (Hà Nội)',
    cityName: 'Hà Nội',
    growthRate: '+145%',
    badge: '🚀 CHI NHÁNH TĂNG TRƯỞNG ĐỘT PHÁ',
    tributeMessage: 'Cơ sở thủ đô bứt phá ngoạn mục với lượng đặt lịch online tăng vọt!',
    avatar: '🗼'
  }
};

// ART MASTERPIECE & BRAND MEMORY SHOWCASE (WITH REAL PHOTOS)
export const INITIAL_ART_SHOWCASE = [
  {
    id: 'art_founder',
    title: 'Hình Tượng: Nghệ Nhân Liêm Barber — Đam Mê Nghệ Thuật Chicano & Hình Xăm',
    category: 'memory',
    author: 'Nguyễn Huỳnh Thanh Liêm (Liêm Barber)',
    date: 'SINCE 2015',
    imageUrl: liemFounder,
    description: 'Người đặt nền móng phong cách Chicano cổ điển tại Việt Nam với tinh thần Respect & Loyalty.'
  },
  {
    id: 'art_family',
    title: 'Kỷ Niệm: Gia Đình Liêm Barber — Điểm Tựa Vững Chắc & Tình Huynh Đệ',
    category: 'memory',
    author: 'Gia Đình Liêm Barber',
    date: 'SINCE 2015',
    imageUrl: liemFamily,
    description: 'Phong cách thời trang Chicano đường phố ấn tượng cùng sự đồng hành của cả gia đình.'
  },
  {
    id: 'art_network',
    title: 'Di Sản: Hệ Thống 20+ Chi Nhánh Toàn Quốc — TP.HCM, Hà Nội, Biên Hòa',
    category: 'memory',
    author: 'Toàn Thể Chuỗi Liêm Barber Shop',
    date: 'SINCE 2015',
    imageUrl: liemBanner,
    description: 'Tiêu chí: Cắt đúng ý khách hàng ★ Phục vụ nước & khăn lạnh thơm miễn phí.'
  },
  {
    id: 'art_logo',
    title: 'Biểu Tượng: Trái Tim Thánh Tâm Sacred Heart Since 2015',
    category: 'memory',
    author: 'Thương Hiệu Độc Quyền',
    date: 'SINCE 2015',
    imageUrl: liemLogo,
    description: 'Logo trái tim bốc lửa quấn dây thép gai — Biểu tượng bất diệt của lòng tận tụy với nghề cạo tóc.'
  }
];

// Master Modules Visibility & Customizer Configuration
export const INITIAL_MODULE_CONFIG = {
  masterPin: '999999', // Sư Phụ JCT Master Super Root PIN
  currentTheme: 'chicano_gold',
  enableParticles: true,
  enableSpotlight: true,
  enableHallOfFameTicker: true,
  hallOfFameMode: 'auto', // 'auto' | 'manual'
  enableBossDashboard: true,
  enableStylistWorkstation: true,
  enableCashierPos: true,
  enableCapCutCreator: false, // Ẩn khỏi bản gửi để giữ lại làm Phase 2
  enableClientBooking: true,
  enableClientQR: true, // Mã QR Check-in & Đặt lịch nhanh cho khách hàng
  enableClientLookbook: true, // Lookbook tác phẩm kiểu tóc cho khách ngắm
  enableClientBranchTour: true, // Triển lãm không gian 20+ chi nhánh
  enableClientVipPerks: true, // Bảng quyền lợi Thẻ VIP vật lý Chicano
  enableClientHeritage: true, // Di sản Since 2015 & Cam kết cắt đúng ý khách
  enableAmenities: true,
  enable5StarReviews: true,
  enablePhoneMasking: true,
  allowStaffSelfRegister: true,
  allowCustomPricing: true
};

// System Feedback & Upgrade Requests Inbox
export const INITIAL_FEEDBACKS = [
  {
    id: 'fb_01',
    date: '30/08/2026 21:15',
    author: 'Nam Chicano (Barber Q.1)',
    role: 'stylist',
    category: 'Góp Ý Tính Năng',
    title: 'Đề xuất thêm nút tính tiền tip theo % bill',
    content: 'Em thấy khi khách thanh toán bằng QR, nếu có thêm gợi ý tip 10%, 15%, 20% tự động cộng vào bill thì khách sẽ dễ tip hơn cho thợ ạ.',
    status: 'pending',
    architectNote: 'Đã ghi nhận, sẽ nâng cấp trong bản cập nhật kế tiếp cùng Sư Phụ.'
  },
  {
    id: 'fb_02',
    date: '29/08/2026 18:30',
    author: 'Anh Tuấn Khang (Khách Hàng)',
    role: 'client',
    category: 'Trải Nghiệm Khách Hàng',
    title: 'Dịch vụ rất tốt, nên có thêm chọn nhạc nghe tại chỗ',
    content: 'Không gian tiệm phong cách Chicano rất đẹp, thợ cắt rất êm. Đặt lịch online cực nhanh không phải chờ.',
    status: 'resolved',
    architectNote: 'Đã phản hồi cảm ơn khách hàng.'
  }
];


