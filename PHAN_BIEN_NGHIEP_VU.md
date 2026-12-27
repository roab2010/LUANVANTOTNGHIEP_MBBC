# CẨM NANG PHẢN BIỆN NGHIỆP VỤ — M.B.B.C CLOTHING STORE

> Tài liệu chuyên sâu **chỉ tập trung vào NGHIỆP VỤ, LUẬT KINH DOANH & CÂU HỎI VẶN VẸO** (không bàn code) để chuẩn bị cho buổi kiểm tra phản biện gắt vào Thứ 2. Mọi quy tắc và con số dưới đây đều khớp **100% với hệ thống thực tế** bạn đang chạy.

---

## 1. TỔNG QUAN BỨC TRANH NGHIỆP VỤ (NÓI TRONG 45 GIÂY)

Nếu hội đồng hỏi *"Hệ thống của em giải quyết bài toán nghiệp vụ gì?"*, bạn tóm tắt gọn theo **4 vòng khép kín**:

1. **Khách hàng & Mua sắm:** Đăng ký xác thực email OTP → Duyệt sản phẩm theo danh mục/màu/size → Săn/lưu voucher → Đặt hàng tính phí ship thực tế từ **Giao Hàng Nhanh (GHN)** → Thanh toán **COD** hoặc **VNPay**.
2. **Kho & Nguồn hàng:** Quản lý **Nhà cung cấp** → Nhập kho theo từng **Size + Màu** & giá vốn → Xuất kho nội bộ có lý do → Lưu toàn bộ vết biến động kho.
3. **Hậu mãi & Tín nhiệm:** Theo dõi đơn hàng → **Đánh giá sản phẩm** (có kiểm duyệt) → **Yêu cầu Đổi/Trả hàng** kèm ảnh minh chứng.
4. **Quản trị & Kiểm soát:** Duyệt đơn, duyệt đánh giá, duyệt đổi/trả, xem thống kê doanh thu/tồn kho và tra cứu **Nhật ký kiểm toán (Audit Log)** mọi thao tác thay đổi dữ liệu.

---

## 2. BỘ CÂU HỎI PHẢN BIỆN NGHIỆP VỤ "GẮT NHẤT" & CÁCH TRẢ LỜI TRÚNG Ý

### NHÓM A: TÀI KHOẢN, BẢO MẬT & ĐỐI TÁC (NCC / DANH MỤC)

**Câu 1: Tại sao bắt buộc khách hàng phải đăng nhập mới được mua hàng, sao không cho mua nhanh không cần tài khoản cho tiện?**
- **Trả lời dứt khoát:** Vì 4 ràng buộc nghiệp vụ cốt lõi của hệ thống:
  1. **Kiểm soát khuyến mãi:** Mỗi khách chỉ được dùng voucher theo giới hạn `perUserLimit` (ví dụ mã chào mừng chỉ 1 lần/người). Nếu cho khách vãng lai mua, 1 người có thể đặt 50 đơn với tên/SĐT bất kỳ để trục lợi mã giảm giá.
  2. **Theo dõi đơn & Thanh toán lại:** Đơn đặt xong gắn chặt vào chủ sở hữu để theo dõi trạng thái giao hàng, tải hóa đơn hoặc bấm thanh toán lại VNPay nếu lỡ lỗi mạng.
  3. **Điều kiện Đổi/Trả & Đánh giá thật:** Hệ thống chỉ cho phép đổi/trả và đánh giá trên **chính tài khoản đã mua và nhận hàng thành công**.
  4. **Chống đặt đơn rác:** Kết hợp xác thực OTP email (5 phút, gửi lại chờ 60s, giới hạn các đuôi email phổ biến uy tín) để hạn chế tài khoản ảo spam đơn hàng làm giam tồn kho.

**Câu 2: Nếu Nhà cung cấp ngừng hợp tác hoặc Danh mục không bán nữa, Admin bấm xóa thì dữ liệu sản phẩm cũ và lịch sử nhập kho có mất không?**
- **Trả lời:** **Không mất.** Hệ thống dùng cơ chế **Khóa / Ngừng hoạt động (Soft Delete — chuyển sang `inactive`)** thay vì xóa cứng khỏi cơ sở dữ liệu:
  - Nhà cung cấp bị khóa sẽ **không còn hiện** ở trang đối tác phía khách hàng và không chọn được khi tạo/nhập hàng mới.
  - Toàn bộ sản phẩm cũ và phiếu lịch sử nhập kho (`StockHistory`) trước đây vẫn giữ nguyên liên kết để phục vụ đối soát kế toán. Khi hợp tác lại có thể mở khóa bất kỳ lúc nào.
  - Tương tự với Danh mục: đổi tên danh mục thì hệ thống tự đồng bộ tên mới sang các sản phẩm đang thuộc danh mục đó; khóa danh mục thì ẩn khỏi menu khách hàng nhưng không làm mất sản phẩm.

---

### NHÓM B: SẢN PHẨM & QUẢN LÝ KHO HÀNG

**Câu 3: Một cái áo có tổng tồn kho là 10 cái, nhưng trong đó toàn là Size XL, khách vào đặt Size S thì hệ thống xử lý thế nào?**
- **Trả lời:** **Không cho đặt.** Tổng tồn kho `10 cái` chỉ để theo dõi tổng quan. Nghiệp vụ thực tế của hệ thống quản lý tồn kho **tới từng cặp `(Size, Màu sắc)`** (tồn tổng chỉ là phép cộng tự động từ tất cả các cặp Size/Màu đó). Khi khách chọn Size S, hệ thống kiểm tra tồn của đúng Size S – màu đó bằng `0` nên báo *Hết hàng* và chặn đặt mua.

**Câu 4: Khi sản phẩm thay đổi giá bán (ví dụ tăng từ 300k lên 350k), các đơn hàng cũ đã đặt hoặc hóa đơn cũ có bị nhảy theo giá mới không?**
- **Trả lời:** **Tuyệt đối không.** Theo nguyên tắc chứng từ thương mại, tại thời điểm tạo đơn hệ thống **chụp cứng (snapshot)** tên sản phẩm, đơn giá bán, size, màu, ảnh và thông tin khuyến mãi lưu thẳng vào chi tiết đơn hàng. Mọi thay đổi giá bán sau này chỉ áp dụng cho đơn hàng mới.

**Câu 5: Xuất kho thủ công khác gì với việc khách đặt mua làm giảm tồn kho? Làm sao chống nhân viên tự ý rút ruột kho?**
- **Trả lời:**
  - **Xuất bán hàng:** Tự động trừ kho khi có đơn hàng phát sinh và hoàn kho khi đơn bị hủy.
  - **Xuất kho thủ công (Admin):** Dùng cho nghiệp vụ nội bộ và bắt buộc chọn đúng 1 trong **4 lý do**: *Hàng lỗi/hư hỏng*, *Sử dụng nội bộ/chụp ảnh sản phẩm*, *Điều chỉnh tồn kho (kiểm kê)*, *Khác*. Không cho phép xuất vượt quá tồn hiện có.
  - **Kiểm soát trách nhiệm:** Mọi thao tác Nhập kho, Xuất kho hay sửa số lượng tồn đều sinh ra bản ghi **Lịch sử kho bất biến** (tồn trước → số lượng → tồn sau, giá nhập, người thực hiện, thời gian) và ghi vào **Nhật ký kiểm toán (Audit Log)** không cho sửa/xóa.

---

### NHÓM C: ĐẶT HÀNG, VẬN CHUYỂN GHN & THANH TOÁN VNPAY

**Câu 6: Tại sao quy định đơn tối thiểu 100.000₫? Phí vận chuyển GHN tính như thế nào và khách có thể sửa giá trên trình duyệt để mua rẻ không?**
- **Trả lời:**
  - Mức tối thiểu `100.000₫` (tổng tiền hàng) giúp tránh các đơn quá nhỏ gây lỗ chi phí đóng gói hộp signature và vận hành.
  - Phí vận chuyển được tính theo địa chỉ chuẩn 3 cấp (**Tỉnh/Thành → Quận/Huyện → Phường/Xã**) kết nối trực tiếp API của **Giao Hàng Nhanh (GHN)** dựa trên giá trị đơn hàng.
  - **Chống gian lận:** Mọi mức giá hiển thị trên giao diện chỉ để tham khảo; khi bấm xác nhận đặt hàng, máy chủ **tự tra cứu lại giá gốc sản phẩm, tự gọi lại GHN tính cước và tự tính lại số tiền giảm giá** trước khi chốt tổng tiền thanh toán.

**Câu 7: Khi khách hủy đơn (hoặc Admin hủy đơn do hết hàng), tồn kho và mã giảm giá xử lý sao? Nếu bấm hủy đi hủy lại nhiều lần có bị cộng nhầm lượt voucher không?**
- **Trả lời:**
  - Khi đơn chuyển sang **`Đã hủy` (`cancelled`)**, hệ thống tự động:
    1. **Hoàn tồn kho** vào đúng cặp `(Size, Màu)` của từng sản phẩm trong đơn.
    2. **Hoàn lại 1 lượt dùng voucher** (giảm `usedCount` đi 1) nếu đơn đó có dùng khuyến mãi.
  - **Chống hoàn trùng:** Hệ thống lưu vết từng lượt dùng voucher theo trạng thái **`Đã dùng` (`Used`) → `Đã hoàn` (`Restored`)**. Chỉ những lượt đang ở `Used` mới được hoàn 1 lần duy nhất, nên không bao giờ xảy ra lỗi hoàn cộng dồn nhiều lần.

**Câu 8: Khách đặt đơn chọn VNPay nhưng sang trang ngân hàng lại bấm Hủy hoặc rớt mạng, vậy đơn hàng và tồn kho lúc đó tính sao?**
- **Trả lời:**
  - Khi tạo đơn VNPay, hệ thống tạo đơn ở trạng thái **`Chờ xác nhận` + `Chưa thanh toán`** và giữ chỗ tồn kho trước (để tránh trường hợp khách đang thanh toán thì người khác mua mất cái áo cuối cùng).
  - Nếu giao dịch thất bại/hủy: đơn vẫn chưa thanh toán; khách có thể vào **Đơn hàng của tôi** bấm **"Thanh toán VNPay ngay"** để trả lại, hoặc hủy đơn để giải phóng tồn kho ngay lập tức.

**Câu 9: Làm sao biết giao dịch VNPay là thật chứ không phải khách tự gõ đường dẫn báo thành công? Và tại sao Admin không được phép bấm nút "Đổi" trạng thái thanh toán cho đơn VNPay?**
- **Trả lời:**
  - Mọi kết quả VNPay trả về đều kèm **chữ ký điện tử (Checksum)** và số tiền giao dịch. Hệ thống kiểm tra chữ ký khớp với khóa bí mật của shop và số tiền khớp 100% giá trị đơn hàng rồi mới tự động chuyển sang `Đã thanh toán`, đồng thời lưu lại **Mã giao dịch VNPay** và **Mã ngân hàng** để đối soát.
  - **Vì sao Admin không tự đổi trạng thái thanh toán đơn VNPay:** Giao dịch VNPay đã có chứng từ tự động từ cổng thanh toán; nếu cho Admin bấm đổi thủ công từ *Đã thanh toán* về *Chưa thanh toán* sẽ làm sai lệch đối soát tài chính. Quyền đổi thủ công chỉ giữ cho đơn **COD** (khi shipper thu tiền mặt về nộp).

---

### NHÓM D: KHUYẾN MÃI & VOUCHER (PHẦN DỄ BỊ VẶN NHẤT!)

**Câu 10: Khách có 2 mã voucher và đồng thời có chương trình giảm giá tự động của shop, khách đòi áp dụng cả 2–3 cái cho 1 đơn được không?**
- **Trả lời:** **Không.** Chính sách của cửa hàng là **tuyệt đối không cộng dồn khuyến mãi** (mỗi đơn tối đa 1 ưu đãi) để bảo vệ biên lợi nhuận:
  - Nếu khách không nhập/chọn mã cụ thể → hệ thống tự so sánh chọn ưu đãi **tự động** giảm nhiều tiền nhất.
  - Nếu khách chủ động nhập/chọn 1 voucher → hệ thống áp đúng voucher đó (nếu đủ điều kiện), thay thế ưu đãi tự động.

**Câu 11: Chương trình giảm `15%` cho danh mục `Áo` (tối đa `100k`, đơn tối thiểu `400k`). Khách mua 1 Áo `300k` + 1 Nón `200k` + phí ship `30k` (Tổng `530k`). Vậy khách được giảm bao nhiêu tiền?**
- *(Câu này thầy cô hay cho bài toán tính nhẩm trực tiếp — trả lời chuẩn 3 bước sau là lấy điểm tuyệt đối!)*:
  1. **Kiểm tra đơn tối thiểu:** So với tổng tiền hàng (`300k + 200k = 500k`), không tính phí ship → `500k >= 400k` → **Đủ điều kiện**.
  2. **Tính số tiền giảm:** Khuyến mãi chỉ áp dụng cho danh mục `Áo`, nên chỉ tính `15%` trên `300k` tiền áo (`300k × 15% = 45k`), **không giảm trên tiền Nón (`200k`) và không giảm trên phí ship (`30k`)**.
  3. **Kiểm tra trần giảm tối đa:** `45k <= 100k` → Khách được giảm **`45.000₫`**. Tổng thanh toán: `(500k - 45k) + 30k = 485.000₫`.

**Câu 12: Phân biệt "Ưu đãi tự động" và "Mã Voucher" trong hệ thống của em? Tại sao "Ưu đãi tự động" lại không cần bấm lưu vào ví?**
- **Trả lời:**
  - **Ưu đãi tự động:** Là khuyến mãi toàn sàn/theo nhóm hàng do shop chạy sẵn; bất kỳ đơn nào đạt điều kiện sẽ tự động được đề xuất và giảm ngay ở bước thanh toán nên khách không cần phải đi lấy mã hay lưu vào ví.
  - **Mã Voucher:** Là mã ưu đãi riêng (`WELCOME10`...) có tính chất săn mã/giới hạn theo người (`perUserLimit`), khách vào *Kho ưu đãi* thực hiện thao tác xé vé để lưu vào *Kho voucher của tôi* (hoặc nhập tay lúc thanh toán). Việc tách bạch 2 loại giúp khách không bị rối ví và giữ đúng giá trị của thao tác "lấy mã".

**Câu 13: Tại sao một chương trình chưa tới ngày hết hạn trên lịch mà trạng thái vẫn báo `Hết hạn`?**
- **Trả lời:** Một chương trình chỉ ở trạng thái `Đang hoạt động` khi thỏa đồng thời **2 điều kiện**: còn trong khung thời gian (`startAt` đến `endAt`) **VÀ** tổng lượt dùng chưa chạm giới hạn (`usedCount < usageLimit`). Chỉ cần hết lượt trước ngày kết thúc thì hệ thống tự động chuyển sang `Hết hạn` (nếu muốn mở lại, Admin vào sửa tăng giới hạn lượt hoặc gia hạn ngày kết thúc).

---

### NHÓM E: ĐÁNH GIÁ & ĐỔI / TRẢ HÀNG

**Câu 14: Làm sao ngăn tình trạng đối thủ hoặc tài khoản ảo vào đánh giá 1 sao phá shop, hoặc khách tự đánh giá rồi sửa bậy?**
- **Trả lời:** Với 3 lớp kiểm soát:
  1. **Mua thật mới được đánh giá:** Chỉ tài khoản có đơn hàng ở trạng thái **`Đã giao thành công` (`delivered`)** chứa đúng sản phẩm đó mới có quyền đánh giá (mỗi đơn chỉ đánh giá 1 lần cho sản phẩm đó).
  2. **Kiểm duyệt trước khi hiển thị:** Đánh giá mới gửi **hoặc sau khi khách sửa lại** đều tự động đưa về trạng thái **`Chờ duyệt`**. Chỉ đánh giá được Admin duyệt (`APPROVED`) mới hiển thị công khai và được tính vào điểm sao trung bình của sản phẩm.
  3. **Bảo vệ riêng tư:** Tên người đánh giá khi hiển thị công khai được che một phần ký tự.

**Câu 15: Quy trình xử lý khi khách nhận hàng bị thiếu món, sai size hoặc lỗi sản xuất diễn ra như thế nào? Khách thanh toán VNPay thì hoàn tiền thế nào?**
- **Trả lời:**
  - **Bước 1 (Khi nhận):** Khách có quyền **đồng kiểm ngoại quan** khi nhận hàng COD.
  - **Bước 2 (Tạo phiếu trực tuyến):** Nếu đơn đã giao thành công (`delivered`), khách vào *Đơn hàng của tôi* gửi yêu cầu **Đổi hàng** (đổi sang size/màu khác) hoặc **Trả hàng & Hoàn tiền** kèm tối đa 5 ảnh minh chứng và mô tả lý do. Mỗi đơn chỉ được mở **1 phiếu đang hoạt động** tại một thời điểm để tránh xử lý trùng.
  - **Bước 3 (4 bước minh bạch):** `Chờ tiếp nhận` (khách được hủy nếu đổi ý) → `Shop đã duyệt` (hướng dẫn gửi hàng về kho) → `Đang kiểm tra kho` → `Hoàn tất` (gửi hàng mới hoặc hoàn tiền theo đúng giá mua của sản phẩm trả; trường hợp không đạt điều kiện shop từ chối và ghi rõ lý do).
  - **Về hoàn tiền:** Hệ thống tính sẵn số tiền hoàn theo giá thực tế lúc khách mua từng sản phẩm trả về; quy trình hoàn tiền thực hiện đối soát chuyển khoản ngân hàng qua thông tin tài khoản khách cung cấp trên phiếu (vì VNPay Sandbox hạn chế API hoàn tự động theo phân quyền/IP merchant).

---

## 3. VŨ KHÍ TỐI THƯỢNG: CÁC ĐIỂM HẠN CHẾ TỰ NHẬN DIỆN (GIÁM KHẢO HỎI XOÁY THÌ DÙNG)

Khi giảng viên hỏi gắt kiểu *"Hệ thống của em còn lỗ hổng nghiệp vụ nào không? Nếu triển khai thật cho doanh nghiệp cần bổ sung gì?"*, tuyệt đối **không trả lời "Dạ đầy đủ hết rồi ạ"**. Hãy chủ động trả lời **3 điểm thực tế sau** — hội đồng sẽ đánh giá bạn hiểu sâu bài toán kinh doanh thật:

1. **Thống kê doanh thu & Lợi nhuận ròng:**
   - *Hiện tại:* Hệ thống cộng doanh thu dựa trên tổng tiền các đơn `Đã giao thành công`, chưa trừ ngược lại phần tiền đã hoàn từ các phiếu `Trả hàng hoàn tất`, và mới tính doanh thu bán ra chứ chưa trừ *giá vốn + chi phí khuyến mãi* thành báo cáo lợi nhuận ròng theo kỳ.
2. **Thời hạn đổi/trả & Tự động hủy đơn VNPay quá hạn:**
   - *Hiện tại:* Đã kiểm tra điều kiện đơn phải `delivered` và không có phiếu trùng, nhưng **chưa khóa trần số ngày kể từ ngày giao** (ví dụ quy định chỉ cho đổi/trả trong 7 hoặc 30 ngày từ `deliveredAt`). Ngoài ra, đơn VNPay đặt xong nhưng bỏ ngang chưa thanh toán cần có tác vụ tự động hủy sau 15–30 phút để trả lại tồn kho, tránh khách tạo nhiều đơn ảo giữ hàng.
3. **Hoàn tiền tự động qua cổng thanh toán & Lịch sử giữ hàng:**
   - *Hiện tại:* Môi trường đồ án dùng VNPay Sandbox cho luồng thu tiền và hoàn tiền đối soát ngân hàng qua phiếu `ReturnRequest`; khi lên thực tế ký hợp đồng merchant thật với VNPay sẽ bật thêm API hoàn tiền tự động (toàn phần `02` / một phần `03`) để hoàn thẳng về thẻ/ví gốc của khách.

---

## 4. MẸO PHẢN XẠ KHI BỊ HỘI ĐỒNG VẶN TRỰC TIẾP

- **Đừng trả lời vòng vo hay nói "chắc là..."**: Nếu quy tắc có trong web (ví dụ: *đơn tối thiểu 100k, giảm tối đa, không cộng dồn voucher, 1 phiếu đổi/trả đang chạy/đơn, khóa mềm NCC*), hãy nói **con số & điều kiện dứt khoát**.
- **Nếu thầy cô đưa tình huống biên chưa xử lý (ví dụ: *"Khách mua 6 tháng trước giờ đòi trả thì hệ thống em có chặn không?"*):**
  Đừng chống chế là "có" khi hệ thống chưa chặn! Hãy trả lời thẳng theo công thức 2 vế:
  > *"Dạ thưa thầy/cô, hiện tại hệ thống của em mới ràng buộc đơn phải ở trạng thái Đã giao thành công và mỗi đơn chỉ tạo 1 phiếu đang hoạt động, còn việc tự động chặn quá hạn 7 ngày hay 30 ngày kể từ lúc giao là điểm em ghi nhận cần bổ sung ở bước kiểm tra điều kiện tạo phiếu ạ."*
  → Giám khảo cực kỳ tôn trọng sự trung thực + tư duy nghiệp vụ chuẩn xác này!

