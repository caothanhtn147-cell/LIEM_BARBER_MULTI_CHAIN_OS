# LIEM BARBER SHOP MULTI-CHAIN OS (v5.7 MASTER ENTERPRISE EDITION)
### Hệ Điều Hành Quản Trị Chuỗi Barber Độc Quyền — Since 2015

[![License: MIT](https://img.shields.io/badge/License-Proprietary-gold.svg)](https://liembarbershop-os.pages.dev)
[![Architecture: E2EE Mesh](https://img.shields.io/badge/Security-AES--GCM--256-emerald.svg)](https://liembarbershop-os.pages.dev)
[![UI: 60fps Hardware Accelerated](https://img.shields.io/badge/Performance-60fps%20Fluid-amber.svg)](https://liembarbershop-os.pages.dev)
[![Production: Live Cloudflare](https://img.shields.io/badge/Production-Cloudflare%20Pages-blue.svg)](https://liembarbershop-os.pages.dev)

---

## 🏛️ TỔNG QUAN HỆ THỐNG (SYSTEM OVERVIEW)
**Liem Barber Shop Multi-Chain OS** là nền tảng quản trị chuỗi salon và tiệm cắt tóc cao cấp được thiết kế riêng biệt cho văn hóa Chicano Vintage & di sản Sacred Heart của nhà sáng lập **Nguyễn Huỳnh Thanh Liêm (Liêm Barber)**.

* **Chủ Tịch & Nhà Sáng Lập:** Nguyễn Huỳnh Thanh Liêm (Liêm Barber)
* **Tác Giả Định Hướng Chiến Lược:** Cao Nhật Thanh (Sư Phụ JCT Studio)
* **Hạ Tầng Trực Tuyến Live:**
  * ⚡ **Production Chính (Cloudflare Pages):** [https://liembarbershop-os.pages.dev](https://liembarbershop-os.pages.dev)
  * ⚡ **Production Dự Phòng (Cloudflare Workers):** [https://liembarbershop-os.caothanhtn147.workers.dev](https://liembarbershop-os.caothanhtn147.workers.dev)
  * 🌐 **Production Backup (Netlify):** [https://liembarbershop-os.netlify.app](https://liembarbershop-os.netlify.app)

---

## 💎 CÁC TRỤ CỘT CÔNG NGHỆ ĐỘT PHÁ (KEY CAPABILITIES)

```mermaid
graph TD
    A[LIÊM BARBER MULTI-CHAIN OS v5.7] --> B[1. BẢO MẬT QUÂN SỰ E2EE 0đ]
    A --> C[2. REAL VIETQR & MÁY TÍNH TIỀN]
    A --> D[3. ĐÀI RADIO LIVE 10 TRẠM TOÀN CẦU]
    A --> E[4. TIỆN ÍCH ĐÓN TIẾP 0đ DYNAMIC CRUD]
    A --> F[5. BÀN THỢ WEBP & SMART CRM]
    A --> G[6. ĐÀI DANH VỌNG & PHÂN QUYỀN PIN]

    B --> B1[• Chuẩn AES-GCM-256 WebCrypto API<br>• Đồng bộ đa thiết bị 0.05s không qua máy chủ trung gian]
    C --> C1[• Mã VietQR động khớp từng đồng lẻ<br>• Tiền về thẳng két Boss • Linh hoạt tiền mặt]
    D --> D1[• 10 Trạm Live 24/7: Mỹ, Nhật Bản, Rio Samba Nam Mỹ, Anh, Pháp<br>• Danh sách cuộn tinh gọn trên Phone]
    E --> E1[• Thêm/Sửa/Xóa nước uống, khăn lạnh 0đ<br>• Áp dụng riêng từng cơ sở hoặc toàn bộ 20+ chi nhánh]
    F --> F1[• Nén ảnh Canvas WebP <50KB<br>• Ghi nhớ form tóc, bảo hành 3 ngày]
    G --> G1[• PIN 999999 Boss Tổng • PIN 1001 Thợ • PIN 2001 Thu Ngân<br>• Tôn vinh Bảng Vàng thợ giỏi hàng tháng]
```

---

## 📂 CẤU TRÚC THƯ MỤC DỰ ÁN (PROJECT STRUCTURE)

```
BARBERPRO_CREATOR_OS/
├── src/
│   ├── components/          # Navbar, ChicanoRadio, RealQRCode, Modals...
│   ├── views/               # ClientBooking, StylistWorkstation, Cashier, BossDashboard, MasterAdmin...
│   ├── data/                # MockData, Branches, Users, Amenities, Services...
│   ├── utils/               # E2EE Security, SyncEngine, Canvas WebP Compressor, SoundFX...
│   ├── App.jsx              # Core Workspace Controller (State Lifting & Mesh Sync)
│   └── main.jsx             # React 18 Root Entry
├── dist/                    # Single-File Production Build (dist/index.html)
├── public/                  # PWA Manifest, Sacred Heart Icons (192, 512, Apple Touch)
├── BarberPro_App_Zalo_Direct.html      # Bản Standalone chạy độc lập qua Zalo/Web
├── BarberPro_App_Zalo_Trial_45Days.html # Bản dùng thử 45 ngày (Key: JCT-TRIAL-45DAYS-8899)
├── Liem_Barber_Radio_Standalone.html    # Máy nghe nhạc Chicano Radio độc lập 10 trạm Live
├── HUONG_DAN_SU_DUNG_BARBERPRO_OS.md   # Cẩm nang vận hành toàn tập 10 chương chuẩn tiếng Việt
├── CHIEN_LUOC_TAI_CAU_TRUC_HOLDINGS_VA_DONG_TIEN.md # Kế sách thuế 7% & Holdings Mẹ - Con
└── package.json             # Vite, React, Lucide Icons, TailwindCSS
```

---

## 🚀 CÁCH CÀI ĐẶT & CHẠY LOCAL (DEVELOPMENT & BUILD)

```bash
# 1. Cài đặt các thư viện phụ thuộc
npm install

# 2. Khởi chạy máy chủ phát triển cục bộ
npm run dev

# 3. Đóng gói Production Single-File siêu tối ưu
npm run build
```

---

## 👑 BẢN QUYỀN & DI SẢN (COPYRIGHT & HERITAGE)
* **Thương hiệu:** Liêm Barber Shop — Since 2015.
* **Biểu tượng:** Trái Tim Thánh Tâm (Sacred Heart Logo).
* **Định hướng chiến lược & Công nghệ:** Sư Phụ JCT & Cao Nhật Thanh.
* *Respect & Loyalty Forever!*