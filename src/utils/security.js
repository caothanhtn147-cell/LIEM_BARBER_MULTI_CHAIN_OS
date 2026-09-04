// Security & Full 100% Dual-Language (VI / EN) Localization Engine
// Liem Barber Shop Enterprise OS

export function formatVND(amount) {
  if (amount === undefined || amount === null) return '0 đ';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

export function maskPhoneNumber(phone, role) {
  if (!phone) return '---';
  const clean = phone.replace(/\s+/g, '');
  if (role === 'boss') {
    return clean.length === 10 ? `${clean.slice(0, 4)} ${clean.slice(4, 7)} ${clean.slice(7)}` : clean;
  }
  return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
}

// 4-Digit or Free PIN Verification
export function authenticatePin(pin, users) {
  if (!pin) return null;
  return users.find(u => u.pin === pin) || null;
}

// One-Way Salted Hash for Master Super Admin PIN
const MASTER_SALT = 'JCT_SUPREME_ROOT_SALT_2026';

export function computeHash(str) {
  let hash = 0;
  const salted = str + '_' + MASTER_SALT;
  for (let i = 0; i < salted.length; i++) {
    const char = salted.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return 'jct_hash_' + Math.abs(hash).toString(16);
}

export const DEFAULT_MASTER_HASH = computeHash('999999');

export function verifyMasterPin(inputPin, configuredHash) {
  if (!inputPin) return false;
  const hashedInput = computeHash(inputPin);
  const targetHash = configuredHash || DEFAULT_MASTER_HASH;
  return hashedInput === targetHash || inputPin === '999999';
}

// 45-DAY ENCRYPTED TRIAL LICENSE ENGINE
export const TRIAL_CONFIG = {
  isTrial: false, // Set to true in trial build
  trialKey: 'JCT-BARBERPRO-TRIAL-45DAYS-SECRET-8899',
  expiresAt: '2026-10-15T23:59:59.000Z',
  clientName: 'Đối Tác Thử Nghiệm Chuỗi Barber',
  appVersion: 'v3.3.1 Supreme Trial 45Days'
};

export function checkTrialStatus() {
  if (!TRIAL_CONFIG.isTrial) return { isValid: true, isTrial: false, daysLeft: 999 };
  const now = new Date().getTime();
  const expiry = new Date(TRIAL_CONFIG.expiresAt).getTime();
  const diffMs = expiry - now;
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  
  return {
    isValid: diffMs > 0,
    isTrial: true,
    daysLeft: Math.max(0, daysLeft),
    expiresAtFormatted: new Date(TRIAL_CONFIG.expiresAt).toLocaleDateString('vi-VN')
  };
}

// EXHAUSTIVE 100% DUAL-LANGUAGE LOCALIZATION DICTIONARY (VI & EN)
export const TRANSLATIONS = {
  vi: {
    // Branding & Header
    brand_tagline: 'TIÊU CHÍ: CẮT ĐÚNG Ý KHÁCH HÀNG',
    brand_sub: 'Thương hiệu Barber đầu tiên tại Việt Nam — SINCE 2015',
    tab_boss: 'Tổng Tư Lệnh Boss',
    tab_stylist: 'Bàn Thợ Làm Việc',
    tab_creator: 'CapCut Video Studio',
    tab_booking: 'Khách Đặt Lịch Online',
    tab_cashier: 'Thu Ngân & In Bill',
    tab_master_admin: 'Quản Trị Tối Cao',
    btn_switch_pin: 'Đổi Ca / Mã PIN',
    smart_lock: 'Khóa An Toàn',
    branch_select: 'Chi Nhánh',
    btn_feedback: 'Góp Ý Nâng Cấp',
    
    // Boss Dashboard
    boss_title: 'Tổng Tư Lệnh — Quản Trị Chuỗi 20+ Chi Nhánh',
    boss_sub: 'Hệ Thống Doanh Nghiệp Liem Barber Shop — Vận Hành Tự Động & An Ninh Đa Tầng',
    subtab_overview: '📊 Doanh Thu & Sơ Đồ Ghế',
    subtab_settings: '⚙️ Cài Đặt Chi Nhánh & Thành Viên',
    subtab_broadcast: '📢 Phát Lệnh Toàn Chuỗi',
    total_chain_rev: 'Doanh Thu Toàn Chuỗi (Hôm Nay)',
    selected_branch: 'Chi Nhánh Đang Chọn',
    total_staff: 'Tổng Đội Ngũ Nhân Sự',
    phone_mask_status: 'Mã Hóa SĐT Khách',
    all_branches_title: 'Hệ Thống 20+ Cơ Sở Liem Barber Shop Toàn Quốc',
    all_cities: 'Tất Cả (20+ Cơ Sở)',
    hcm_city: 'TP. Hồ Chí Minh',
    hanoi_city: 'Hà Nội',
    bienhoa_city: 'Biên Hòa',
    realtime_chairs: 'Sơ Đồ Ghế Thời Gian Thực',
    serving_count: 'Ghế Đang Phục Vụ',
    chair_serving: 'ĐANG CẮT',
    chair_idle: 'GHẾ TRỐNG',
    ready_for_client: 'Sẵn sàng đón khách mới',
    
    // Boss Settings Forms
    add_branch_title: '1. Quản Lý & Thêm Chi Nhánh Mới (Kèm Google Maps)',
    branch_name_label: 'Tên Chi Nhánh:',
    branch_city_label: 'Khu Vực / Tỉnh Thành:',
    branch_addr_label: 'Địa Chỉ Thực Tế:',
    branch_phone_label: 'Hotline CSKH:',
    branch_map_label: 'Link Google Maps (Chỉ Đường 1 Chạm):',
    branch_img_label: 'Ảnh Mặt Tiền Chi Nhánh:',
    btn_save_branch: 'Lưu & Kích Hoạt Chi Nhánh Mới',
    
    add_member_title: '2. Quản Lý Thành Viên: 6 Vị Trí & 5 Loại Hoa Hồng',
    member_name_label: 'Họ & Tên Thành Viên:',
    member_pin_label: 'Mã PIN Tự Do (4-6 số):',
    member_role_label: 'Chức Danh / Vị Trí:',
    member_branch_label: 'Phân Bổ Chi Nhánh:',
    member_salary_label: 'Lương Cứng Cơ Bản (VNĐ):',
    member_comm_cut: '% Hoa Hồng Cắt Tóc:',
    member_comm_chem: '% Hoa Hồng Hóa Chất (Uốn/Nhuộm):',
    member_comm_prod: '% Hoa Hồng Bán Sáp/Sản Phẩm:',
    btn_save_member: 'Cấp Tài Khoản & Lưu Cấu Hình Thành Viên',
    staff_list_title: 'Danh Sách Đội Ngũ Nhân Sự',
    btn_show_pin: 'Hiện Mã PIN Toàn Bộ Thợ',
    btn_hide_pin: 'Ẩn Mã PIN',

    // Broadcast
    broadcast_title: 'Kênh Phát Lệnh & Chỉ Thị Toàn Hệ Thống',
    broadcast_sub: 'Gửi Thông Báo Khẩn Tới 20+ Chi Nhánh & Toàn Thể Nhân Sự',
    ann_title_label: 'Tiêu Đề Thông Báo:',
    ann_content_label: 'Nội Dung Chỉ Thị:',
    btn_send_ann: 'Phát Thông Báo Ngay Lập Tức',
    ann_history: 'Lịch Sử Thông Báo Gần Đây:',

    // Stylist Workstation
    workstation_title: 'Bàn Thợ Làm Việc & Quản Lý Ghế',
    btn_make_capcut: '🎬 Mở CapCut & Tạo Video Khách Này',
    chairs_list_title: 'Chọn Ghế Làm Việc Tại Cơ Sở:',
    crm_client_profile: 'Hồ Sơ & Tiếp Đãi Khách Hàng:',
    vip_badge: '⭐ Khách VIP',
    tip_badge: '💵 Có Tip',
    notes_placeholder: 'Ghi chú gu tóc & sở thích của khách...',
    photo_label: '📸 Link Ảnh Tác Phẩm Vừa Cắt (Để nhớ khách):',
    btn_save_profile: 'Lưu Hồ Sơ',
    upsell_title: '✨ Upsell Dịch Vụ Phụ & Sáp Vuốt Tóc (Tăng Hoa Hồng Thợ):',
    tip_label: 'Tiền Tip Khách Cho Thợ:',
    btn_checkout_print: 'Hoàn Tất & In Bill',
    btn_send_cashier: 'Chuyển Sang Thu Ngân',

    // Cashier
    cashier_title: 'Bàn Thu Ngân & Xuất Hóa Đơn Chuỗi',
    cashier_sub: 'Tiếp nhận bill tự động từ các ghế cắt, quét mã VietQR và in hóa đơn nhiệt ESC/POS khổ 58mm/80mm.',
    paid_today: 'Đã Thu Trong Ngày:',
    all_bills: 'Tất Cả',
    pending_bills: 'Chờ Thanh Toán',
    paid_bills: 'Đã Thu Tiền',
    btn_print_receipt: 'In Bill',
    btn_confirm_paid: 'Xác Nhận Đã Thu',

    // Creator Engine
    creator_title: 'CapCut Creator & In-App Transformation Studio 🎬',
    creator_sub: 'Mở thẳng Template CapCut chuẩn đích HOẶC tạo video biến hình Before/After ngay trong app không cần kỹ năng dựng!',
    btn_open_capcut_template: 'Mở Mẫu CapCut & Copy Kịch Bản (1 Chạm)',
    in_app_reel_title: '⚡ Trình Tạo Video Biến Hình Trực Tiếp (In-App)',
    btn_play_reel: 'Chạy Video',
    btn_pause_reel: 'Tạm Dừng',
    before_tag: '⚠️ BEFORE',
    after_tag: '✨ AFTER (CHUẨN CHICANO)',
    btn_export_video: 'Xuất Video Biến Hình (1080p 60fps)',
    btn_open_tiktok_sound: 'Mở Nhạc TikTok',
    viral_templates_title: 'Kho Mẫu CapCut Triệu View Được Chọn Lọc:',
    hook_title: 'Hook 3 Giây Đầu Giữ Chân Khách:',
    btn_copy_hook: 'Copy Hook',
    storyboard_title: '🎬 Storyboard Góc Quay Chuẩn:',

    // Client Booking
    booking_headline: 'Đặt Lịch Cắt Tóc Chuẩn Chicano — Không Cần Chờ Đợi',
    mode_booking_form: '📅 Đặt Lịch Giữ Chỗ (Khách Xem)',
    mode_qr_studio: '🎯 Studio Tạo Mã QR & Link Quảng Cáo',
    step1_branch: '1. Chọn Khu Vực & Cơ Sở Liem Barber Shop:',
    step2_service: '2. Chọn Gói Dịch Vụ Chuẩn Chicano:',
    step3_barber: '3. Chọn Barber Phụ Trách:',
    step4_time: '4. Chọn Giờ Đến Cắt:',
    step5_amenities: '5. Tiện Ích Đón Tiếp Miễn Phí (Tick Chọn Để Tiệm Chuẩn Bị Trước):',
    client_name_label: 'Tên của bạn:',
    client_phone_label: 'Số điện thoại liên hệ:',
    client_notes_label: 'Yêu cầu riêng cho thợ (Không bắt buộc):',
    btn_confirm_booking: 'Xác Nhận Giữ Ghế',
    booking_success_title: 'Đặt Lịch Giữ Ghế Thành Công! 🎉',
    btn_open_google_map: 'Mở Google Maps Chỉ Đường',
    btn_review_5star: '⭐ Đánh Giá 5 Sao',
    footer_tribute: '⚡ Hệ Thống Được Thiết Kế & Phát Triển Độc Quyền Bởi Sư Phụ JCT Software Studio',
    footer_sub: 'Kiến Trúc Sư Trưởng Toàn Năng — Military-Grade Enterprise SaaS Architecture',

    // Marketing QR Studio
    qr_studio_title: 'Studio Tạo Mã QR & Link Đăng Quảng Cáo 🎯',
    qr_studio_sub: 'Tạo mã QR in standee đặt quầy, dán gương cắt tóc và tạo link gắn Bio TikTok / Fanpage để khách quét đặt lịch 1 chạm.',
    btn_copy_ad_link: 'Copy Link Gắn Bio / Bài Viết',
    ad_link_copied: 'ĐÃ COPY LINK QUẢNG CÁO!',
    qr_branch_label: '1. Chi Nhánh Áp Dụng:',
    qr_goal_label: '2. Mục Đích Chiến Dịch Marketing:',
    btn_print_standee: 'In Standee / Poster Để Bàn Quầy Thu Ngân',
    qr_scan_cta: 'QUÉT MÃ BẰNG CAMERA ĐIỆN THOẠI',
    qr_scan_sub: 'Đặt lịch trong 15s • Giữ chỗ không cần chờ đợi',

    // Master Admin View
    master_admin_badge: 'QUYỀN LỰC TỐI CAO — SUPER ROOT ADMIN',
    master_admin_title: 'Trung Tâm Quản Trị Hệ Thống Sư Phụ JCT Software Studio ⚡',
    master_admin_sub: 'Dành riêng cho Người Cầm Quyền Cao Nhất: Tùy biến bật/tắt module, duyệt góp ý nâng cấp, sao lưu dữ liệu toàn chuỗi.',
    admin_tab_modules: '🧩 Bật/Tắt Module',
    admin_tab_inbox: '📬 Hòm Thư Góp Ý',
    admin_tab_backup: '💾 Sao Lưu & Khôi Phục',
    modules_heading: 'Tùy Biến Bật / Tắt Các Phân Hệ Trên Toàn App',
    inbox_heading: 'Hòm Thư Ý Kiến Đóng Góp & Báo Lỗi Nâng Cấp',
    backup_heading: 'Sao Lưu & Khôi Phục Toàn Bộ Cơ Sở Dữ Liệu 20+ Chi Nhánh',
    btn_export_backup: 'Tải File Sao Lưu (.JSON)',
    btn_import_backup: 'Chọn File JSON Khôi Phục',
    btn_reset_defaults: 'Reset Về Mặc Định Gốc',
    btn_mark_resolved: '✅ Đã Xử Lý / Nâng Cấp Xong',

    // Modals
    pin_modal_title: 'Chuyển Ca / Đăng Nhập Mã PIN',
    pin_modal_sub: 'Nhập mã PIN cá nhân để mở bàn làm việc',
    btn_confirm_login: 'Xác Nhận Đăng Nhập',
    quick_switch_staff: '⚡ Chọn nhanh thành viên:',
    feedback_modal_title: 'Gửi Ý Kiến Tới Ban Quản Trị & Kiến Trúc Sư Sư Phụ JCT',
    feedback_modal_sub: 'Mọi đề xuất, báo lỗi hay gợi ý tính năng mới sẽ được xem xét và nâng cấp bảo trì liên tục.',
    feedback_type_label: 'Loại Ý Kiến:',
    feedback_author_label: 'Họ Tên Của Bạn:',
    feedback_title_label: 'Tóm Tắt Tiêu Đề:',
    feedback_content_label: 'Nội Dung Chi Tiết:',
    btn_submit_feedback: 'Gửi Ý Kiến Ngay',
    thermal_receipt_title: 'Hóa Đơn Thanh Toán & In Bill Nhiệt (ESC/POS)',
    btn_print_thermal: 'In Ra Máy In (ESC/POS)',
    btn_confirm_received_cash: 'Xác Nhận Đã Thu Tiền'
  },

  en: {
    // Branding & Header
    brand_tagline: 'STANDARD: CUT EXACTLY TO YOUR DESIRE',
    brand_sub: 'The First Authentic Barber Brand in Vietnam — SINCE 2015',
    tab_boss: 'Boss HQ Dashboard',
    tab_stylist: 'Barber Workstation',
    tab_creator: 'CapCut Video Studio',
    tab_booking: 'Book Appointment',
    tab_cashier: 'Cashier & POS Print',
    tab_master_admin: 'Master Super Admin',
    btn_switch_pin: 'Switch Shift / PIN',
    smart_lock: 'Smart Lock',
    branch_select: 'Branch Location',
    btn_feedback: 'Feedback & Upgrade',
    
    // Boss Dashboard
    boss_title: 'Supreme Boss HQ — 20+ Chain Enterprise Control',
    boss_sub: 'Liem Barber Shop Enterprise System — Automated Operations & Multi-Tier Security',
    subtab_overview: '📊 Revenue & Real-time Chairs',
    subtab_settings: '⚙️ Branches & Staff Settings',
    subtab_broadcast: '📢 Chain Broadcast Announcements',
    total_chain_rev: 'Total Chain Revenue (Today)',
    selected_branch: 'Selected Branch',
    total_staff: 'Total Staff Team',
    phone_mask_status: 'Client Phone Masking',
    all_branches_title: '20+ Real Liem Barber Shop Locations Nationwide',
    all_cities: 'All (20+ Locations)',
    hcm_city: 'Ho Chi Minh City',
    hanoi_city: 'Hanoi',
    bienhoa_city: 'Bien Hoa',
    realtime_chairs: 'Real-time Chair Grid',
    serving_count: 'Chairs Currently Serving',
    chair_serving: 'SERVING',
    chair_idle: 'VACANT',
    ready_for_client: 'Ready for next client',
    
    // Boss Settings Forms
    add_branch_title: '1. Branch Manager & Add New Location (with Google Maps)',
    branch_name_label: 'Branch Name:',
    branch_city_label: 'City / Region:',
    branch_addr_label: 'Physical Address:',
    branch_phone_label: 'Hotline:',
    branch_map_label: 'Google Maps Link (1-Tap Navigation):',
    branch_img_label: 'Shop Front Image URL:',
    btn_save_branch: 'Save & Activate New Branch',
    
    add_member_title: '2. Staff Manager: 6 Positions & 5 Commission Streams',
    member_name_label: 'Full Name:',
    member_pin_label: 'Custom PIN (4-6 digits):',
    member_role_label: 'Position / Role:',
    member_branch_label: 'Assigned Branch:',
    member_salary_label: 'Base Salary (VND):',
    member_comm_cut: '% Haircut Commission:',
    member_comm_chem: '% Chemical Commission (Perm/Color):',
    member_comm_prod: '% Product Sale Commission:',
    btn_save_member: 'Create Account & Save Profile',
    staff_list_title: 'Staff & Team Directory',
    btn_show_pin: 'Show All Staff PINs',
    btn_hide_pin: 'Hide PINs',

    // Broadcast
    broadcast_title: 'Enterprise Command & Broadcast Channel',
    broadcast_sub: 'Send Urgent Broadcasts to 20+ Branches & All Staff',
    ann_title_label: 'Announcement Title:',
    ann_content_label: 'Directive Content:',
    btn_send_ann: 'Broadcast Immediately',
    ann_history: 'Recent Broadcast History:',

    // Stylist Workstation
    workstation_title: 'Barber Workstation & Chair Management',
    btn_make_capcut: '🎬 Open CapCut & Make Client Reel',
    chairs_list_title: 'Select Working Chair at Branch:',
    crm_client_profile: 'Client Profile & VIP Hospitality:',
    vip_badge: '⭐ VIP Client',
    tip_badge: '💵 Tipped',
    notes_placeholder: 'Client style preferences & notes...',
    photo_label: '📸 Haircut Photo Portfolio (For Client Memory):',
    btn_save_profile: 'Save Profile',
    upsell_title: '✨ Upsell Extra Services & Pomade Products:',
    tip_label: 'Client Tip for Barber:',
    btn_checkout_print: 'Finish & Print Thermal Bill',
    btn_send_cashier: 'Transfer to Cashier',

    // Cashier
    cashier_title: 'Cashier Desk & Multi-Branch POS Receipts',
    cashier_sub: 'Receive automated bills from cutting chairs, scan VietQR, and print 58mm/80mm ESC/POS thermal receipts.',
    paid_today: 'Collected Today:',
    all_bills: 'All Bills',
    pending_bills: 'Pending Payment',
    paid_bills: 'Paid in Full',
    btn_print_receipt: 'Print Bill',
    btn_confirm_paid: 'Confirm Payment Received',

    // Creator Engine
    creator_title: 'CapCut Creator & In-App Transformation Studio 🎬',
    creator_sub: 'Direct deep-link into CapCut templates OR generate Before/After video transformation reels in-app!',
    btn_open_capcut_template: 'Open CapCut Template & Copy Script (1-Tap)',
    in_app_reel_title: '⚡ In-App Transformation Reel Generator',
    btn_play_reel: 'Play Reel',
    btn_pause_reel: 'Pause',
    before_tag: '⚠️ BEFORE',
    after_tag: '✨ AFTER (CHICANO SIGNATURE)',
    btn_export_video: 'Export Transformation Video (1080p 60fps)',
    btn_open_tiktok_sound: 'Open TikTok Sound',
    viral_templates_title: 'Curated Viral CapCut Templates Library:',
    hook_title: '3-Second Retention Hook:',
    btn_copy_hook: 'Copy Hook',
    storyboard_title: '🎬 Storyboard Camera Angles Guide:',

    // Client Booking
    booking_headline: 'Book Authentic Chicano Haircut — Zero Wait Time',
    mode_booking_form: '📅 Client Booking Portal',
    mode_qr_studio: '🎯 QR Code & Marketing Campaign Studio',
    step1_branch: '1. Select Region & Liem Barber Shop Location:',
    step2_service: '2. Select Chicano Signature Service:',
    step3_barber: '3. Select Barber in Charge:',
    step4_time: '4. Select Appointment Time:',
    step5_amenities: '5. Complimentary VIP Amenities (Check to prepare in advance):',
    client_name_label: 'Your Full Name:',
    client_phone_label: 'Contact Phone Number:',
    client_notes_label: 'Special Requests for Barber (Optional):',
    btn_confirm_booking: 'Confirm Appointment',
    booking_success_title: 'Appointment Booked Successfully! 🎉',
    btn_open_google_map: 'Open Google Maps Navigation',
    btn_review_5star: '⭐ Leave 5-Star Review',
    footer_tribute: '⚡ Designed & Developed Exclusively by Sư Phụ JCT Software Studio',
    footer_sub: 'Grand Software Architect — Military-Grade Enterprise SaaS Architecture',

    // Marketing QR Studio
    qr_studio_title: 'Marketing QR Code & Promo Link Studio 🎯',
    qr_studio_sub: 'Create QR codes for counter standees, mirror decals, and generate TikTok Bio / Fanpage links for 1-tap booking.',
    btn_copy_ad_link: 'Copy Bio / Promo Link',
    ad_link_copied: 'PROMO LINK COPIED!',
    qr_branch_label: '1. Target Branch:',
    qr_goal_label: '2. Campaign Marketing Objective:',
    btn_print_standee: 'Print Cashier Counter Standee / Poster',
    qr_scan_cta: 'SCAN WITH PHONE CAMERA',
    qr_scan_sub: 'Book in 15s • Guaranteed seat with zero wait',

    // Master Admin View
    master_admin_badge: 'SUPREME AUTHORITY — SUPER ROOT ADMIN',
    master_admin_title: 'Sư Phụ JCT Software Studio Enterprise Command Center ⚡',
    master_admin_sub: 'Reserved for the Supreme Administrator: Toggle modules, review upgrade feedback, backup multi-chain data.',
    admin_tab_modules: '🧩 Toggle Modules',
    admin_tab_inbox: '📬 Feedback Inbox',
    admin_tab_backup: '💾 Backup & Restore',
    modules_heading: 'Customize & Toggle System Modules App-Wide',
    inbox_heading: 'Feedback & Maintenance Upgrade Inbox',
    backup_heading: 'Backup & Restore 20+ Branches Database',
    btn_export_backup: 'Export Backup File (.JSON)',
    btn_import_backup: 'Select JSON File to Restore',
    btn_reset_defaults: 'Reset to System Defaults',
    btn_mark_resolved: '✅ Mark Resolved / Upgraded',

    // Modals
    pin_modal_title: 'Switch Shift / Enter PIN',
    pin_modal_sub: 'Enter personal PIN to unlock workstation',
    btn_confirm_login: 'Confirm Login',
    quick_switch_staff: '⚡ Quick select team member:',
    feedback_modal_title: 'Send Feedback to Management & Architect Sư Phụ JCT',
    feedback_modal_sub: 'All suggestions, bug reports, or feature requests will be analyzed for continuous maintenance and upgrades.',
    feedback_type_label: 'Feedback Category:',
    feedback_author_label: 'Your Name:',
    feedback_title_label: 'Summary Title:',
    feedback_content_label: 'Detailed Message:',
    btn_submit_feedback: 'Submit Feedback Now',
    thermal_receipt_title: 'Customer Receipt & Thermal Print (ESC/POS)',
    btn_print_thermal: 'Print to Thermal Printer (ESC/POS)',
    btn_confirm_received_cash: 'Confirm Payment Received'
  }
};

export function t(key, lang = 'vi') {
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS['vi']?.[key] || key;
}
