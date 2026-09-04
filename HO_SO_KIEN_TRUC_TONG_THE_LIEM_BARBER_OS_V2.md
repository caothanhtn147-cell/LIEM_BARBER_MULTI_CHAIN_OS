# BẢN ĐẶC TẢ KIẾN TRÚC TOÀN DIỆN & HỒ SƠ NÂNG CẤP HỆ THỐNG
## LIEM BARBER SHOP MULTI-CHAIN & CREATOR OS (v2.1 MASTER SUPER ADMIN & FEEDBACK HUB EDITION)
*Nhà Sáng Lập & Kiến Trúc Sư Trưởng Toàn Năng: Sư Phụ JCT Software Studio*  
*Thương hiệu áp dụng: LIEM BARBER SHOP — Haircut & Shave (SINCE 2015)*

---

### 🏛️ I. TỔNG QUAN HỆ THỐNG & ĐỊNH VỊ THƯƠNG HIỆU
* **Thương hiệu**: LIEM BARBER SHOP (Thương hiệu Barber đầu tiên tại Việt Nam — SINCE 2015).
* **Bản sắc thị giác (Brand Identity)**: Dark Gothic, Chicano Vintage Tattoo Art, Vàng Đồng Vintage kết hợp Đen Nhám.
* **Quy mô mạng lưới**: 20+ Cơ sở thực tế bao phủ **TP.HCM (15 chi nhánh)**, **Hà Nội (5 chi nhánh)**, **Biên Hòa — Đồng Nai (1 chi nhánh)**.
* **Mô hình kiến trúc**: **Local-First PWA Single-File Native (320KB)**, Zero-Dependency, lưu trữ bền vững 100% bằng Dual-Layer Auto-Hydration Storage (LocalStorage + IndexedDB).

---

### 👑 II. ĐẶC QUYỀN MỚI: QUYỀN LỰC TỐI CAO & HÒM THƯ GÓP Ý NÂNG CẤP (v2.1)

#### 1. Bảng Điều Khiển Tối Cao Sư Phụ JCT (Master Super Admin Panel)
* **Mã PIN Tối Cao**: `999999` (Truy cập quyền Root tối cao).
* **Tùy biến Bật / Tắt các Module (Dynamic Feature Flags)**:
  * Cho phép người cầm quyền cao nhất gạt công tắc ẩn/hiện bất kỳ phân hệ nào:
    * `[ON/OFF]` Phân hệ Boss HQ & Quản Trị Chuỗi.
    * `[ON/OFF]` Phân hệ Bàn Thợ & CRM Khách Hàng.
    * `[ON/OFF]` Phân hệ Bàn Thu Ngân & In Hóa Đơn Nhiệt.
    * `[ON/OFF]` Phân hệ CapCut Creator & In-App Reel Maker.
    * `[ON/OFF]` Phân hệ Khách Đặt Lịch Trực Tuyến.
    * `[ON/OFF]` Tính năng Mã Hóa Ẩn Số Điện Thoại (`090****567`).
    * `[ON/OFF]` Menu Tiện Ích Đón Tiếp Miễn Phí (Cafe, trà, khăn lạnh).
    * `[ON/OFF]` Tính năng Đánh Giá & Chấm Điểm 5 Sao.
* **Sao Lưu & Khôi Phục Dữ Liệu 1 Chạm (Database Backup & Restore Engine)**:
  * **Xuất File Sao Lưu (.JSON)**: Tải toàn bộ cấu hình 20+ chi nhánh, danh sách thợ, bảng giá và lịch sử giao dịch về máy tính.
  * **Nạp File Khôi Phục (.JSON)**: Nạp lại toàn bộ dữ liệu chỉ trong 1 giây khi đổi máy tính/iPad mới.
  * **Khôi Phục Mặc Định Gốc (Reset to Defaults)**: Đặt lại toàn bộ dữ liệu chuẩn của Sư Phụ JCT.

#### 2. Hòm Thư Ý Kiến Đóng Góp & Báo Lỗi Toàn Chuỗi (Universal Feedback Hub)
* Nút **"💡 Góp Ý Nâng Cấp"** tích hợp trên thanh điều hướng cho toàn bộ Thợ cắt tóc, Quản lý chi nhánh, Thu ngân và Khách hàng.
* Phân loại: Góp ý tính năng mới, Báo lỗi hệ thống, Tối ưu thao tác, Trải nghiệm khách hàng, Đề xuất vận hành.
* Dữ liệu gửi đi chuyển thẳng vào Hòm Thư Quản Trị của Sư Phụ JCT để AI cùng Sư Phụ phân tích nâng cấp và bảo trì hệ thống.

---

### 🔬 III. CHI TIẾT CÁC PHÂN HỆ VẬN HÀNH CHUỖI

#### 🏢 1. Phân Hệ Boss HQ & Quản Trị Chuỗi 20+ Chi Nhánh
* **Lọc khu vực & Giờ cao điểm**: Phân tầng theo TP.HCM / Hà Nội / Biên Hòa, biểu đồ phân tích khung giờ cao điểm (16h-20h) để điều phối ghế.
* **Quản lý Chi Nhánh**: Lưu ảnh mặt tiền thực tế cơ sở, tích hợp **Deep-Link Google Maps 1 Chạm** mở ứng dụng dẫn đường chính xác.
* **Quản lý Thành Viên & Phân Quyền (Staff & RBAC Engine)**:
  * Mã PIN tự do 4-6 số, có nút **Con Mắt (Ẩn/Hiện PIN)** để kiểm tra.
  * **6 Vị trí nhân sự chuyên biệt**: Senior Barber, Colorist & Perm Master, Cashier, Security & Hospitality, Store Manager, Manager & Barber.
  * **5 Luồng hoa hồng & Lương cứng**: Bán sản phẩm (%), Hóa chất (%), Công đầu cắt (%), Doanh thu (%), Lương cứng cơ bản (VNĐ).
* **Kênh Phát Lệnh Toàn Chuỗi (Broadcast Engine)**: Boss soạn thông báo/chỉ thị khẩn cấp, phát tức thì đến màn hình toàn bộ nhân viên 20+ cơ sở.
* **Social Proof Lãnh Đạo**: Nhúng link mạng xã hội của Nhà sáng lập (Anh Liêm Barber) để tăng độ uy tín.

#### ✂️ 2. Phân Hệ Bàn Thợ (Stylist Workstation) & CRM Khách Hàng
* **Smart Idle Lock**: Loại bỏ bộ đếm 60s phiền toái, thay bằng cơ chế khóa thông minh tùy biến.
* **Sổ tay CRM Khách Hàng**: Gắn nhãn **⭐ Khách VIP**, **💵 Có Tip**, Ghi chú sở thích/gu tóc của khách.
* **Lưu ảnh tác phẩm sau khi cắt**: Chụp và gắn link ảnh tác phẩm tóc trực tiếp vào hồ sơ khách để lần sau đến nhìn là nhớ ngay.
* **Upsell Dịch vụ & Sản phẩm**: Thêm sáp Pomade Suavecito, gôm xịt, cạo râu khăn nóng trực tiếp vào bill ghế.

#### 💵 3. Phân Hệ Thu Ngân & Xuất Hóa Đơn Nhiệt (Cashier & POS Receipt)
* **Hàng đợi hóa đơn tự động**: Tiếp nhận bill tự động từ các ghế cắt đẩy về bàn thu ngân.
* **Mô phỏng máy in nhiệt ESC/POS (58mm / 80mm)**: Định dạng chuẩn hóa đơn nhiệt sắc nét, có logo Liem Barber Shop, tên thợ, chi tiết dịch vụ và tiền tip.
* **Tích hợp VietQR Động**: Sinh mã VietQR có sẵn số tài khoản và đúng số tiền để khách quét chuyển khoản ngân hàng trong 3 giây.

#### 🎬 4. Phân Hệ CapCut Creator & In-App Transformation Reel Studio (Lõi Thực Chiến)
* **Direct-to-Template CapCut Deep Link**: Mở chính xác Template ID biến hình trên CapCut (`https://www.capcut.com/t/...`), thợ chỉ cần nhấn "Sử dụng mẫu" và thả 2 video Before/After vào là CapCut tự ghép beat nhạc và hiệu ứng.
* **Trình dựng In-App Video Reel Maker**: Nạp 1 ảnh Before + 1 ảnh After -> App tự động chạy hiệu ứng lướt sóng biến hình 60fps kèm nhạc Phonk Brazil và Watermark Liem Barber Shop.
* **Storyboard Góc Quay Chuẩn**: Hướng dẫn từng giây quay cận cảnh Before (0s-3s), lia tông đơ 45 độ (3s-7s), vuốt sáp Slow-mo 360 độ (7s-15s).

#### 📅 5. Phân Hệ Khách Booking Đẳng Cấp & Marketing QR Studio
* **Dropdown Phân Tầng Gọn Gàng**: Chọn Tỉnh/Thành -> Chọn Chi Nhánh -> Xem Google Maps.
* **Danh sách thợ chuẩn vai trò**: Phân loại Barber và Thợ Hóa Chất; Tôn vinh Sư Phụ JCT là *Kiến Trúc Sư Trưởng Toàn Năng* ở chân trang trang trọng.
* **Menu Tiện Ích Đón Tiếp Miễn Phí**: Khách tick chọn *Cafe đen/sữa đá, Trà thảo mộc cung đình, Nước suối lạnh, Bánh snack, Khăn lạnh thơm bạc hà*.
* **Đánh Giá 5 Sao & Nhận Xét**: Màn hình chấm điểm và phản hồi sau khi hoàn tất cắt tóc.
* **Marketing QR & Campaign Studio**: Tạo mã QR in Standee mica để bàn thu ngân, dán gương cắt tóc hoặc copy link rút gọn gắn Bio TikTok / Fanpage Facebook chạy quảng cáo.

#### 🌐 6. Tính Năng Toàn Cầu & Hạ Tầng Kỹ Thuật
* **Đa Ngôn Ngữ [ 🇻🇳 VN | 🇬🇧 EN ]**: Bộ chuyển đổi ngôn ngữ thời gian thực phục vụ khách nước ngoài và du khách quốc tế.
* **Zero-Knowledge Phone Masking**: Thợ chỉ thấy số ẩn `090****567`, Boss có toggle mở Full số bằng PIN `9999`.
* **Đóng gói Native Single-File**: 
  * `BarberPro_App_Zalo_Direct.html` (320KB) mở mượt 100% trên Zalo và Safari/Chrome di động.
  * `BarberPro_Full_Standalone.html` mở offline trên PC/iPad.
  * `Chay_BarberPro_OS.vbs` chạy ngầm cổng 5174 với 0% CMD đen.
