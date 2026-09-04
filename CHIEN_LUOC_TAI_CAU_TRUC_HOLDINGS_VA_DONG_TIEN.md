# BẢN ĐẠI GIẢI PHÁP CHIẾN LƯỢC DOANH NGHIỆP
## KẾ SÁCH TÁI CẤU TRÚC MÔ HÌNH HOLDINGS MẸ - CON & CHUẨN HÓA DÒNG TIỀN NỘP THUẾ 7%

* Tác giả định hướng chiến lược: Cao Nhật Thanh (Nguyên thành viên đồng hành cùng Liêm Barber Shop)
* Kính gửi: Anh Nguyễn Huỳnh Thanh Liêm (Nhà Sáng Lập & Chủ Tịch Liêm Barber Shop)
* Đơn vị phát triển công nghệ: Sư Phụ JCT Software Studio
* Hệ thống trực tuyến chính thức: https://liembarbershop-os.pages.dev
* Thời gian ban hành: Tháng 09/2026

---

```mermaid
graph TD
    subgraph CO_CHE_HOLDINGS_ME_CON [MÔ HÌNH HOLDINGS MẸ - CON: BỘ NÃO & TẤM KHIÊN BẢO VỆ]
        ME[🏛️ CÔNG TY MẸ: LIEM BARBER HOLDINGS<br>• Do Anh Liêm nắm giữ 100% cổ phần chi phối<br>• Sở hữu Logo Sacred Heart, Công thức Pomade, Hệ điều hành OS<br>• Thu tiền: Phí thương hiệu, Bán sỉ mỹ phẩm, Phí phần mềm]
        
        HKD1[💈 Cơ Sở Q.1: Hộ Kinh Doanh Độc Lập]
        HKD2[💈 Cơ Sở Q.3: Hộ Kinh Doanh Độc Lập]
        HKD3[💈 Cơ Sở Cầu Giấy: Hộ Kinh Doanh Độc Lập]
        HKDn[💈 20+ Cơ Sở Khác: Hộ Kinh Doanh Độc Lập]
        
        ME -->|Cấp quyền thương hiệu & Cung cấp OS| HKD1
        ME -->|Cấp quyền thương hiệu & Cung cấp OS| HKD2
        ME -->|Cấp quyền thương hiệu & Cung cấp OS| HKD3
        ME -->|Cấp quyền thương hiệu & Cung cấp OS| HKDn
    end

    subgraph DONG_TIEN_MINH_BACH [CHUẨN HÓA DÒNG TIỀN QUA REAL VIETQR]
        KHACH[Khách Cắt Tóc] -->|Quét mã Real VietQR| STK[Tài Khoản Trung Tâm Của Boss]
        STK -->|Chi trả tự động| LUONG[% Hoa Hồng Cho Thợ]
        STK -->|Trích nộp| THUE[Thuế 7% Theo Quy Định Pháp Luật]
        STK -->|Lợi nhuận ròng an toàn| BOSS[Két Sắt Của Anh Liêm]
    end
```

---

## I. BỐI CẢNH & 3 CẠM BẪY CHÍ MẠNG KHI CHUỖI PHÌNH TO LÊN 20+ TIỆM

Khi quy mô phát triển từ 1-2 tiệm lên hơn 20 chi nhánh khắp cả nước, việc duy trì cách thức quản lý truyền thống sẽ đẩy doanh nghiệp vào 3 rủi ro chí mạng:

### 1. Cạm bẫy 1: Rủi ro Thuế tập trung khi dồn 20 tiệm vào 1 công ty
* Nếu gom toàn bộ 20 chi nhánh vào một Công ty TNHH hoặc Công ty Cổ phần duy nhất, tổng doanh thu toàn chuỗi sẽ đạt từ **50 đến 100 tỷ đồng/năm**.
* Khi doanh thu vượt ngưỡng lớn, doanh nghiệp bắt buộc phải chịu sự thanh tra, kiểm toán thuế định kỳ từ Cục Thuế.
* **Nghịch lý đặc thù của ngành tóc:**
  * Thợ cắt tóc hưởng thu nhập theo % hoa hồng và nhận tiền mặt hàng ngày, doanh nghiệp không thể ký hợp đồng lao động đóng bảo hiểm xã hội đầy đủ cho 200+ nhân sự có biến động cao.
  * Chi phí thuê mặt bằng tại các vị trí đắc địa đa phần do chủ nhà cá nhân cho thuê và không xuất hóa đơn đỏ (hóa đơn VAT).
  * Hậu quả: Doanh nghiệp bị **thiếu hụt trầm trọng chi phí đầu vào hợp lệ**, dẫn đến nguy cơ bị truy thu thuế Thu nhập doanh nghiệp 20% trên toàn bộ khoản chi phí không chứng minh được, kèm tiền phạt chậm nộp lên tới nhiều tỷ đồng.

### 2. Cạm bẫy 2: Rủi ro pháp lý liên đới (Một điểm gãy kéo sập cả hệ thống)
* Khi toàn bộ chuỗi nằm chung trong một pháp nhân duy nhất: Nếu không may một chi nhánh ở xa gặp sự cố nghiêm trọng (hỏa hoạn, tranh chấp mặt bằng, vi phạm quy định y tế, thanh tra nguồn gốc mỹ phẩm nhập khẩu), cơ quan chức năng có quyền **phong tỏa tài khoản ngân hàng và tạm dừng giấy phép kinh doanh của cả công ty**.
* Điều này đồng nghĩa với việc 19 chi nhánh còn lại dù hoạt động chuẩn chỉnh cũng sẽ bị tê liệt hoàn toàn, đứt gãy dòng tiền của toàn bộ hệ sinh thái.

### 3. Cạm bẫy 3: Thất thoát dòng tiền và thợ "cắt chui"
* Khách thanh toán tiền mặt hoặc chuyển khoản trực tiếp vào số tài khoản cá nhân của thợ cắt tóc.
* Boss không thể kiểm soát được số lượng khách thực tế ngồi lên ghế, dẫn đến hiện tượng thất thoát doanh thu và mất cân bằng số liệu kế toán.

---

## II. KẾ SÁCH 1: TÁI CẤU TRÚC THEO MÔ HÌNH HOLDINGS MẸ - CON

Mô hình Holdings phân tách rõ ràng doanh nghiệp thành hai tầng độc lập: **Tầng Não Bộ (Nắm Giữ Tài Sản)** và **Tầng Chân Tay (Vận Hành Thực Địa)**.

```
+-------------------------------------------------------------------------+
|                  CÔNG TY MẸ: LIEM BARBER HOLDINGS CORP                  |
|  - Nắm giữ: 100% Bản quyền Logo Sacred Heart, Thương hiệu Liêm Barber   |
|  - Nắm giữ: Công thức độc quyền Liem Grooming & Hệ điều hành BarberPro  |
|  - Doanh thu: Phí bản quyền thương hiệu, Bán sỉ mỹ phẩm, Phí phần mềm   |
+-------------------------------------------------------------------------+
                                     |
           +-------------------------+-------------------------+
           |                                                   |
+------------------------------------+   +------------------------------------+
|  HỘ KINH DOANH 1 (Quận 1, TP.HCM)  |   |  HỘ KINH DOANH 2 (Ba Đình, Hà Nội) |
|  - Nộp thuế 7% theo doanh thu thực |   |  - Nộp thuế 7% theo doanh thu thực |
|  - Tự chịu trách nhiệm pháp lý     |   |  - Tự chịu trách nhiệm pháp lý     |
+------------------------------------+   +------------------------------------+
```

### 1. Tầng Não Bộ: Công ty Cổ phần Quản lý Thương hiệu Liêm Barber (Holdings)
* **Quyền sở hữu:** Do Anh Nguyễn Huỳnh Thanh Liêm nắm giữ tỷ lệ cổ phần chi phối tuyệt đối.
* **Chức năng:** Nắm giữ toàn bộ tài sản vô hình và giá trị cốt lõi của thương hiệu:
  * Văn bằng bảo hộ nhãn hiệu độc quyền: Tên gọi "Liêm Barber Shop", Logo "Trái Tim Thánh Tâm (Sacred Heart)".
  * Độc quyền sở hữu trí tuệ hệ thống phần mềm quản trị chuỗi BarberPro OS.
  * Độc quyền công thức sản xuất và phân phối dòng sản phẩm tạo kiểu Liem Grooming (Pomade, sáp vuốt tóc, dầu dưỡng râu).
* **Nguồn thu của Công ty Mẹ:**
  * Thu phí nhượng quyền / phí sử dụng thương hiệu định kỳ từ các chi nhánh.
  * Lợi nhuận từ việc bán sỉ mỹ phẩm, phụ kiện, đồng phục Chicano cho các cơ sở.
  * Thu phí dịch vụ hạ tầng công nghệ phần mềm.
* **Lợi ích chiến lược:** Công ty Mẹ **hoàn toàn không trực tiếp đứng ra cắt tóc**, không đứng tên hợp đồng thuê mặt bằng phức tạp. Do đó, tài sản vô giá là Thương hiệu Liêm Barber luôn nằm an toàn tuyệt đối trong "két sắt", không bao giờ bị đe dọa bởi rủi ro vận hành thực địa.

### 2. Tầng Chân Tay: Mạng lưới Hộ Kinh Doanh Cá Thể Độc Lập
* Mỗi chi nhánh (Quận 1, Quận 3, Biên Hòa, Cầu Giấy, Hoàn Kiếm...) được đăng ký hoạt động dưới hình thức một **Hộ Kinh Doanh Cá Thể riêng biệt** (do Quản lý chi nhánh, thợ kỳ cựu hoặc người thân tín đứng tên đại diện).
* **Tối ưu hóa nghĩa vụ thuế theo Thông tư 40/2021/TT-BTC:**
  * Dịch vụ cắt tóc, làm đẹp thuộc nhóm ngành nộp thuế trực tiếp **7% trên tổng doanh thu** (gồm 5% thuế GTGT và 2% thuế TNCN).
  * Hộ kinh doanh không bắt buộc phải thực hiện chế độ sổ sách kế toán phức tạp và không cần giải trình hóa đơn chứng từ đầu vào khắt khe như loại hình công ty TNHH/Cổ phần.
* **Thiết lập tường lửa ngăn chặn rủi ro (Legal Firewall):**
  * Mỗi chi nhánh là một thực thể pháp lý độc lập. Nếu một cơ sở gặp tranh chấp mặt bằng hoặc sự cố hành chính, trách nhiệm pháp lý chỉ giới hạn trong phạm vi cơ sở đó, **hoàn toàn không ảnh hưởng tới uy tín của Công ty Mẹ và các chi nhánh còn lại**.

---

## III. KẾ SÁCH 2: CHUẨN HÓA DÒNG TIỀN VÀ BẢO VỆ TÀI CHÍNH QUA REAL VIETQR

Để bảo đảm tính minh bạch, triệt tiêu thất thoát và tạo lập bằng chứng số liệu bảo vệ Anh Liêm trước cơ quan quản lý, hệ thống công nghệ vận hành theo quy trình khép kín:

```mermaid
sequenceDiagram
    autonumber
    actor Khach as 1. Khách Hàng
    actor Tho as 2. Bàn Thợ
    actor ThuNgan as 3. Quầy Thu Ngân
    actor OS as 4. Hệ Điều Hành OS
    actor Bank as 5. Tài Khoản Boss

    Khach->>Tho: 1. Hoàn tất dịch vụ cắt tóc
    Tho->>OS: 2. Bấm 'Bắn Bill Sang Thu Ngân' (Thợ tuyệt đối không tự thu tiền)
    ThuNgan->>OS: 3. Xác nhận đơn hàng & Chọn phương thức thanh toán
    OS->>Khach: 4. Hiển thị mã Real VietQR Động (Khớp đúng số tiền lẻ từng đồng)
    Khach->>Bank: 5. Quét mã chuyển khoản tức thì 0.1s
    Bank-->>OS: 6. Xác nhận dòng tiền đã vào tài khoản Trung tâm
    OS->>ThuNgan: 7. Mở khóa In Hóa Đơn Nhiệt ESC/POS trao tay khách
    OS-->>Tho: 8. Tự động ghi nhận lượt cắt & cộng % hoa hồng minh bạch
```

### Các trụ cột kiểm soát dòng tiền:
1. **Mã Real VietQR động chính xác từng đồng:**
   * Mã QR tự sinh theo từng bill thanh toán, chứa sẵn số tiền và mã hóa đơn duy nhất. Tiền chảy thẳng về tài khoản ngân hàng của Boss, loại bỏ hoàn toàn việc nhân viên đọc nhầm số tài khoản hoặc gian lận.
2. **Hóa đơn điện tử máy tính tiền minh bạch:**
   * Mỗi giao dịch đều được số hóa, lưu trữ thời gian thực và xuất hóa đơn in nhiệt trao tay cho khách hàng.
   * Khi cơ quan thuế kiểm tra số liệu doanh thu thực tế, Anh Liêm chỉ cần xuất báo cáo tổng hợp từ hệ thống OS. Số liệu doanh thu khớp hoàn toàn với sao kê tài khoản ngân hàng, chứng minh nghĩa vụ nộp thuế 7% đầy đủ và đúng pháp luật.

---

## IV. BẢNG SO SÁNH TRƯỚC VÀ SAU KHI ÁP DỤNG KẾ SÁCH

| Tiêu Chí Đánh Giá | Mô Hình Cũ (Gom Chung Hoặc Manh Mún) | Mô Hình Mới (Holdings & Chuẩn Hóa OS) |
| :--- | :--- | :--- |
| **Cấu trúc doanh nghiệp** | Gom chung 1 công ty hoặc để các tiệm tự phát. | **Công ty Mẹ nắm Thương hiệu + Hộ kinh doanh phân tán.** |
| **Rủi ro Thuế & Kiểm toán** | Doanh thu dồn cục 50-100 tỷ, thiếu hóa đơn đầu vào, nguy cơ bị phạt nặng. | **Nộp thuế 7% theo Hộ kinh doanh gọn nhẹ, đúng luật, 0 rủi ro.** |
| **An toàn pháp lý chuỗi** | 1 tiệm có sự cố có thể làm đóng băng cả chuỗi. | **Rủi ro khoanh vùng cục bộ, Thương hiệu Liêm Barber an toàn 100%.** |
| **Kiểm soát dòng tiền** | Thu tiền mặt lộn xộn, thợ tự nhận chuyển khoản. | **Real VietQR tự động đổ tiền về két Boss trong 0.1 giây.** |
| **Khả năng nhượng quyền** | Khó mở rộng vì sợ mất nghề và mất thương hiệu. | **Cơ chế Franchise Homies: Thợ cùng làm chủ nhưng Boss nắm bản quyền.** |

---

## V. LỘ TRÌNH 3 BƯỚC TRIỂN KHAI THỰC TẾ

1. **Bước 1 (Pháp lý & Sở hữu trí tuệ):**
   * Đăng ký bảo hộ toàn diện Logo Sacred Heart, tên thương hiệu Liêm Barber Shop và các công thức sản phẩm độc quyền dưới tên Công ty Cổ phần Quản lý Thương hiệu Liêm Barber.
   * Rà soát và hoàn thiện giấy phép Hộ kinh doanh cá thể cho từng chi nhánh hiện hữu.
2. **Bước 2 (Chuyển đổi số công nghệ):**
   * Triển khai đồng bộ Hệ điều hành **Liêm Barber Multi-Chain OS** cho toàn bộ 20+ chi nhánh.
   * Cài đặt mã Real VietQR kết nối trực tiếp với tài khoản ngân hàng trung tâm của Anh Liêm.
3. **Bước 3 (Vận hành & Nhân rộng):**
   * Đào tạo đội ngũ thợ và thu ngân tuân thủ quy trình "Thợ không tự thu tiền — Bắn bill qua quầy — Xuất hóa đơn chuẩn".
   * Kích hoạt cơ chế nhượng quyền nội bộ (Franchise Homies) để giữ chân tướng giỏi và mở rộng chuỗi an toàn, bền vững.

---

**KẾT LUẬN:**  
Kế sách tái cấu trúc này là nền tảng vững chắc giúp Liêm Barber Shop vừa tối ưu hóa nghĩa vụ thuế, vừa bảo vệ an toàn tuyệt đối cho tài sản của Anh Liêm, tạo bệ phóng đưa thương hiệu vươn tầm quốc tế trong giai đoạn 2026 - 2030!