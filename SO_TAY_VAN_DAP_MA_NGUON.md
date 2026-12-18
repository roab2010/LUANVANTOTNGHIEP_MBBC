# SỔ TAY VẤN ĐÁP & LÀM CHỦ MÃ NGUỒN — DỰ ÁN M.B.B.C (`QuanLyBanHangBC`)

> Tài liệu này được biên soạn **bám sát 100% mã nguồn thực tế** trong `d:\QuanLyBanHangBC` để giúp bạn trả lời trọn vẹn mọi câu hỏi của giảng viên về kiến trúc, tổ chức mã nguồn, luồng dữ liệu, logic nghiệp vụ, ngoại lệ và tự đánh giá tính hợp lý của hệ thống.

---

## PHẦN 1: KIẾN TRÚC TỔNG THỂ & CẤU TRÚC MÃ NGUỒN

### 1.1. Mô hình kiến trúc tổng thể (3 tầng tách biệt Client – Server – Database)

Dự án chạy theo kiến trúc **Client – Server qua RESTful API** (tách hoàn toàn giao diện và xử lý nghiệp vụ):

```mermaid
flowchart LR
  User["Trình duyệt (React SPA)"] -->|"1. User thao tác UI"| Ctx["Context & Pages (client/src)"]
  Ctx -->|"2. Axios + Bearer JWT (api.js)"| Route["Express Routes (/api/...)"]
  Route -->|"3. Auth / Role / Multer"| Mid["Middleware (authMiddleware, roleMiddleware)"]
  Mid -->|"4. Điều phối nghiệp vụ"| Ctrl["Controllers (server/controllers)"]
  Ctrl -->|"5. Logic dùng chung & API ngoài"| Svc["Services / Utils (GHN, VNPay, Promo, PDF, Email)"]
  Ctrl -->|"6. Mongoose ODM"| DB[("MongoDB Atlas (12 Collections)")]
```

- **Frontend (`client/`):** React + Vite (SPA), định tuyến bằng `react-router-dom` trong [App.jsx](file:///d:/QuanLyBanHangBC/client/src/App.jsx), chia sẻ trạng thái toàn cục bằng `AuthContext` & `CartContext`, gọi API tập trung qua Axios instance ở [api.js](file:///d:/QuanLyBanHangBC/client/src/services/api.js) (tự gắn `Authorization: Bearer <token>` từ `localStorage` và tự đẩy về `/login` nếu bị `401` hoặc tài khoản bị khóa `403`).
- **Backend (`server/`):** Node.js + Express (`server/server.js`), tổ chức theo mô hình phân lớp **Route → Middleware → Controller → Service/Util → Model**:
  - **Routes (`server/routes/`):** Khai báo endpoint URL, gắn middleware kiểm tra token/role/upload file (`multer`), chỉ gọi hàm trong Controller.
  - **Middleware (`server/middleware/`):** `authenticateToken` (bắt buộc đăng nhập + kiểm tra `status !== 'deleted'/'blocked'`), `optionalAuth` (cho phép cả khách vãng lai như lúc đặt hàng/xem khuyến mãi), `requireAdmin` (chỉ cho `role === 'admin'`).
  - **Controllers (`server/controllers/`):** Nhận `req`, kiểm tra đầu vào, xử lý luồng nghiệp vụ, gọi Model/Service và trả JSON thống nhất `{ success, message, data }`.
  - **Services & Utils (`server/services/`, `server/utils/`):** Tách logic phức tạp hoặc tích hợp bên thứ 3 ra khỏi Controller để tái sử dụng (`promotionEngine.js`, `ghnService.js`, `pdfService.js`, `emailService.js`, `activityLogService.js`, `vnpay.js`).
  - **Models (`server/models/`):** 12 Mongoose Schema định nghĩa cấu trúc dữ liệu, ràng buộc validation, hook (`pre-save`) và index trong MongoDB.

> [!TIP]
> **Câu chốt ăn điểm khi thầy hỏi tổng quan:**
> *"Thưa thầy, hệ thống của em tách làm 2 ứng dụng độc lập: Frontend React chạy SPA gọi API sang Backend Express theo chuẩn RESTful, giao tiếp JSON qua Axios có Interceptor gắn JWT. Bên Backend phân lớp rõ Route → Middleware phân quyền → Controller xử lý nghiệp vụ → Service tách logic dùng chung/bên thứ 3 → Mongoose Model làm việc với MongoDB."*

---

### 1.2. Bản đồ thư mục thực tế (Chỉ đâu biết đó)

| Thư mục / File | Chứa cái gì? | Ghi nhớ nhanh khi thầy hỏi |
| :--- | :--- | :--- |
| `client/src/App.jsx` | Khai báo toàn bộ đường dẫn URL | Gắn `ProtectedRoute` cho `/my-vouchers` và `/admin/*` |
| `client/src/context/` | State dùng chung toàn app | `AuthContext.jsx` (user, token), `CartContext.jsx` (giỏ hàng, modal) |
| `client/src/services/` | Lớp gọi HTTP sang Backend | `api.js` (cấu hình Axios + Interceptor) + 14 file `*Api.js` theo từng module |
| `client/src/pages/customer/` | Giao diện khách hàng | `CustomerHome.jsx`, `CategoryPage.jsx`, `ProductDetailPage.jsx`, `PromotionsCenterPage.jsx`, `MyVouchersPage.jsx`, `VnpayReturnPage.jsx` |
| `client/src/pages/admin/` | Giao diện quản trị | Chia theo thư mục nghiệp vụ: `products/`, `categories/`, `suppliers/`, `orders/`, `returns/`, `promotions/`, `customers/`, `reviews/`, `statistics/`, `activityLogs/`, `warehouse/` |
| `client/src/components/` | Component dùng lại | `StoreHeader.jsx`, `StoreModals.jsx` (giỏ hàng + checkout), `ProtectedRoute.jsx`, `customer/*` |
| `server/server.js` | Điểm khởi động Backend | Kết nối MongoDB, bật `cors`, `express.json()`, gắn 14 nhóm `/api/*` |
| `server/middleware/` | Kiểm tra quyền trước Controller | `authMiddleware.js` (`authenticateToken`, `optionalAuth`), `roleMiddleware.js` (`requireAdmin`) |
| `server/models/` | 12 bảng (Collections) MongoDB | `User`, `Category`, `Supplier`, `Product`, `StockHistory`, `Order`, `Promotion`, `PromotionUsage`, `UserSavedPromotion`, `ReturnRequest`, `Review`, `ActivityLog` |
| `server/services/` & `utils/` | Nghiệp vụ lõi & API ngoài | `promotionEngine.js`, `ghnService.js`, `vnpay.js`, `pdfService.js`, `emailService.js`, `activityLogService.js` |

---

## PHẦN 2: TRẢ LỜI "6 CÂU HỎI VÀNG" CHO TỪNG CHỨC NĂNG CHÍNH

Thầy dặn rất rõ: **với mỗi chức năng, phải trả lời được 6 ý**:
*(1) Dữ liệu bắt đầu từ đâu → (2) Đi qua thành phần nào → (3) Logic nằm ở đâu → (4) Lưu DB thế nào → (5) Hợp lý chưa → (6) Xử lý ngoại lệ đủ chưa*.

Dưới đây là phần giải phẫu chi tiết 7 chức năng quan trọng nhất của hệ thống để bạn học và đối chiếu trực tiếp vào file code:

---

### 2.1. Đăng nhập, Đăng ký OTP & Phân quyền (`JWT` + `ProtectedRoute`)

1. **Dữ liệu bắt đầu từ đâu?**
   - Form đăng nhập tại [LoginPage.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/auth/LoginPage.jsx) (`email`, `password`) hoặc Form đăng ký [RegisterPage.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/auth/RegisterPage.jsx) + [RegisterValidationForm.jsx](file:///d:/QuanLyBanHangBC/client/src/components/auth/RegisterValidationForm.jsx), xác minh OTP tại [OtpVerificationModal.jsx](file:///d:/QuanLyBanHangBC/client/src/components/auth/OtpVerificationModal.jsx).
2. **Đi qua những thành phần nào?**
   - `LoginPage` → `AuthContext.login()` ([AuthContext.jsx](file:///d:/QuanLyBanHangBC/client/src/context/AuthContext.jsx#L52-L61)) → `api.post('/auth/login')` → `authRoutes.js` → `authController.js` (`login` / `register` / `verifyOtp` / `resendOtp`) → `emailService.js` (gửi OTP) → `User.js`.
   - Khi mở lại trang: `AuthContext` chạy `useEffect` gọi `GET /api/auth/me` → qua `authenticateToken` ([authMiddleware.js](file:///d:/QuanLyBanHangBC/server/middleware/authMiddleware.js#L5-L46)) để lấy thông tin user hiện tại.
3. **Logic nghiệp vụ nằm ở đâu?**
   - Đăng ký: kiểm tra email hợp lệ, băm mật khẩu bằng `bcryptjs`, gán cứng `role: 'customer'`, tạo OTP 6 số hết hạn 5 phút và gửi qua Gmail SMTP (`emailService.js`).
   - Đăng nhập: so sánh mật khẩu hash, kiểm tra `isEmailVerified`, kiểm tra `status === 'blocked'`/`'deleted'`, ký JWT bằng `JWT_SECRET`.
   - Chặn route Frontend: [ProtectedRoute.jsx](file:///d:/QuanLyBanHangBC/client/src/components/ProtectedRoute.jsx#L13-L41) kiểm tra `isAuthenticated` và `user.role === role`.
4. **Lưu xuống DB thế nào?**
   - Lưu vào collection `users` qua [User.js](file:///d:/QuanLyBanHangBC/server/models/User.js): lưu `password` đã hash (không bao giờ lưu mật khẩu thô), `emailOtp`, `emailOtpExpires`, `isEmailVerified`, `status`.
5. **Cách hiện thực hiện tại có hợp lý chưa?**
   - **Hợp lý:** Không tin tưởng check role ở Frontend thôi, mà Backend luôn kiểm tra lại trong `authenticateToken` (query lại DB xem user có bị khóa/xóa chưa) + `requireAdmin`.
   - **Điểm có thể nâng cấp:** Token đang lưu ở `localStorage` (tiện cho đồ án SPA nhưng trong hệ thống bảo mật cao hơn ngoài thực tế sẽ ưu tiên `HttpOnly Cookie` để chống XSS).
6. **Xử lý ngoại lệ đủ chưa?**
   - **Đã xử lý:** Sai mật khẩu, email chưa xác thực OTP (bật modal nhập lại OTP), spam gửi lại OTP (giới hạn thời gian chờ), tài khoản bị khóa/xóa (`403`/`401` tự đẩy ra `/login` ở `api.js`).

---

### 2.2. Đặt hàng (Checkout), Tính phí ship GHN & Trừ tồn kho

1. **Dữ liệu bắt đầu từ đâu?**
   - Giỏ hàng lưu trong `CartContext` ([CartContext.jsx](file:///d:/QuanLyBanHangBC/client/src/context/CartContext.jsx), đồng bộ `localStorage` khóa `mbbc_cart_v1`) + Form người nhận, địa chỉ Tỉnh/Huyện/Xã GHN, phương thức thanh toán (`cod` / `vnpay`), mã voucher trong [StoreModals.jsx](file:///d:/QuanLyBanHangBC/client/src/components/common/StoreModals.jsx#L570-L660).
2. **Đi qua những thành phần nào?**
   - `StoreModals.jsx` → `shippingApi.js` (lấy Tỉnh/Huyện/Xã và tính phí GHN tạm tính) + `promotionApi.js` (preview giảm giá) → khi bấm Đặt hàng gọi `orderApi.createOrder()` → `POST /api/orders` ([orderRoutes.js](file:///d:/QuanLyBanHangBC/server/routes/orderRoutes.js#L15)) → `optionalAuth` → `orderController.createOrder` ([orderController.js](file:///d:/QuanLyBanHangBC/server/controllers/orderController.js#L208-L492)) → `ghnService.calculateShippingFee()` + `evaluateBestPromotion()` → `Product`, `Order`, `Promotion`, `PromotionUsage` → `pdfService.generateOrderPDF()` & `emailService.sendOrderConfirmationEmail()`.
3. **Logic nghiệp vụ nằm ở đâu & xử lý thế nào?**
   - Trong [orderController.js](file:///d:/QuanLyBanHangBC/server/controllers/orderController.js#L226-L461): Backend **tự tra lại giá sản phẩm từ `Product`**, kiểm tra trạng thái `active`, kiểm tra tồn kho theo đúng `size + color` trong `product.variants` (hoặc `product.stock`), kiểm tra đơn tối thiểu `100.000₫`, **gọi lại GHN tính phí ship** ở Backend, **chạy lại `evaluateBestPromotion()`** ở Backend (tuyệt đối không tin giá/tiền giảm từ Frontend gửi lên!), sinh mã `DH-...`, tạo đơn và trừ tồn kho + tăng `usedCount` khuyến mãi.
4. **Lưu xuống DB thế nào?**
   - Tạo document mới trong collection `orders` ([Order.js](file:///d:/QuanLyBanHangBC/server/models/Order.js)) lưu snapshot sản phẩm lúc mua (`name`, `price`, `size`, `color`, `quantity`), thông tin khuyến mãi, `shippingFee`, `totalAmount`, `paymentMethod`, `paymentStatus: 'unpaid'`.
   - Cập nhật `variants[].stock` / `stock` ở `products`, tăng `usedCount` ở `promotions` và tạo log sử dụng ở `promotionusages`.
5. **Cách hiện thực hiện tại có hợp lý chưa? *(Câu ăn điểm phản biện!)***
   - **Điểm mạnh (rất chuẩn):** Toàn bộ tính giá, phí ship GHN, mức giảm giá đều tính lại tại Backend nên user không thể dùng DevTools sửa giá hay tiền giảm.
   - **Điểm hạn chế cần thẳng thắn nhận biết:** Hiện trong `createOrder` ([orderController.js](file:///d:/QuanLyBanHangBC/server/controllers/orderController.js#L232-L380)), vòng lặp đang trừ `product.save()` ngay trong lúc duyệt từng món, trước khi kiểm tra `totalAmount < 100000` (dòng 324) và gọi GHN (dòng 334). Nếu có 2 món mà món 1 đã trừ kho xong, đến món 2 bị lỗi hoặc GHN lỗi thì chưa rollback lại món 1 (mới rollback khi voucher lỗi ở dòng 370). Ngoài ra chưa dùng **MongoDB Session/Transaction** hoặc atomic `$inc` có điều kiện (`stock: { $gte: qty }`) nên nếu 2 người cùng bấm mua cái áo cuối cùng trong 1 mili-giây có thể gặp race condition.
   - *Cách trả lời thầy:* *"Dạ hiện tại em kiểm tra tồn kho và tính lại giá ở Backend rất chặt, tuy nhiên em nhận thấy nên kiểm tra xong toàn bộ items + GHN + voucher hoặc bọc trong MongoDB Transaction thì sẽ an toàn tuyệt đối hơn khi lỗi giữa chừng hoặc đồng thời nhiều người mua."*
6. **Xử lý ngoại lệ đủ chưa?**
   - **Đã xử lý:** Sản phẩm ngừng bán, thiếu size/màu, tồn kho không đủ, đơn dưới 100.000₫, GHN API lỗi, mã voucher hết hạn/sai điều kiện (có rollback `stockChanges`), lỗi gửi email PDF không làm fail đơn đã đặt (dòng 482 `try/catch` riêng).

---

### 2.3. Hệ thống Khuyến mãi & Voucher (`Promotion Engine`)

1. **Dữ liệu bắt đầu từ đâu?**
   - Admin tạo/sửa chương trình tại [PromotionsPage.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/admin/promotions/PromotionsPage.jsx) & [PromotionFormModal.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/admin/promotions/PromotionFormModal.jsx).
   - Khách xem/xé vé nhận mã tại [PromotionsCenterPage.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/customer/PromotionsCenterPage.jsx) ([TearOffCoupon.jsx](file:///d:/QuanLyBanHangBC/client/src/components/customer/TearOffCoupon.jsx)), xem ví tại [MyVouchersPage.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/customer/MyVouchersPage.jsx), và chọn/nhập mã lúc thanh toán tại [CheckoutPromoCode.jsx](file:///d:/QuanLyBanHangBC/client/src/components/customer/CheckoutPromoCode.jsx).
2. **Đi qua những thành phần nào?**
   - `CheckoutPromoCode.jsx` → `promotionApi.js` (`previewPromotion`, `getAvailablePromotions`) → `promotionRoutes.js` → `promotionController.js` → [promotionEngine.js](file:///d:/QuanLyBanHangBC/server/services/promotionEngine.js) → `Promotion`, `UserSavedPromotion`, `PromotionUsage`, `Product`.
3. **Logic nghiệp vụ nằm ở đâu?**
   - Nằm tập trung trong [promotionEngine.js](file:///d:/QuanLyBanHangBC/server/services/promotionEngine.js):
     - `getComputedStatus()`: Tự tính trạng thái thực theo thời gian (`scheduled` / `active` / `expired`) và `usedCount >= usageLimit` thay vì tin tĩnh vào DB.
     - `enrichItemsWithCategory()`: Nếu giỏ hàng thiếu `category` của sản phẩm, tự tra cứu `Product` để khớp đúng khuyến mãi theo danh mục (`scope === 'product'`).
     - `validatePromotionEligibility()`: Kiểm tra trạng thái, thời gian, tổng lượt dùng, lượt dùng tối đa/user (`perUserLimit` đếm từ `PromotionUsage`), giá trị đơn tối thiểu (`minOrderValue`), sản phẩm/danh mục hợp lệ.
     - `evaluateBestPromotion()`: Chọn đúng chương trình khách chủ động chọn (`voucherCode` hoặc `promotionId`) nếu hợp lệ, hoặc tự tìm khuyến mãi `automatic` giảm nhiều tiền nhất.
4. **Lưu xuống DB thế nào?**
   - 3 bảng phối hợp: `promotions` (cấu hình chương trình), `usersavedpromotions` (vé khách đã lưu vào ví), `promotionusages` (lịch sử `Used` / `Restored` gắn `orderId` + `userId`).
   - Khi hủy đơn ở `orderController.updateOrderStatus` (dòng 539): tìm `PromotionUsage` đang `Used`, trừ lại `usedCount: -1` và đổi sang `Restored` (tránh cộng/trừ trùng 2 lần).
5. **Cách hiện thực hiện tại có hợp lý chưa?**
   - **Rất hợp lý:** Tách hẳn `promotionEngine.js` thành service độc lập dùng chung cho cả API Preview (Frontend) và API CreateOrder (Backend), đảm bảo số tiền khách thấy lúc checkout khớp 100% lúc tạo đơn.
   - **Giới hạn hiện tại:** Hệ thống thiết kế theo quy tắc **mỗi đơn áp dụng 1 chương trình tối ưu nhất** (không cộng dồn nhiều voucher trên 1 đơn).
6. **Xử lý ngoại lệ đủ chưa?**
   - **Đã xử lý:** Nhập mã hết hạn, chưa đến giờ mở bán, hết lượt chung, vượt quá `perUserLimit`, đơn chưa đạt giá trị tối thiểu, sản phẩm không thuộc danh mục áp dụng, tự động ẩn voucher hết hạn/tự động khỏi mục không cần thiết và hoàn lượt khi hủy đơn.

---

### 2.4. Thanh toán trực tuyến VNPay Sandbox

1. **Dữ liệu bắt đầu từ đâu?**
   - Khách chọn `"Thanh toán trực tuyến (VNPay)"` trong [StoreModals.jsx](file:///d:/QuanLyBanHangBC/client/src/components/common/StoreModals.jsx#L1002) (hoặc bấm **"Thanh toán VNPay ngay"** ở [MyOrdersModal.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/customer/MyOrdersModal.jsx#L415)).
2. **Đi qua những thành phần nào?**
   - Bước tạo link: `StoreModals.jsx` → `orderApi.createVnpayPaymentUrl()` → `POST /api/payments/vnpay/create-url` ([paymentRoutes.js](file:///d:/QuanLyBanHangBC/server/routes/paymentRoutes.js)) → `paymentController.createVnpayUrl()` → [vnpay.js](file:///d:/QuanLyBanHangBC/server/utils/vnpay.js) → Frontend `window.location.href = paymentUrl` sang VNPay Sandbox.
   - Bước nhận kết quả: VNPay redirect về `/payment/vnpay-return` ([VnpayReturnPage.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/customer/VnpayReturnPage.jsx)) → gọi `GET /api/payments/vnpay/return` → `paymentController.handleVnpayReturn()` → xác thực `verifyVnpaySignature()` → cập nhật `Order`.
3. **Logic nghiệp vụ nằm ở đâu?**
   - [vnpay.js](file:///d:/QuanLyBanHangBC/server/utils/vnpay.js): sắp xếp tham số `vnp_*` theo alphabet, encode chuẩn VNPay, format ngày theo **GMT+7**, ký **HMAC-SHA512** bằng `VNP_HASH_SECRET`; khi nhận về dùng `crypto.timingSafeEqual` kiểm tra chữ ký chống sửa URL.
   - [paymentController.js](file:///d:/QuanLyBanHangBC/server/controllers/paymentController.js): tạo `vnp_TxnRef` có hậu tố timestamp để khách có thể thanh toán lại nhiều lần nếu lần trước hủy/lỗi; đối chiếu `vnp_Amount === order.totalAmount * 100` và `vnp_ResponseCode === '00'` trước khi đổi `paymentStatus = 'paid'`.
4. **Lưu xuống DB thế nào?**
   - Cập nhật `paymentStatus: 'paid'` và `paymentDetails` (`provider: 'vnpay'`, `txnRef`, `transactionNo`, `bankCode`, `cardType`, `payDate`, `responseCode`, `paidAt`) trong `orders`, đồng thời ghi `ActivityLog`.
5. **Cách hiện thực hiện tại có hợp lý chưa?**
   - **Hợp lý:** Không dùng package bên thứ 3 không kiểm soát mà tự cài chuẩn VNPay `v2.1.0` bằng `crypto` thuần của Node.js; validate `returnUrl` chỉ cho phép origin localhost hoặc `CLIENT_URL` để chống open redirect; có sẵn endpoint `/ipn` để nâng lên server thật.
   - **Hạn chế:** Vì chạy localhost nên server VNPay không gọi trực tiếp được webhook `/ipn` từ internet vào máy cá nhân, mà phụ thuộc trình duyệt redirect về `/vnpay-return` (nếu khách thanh toán xong mà tắt ngay trình duyệt trước khi redirect về thì đơn vẫn `unpaid`, phải dùng Domain/Ngrok + IPN để khắc phục trên production).
6. **Xử lý ngoại lệ đủ chưa?**
   - **Đã xử lý:** Thiếu key `.env` (`503`), đơn đã `paid` hoặc `cancelled`, giả mạo `vnp_Amount` hoặc sửa `vnp_ResponseCode=00` trên URL (bị chặn bởi `verifyVnpaySignature`), khách bấm hủy ở cổng VNPay (`vnp_ResponseCode=24` → hiện nút thử thanh toán lại).

---

### 2.5. Quản lý Sản phẩm, Mẫu (Size/Màu) & Kho hàng

1. **Dữ liệu bắt đầu từ đâu?**
   - Admin thao tác trên [ProductsPage.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/admin/products/ProductsPage.jsx), [ProductFormModal.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/admin/products/ProductFormModal.jsx), [StockExportModal.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/admin/products/StockExportModal.jsx), [StockAdjustModal.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/admin/warehouse/StockAdjustModal.jsx).
2. **Đi qua những thành phần nào?**
   - `productApi.js` / `warehouseApi.js` → `productRoutes.js` / `warehouseRoutes.js` (kèm `authenticateToken`, `requireAdmin`, `multer` upload ảnh) → `productController.js` / `warehouseController.js` → Cloudinary CDN + `Product`, `StockHistory`, `Supplier`, `ActivityLog`.
3. **Logic nghiệp vụ nằm ở đâu?**
   - Trong [Product.js](file:///d:/QuanLyBanHangBC/server/models/Product.js): dùng sub-schema `variantSchema` (`size`, `color`, `stock`, `image`), có hook `pre('save')` tự cộng tổng `stock` của các mẫu (`variants`) vào `product.stock` để không bao giờ lệch giữa tồn tổng và tồn từng size/màu.
   - Trong [warehouseController.js](file:///d:/QuanLyBanHangBC/server/controllers/warehouseController.js): mỗi lần nhập (`importStock`), xuất (`exportStock`) hoặc kiểm kê (`adjustStock`) đều kiểm tra số lượng hợp lệ, cập nhật đúng biến thể/sản phẩm và sinh 1 bản ghi lịch sử bất biến.
   - Ở `Supplier` & `Category`: áp dụng **xóa mềm / khóa (`status: 'inactive'`)** thay vì xóa cứng DB để giữ toàn vẹn tham chiếu lịch sử sản phẩm/kho cũ.
4. **Lưu xuống DB thế nào?**
   - `products` (lưu ảnh đại diện `image`, gallery `images[]`, mảng `variants[]`, `supplier` ref), `stockhistories` (lưu `type: 'import'|'export'`, `quantity`, `previousStock`, `newStock`, `variantSize`, `variantColor`, `costPrice`), `activitylogs`.
5. **Cách hiện thực hiện tại có hợp lý chưa?**
   - **Hợp lý:** Nhờ tách bảng `StockHistory` + `pre-save` hook cộng tồn kho, mọi biến động kho đều truy vết được thời điểm, số lượng trước/sau và người thực hiện.
6. **Xử lý ngoại lệ đủ chưa?**
   - **Đã xử lý:** Không cho xuất kho vượt quá tồn hiện có (`StockExportModal`), ẩn nhà cung cấp đã khóa (`inactive`) khỏi bộ lọc/danh sách chọn mới, kiểm tra trùng ảnh/giới hạn giá và tồn kho tối đa (`10,000`).

---

### 2.6. Yêu cầu Đổi / Trả hàng (`ReturnRequest`) & Đánh giá (`Review`)

1. **Dữ liệu bắt đầu từ đâu?**
   - Khách bấm từ [MyOrdersModal.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/customer/MyOrdersModal.jsx) → mở [ReturnRequestModal.jsx](file:///d:/QuanLyBanHangBC/client/src/components/customer/ReturnRequestModal.jsx) (chọn `EXCHANGE` đổi size/màu hoặc `RETURN` trả hoàn tiền, up tối đa 5 ảnh) hoặc [ReviewFormModal.jsx](file:///d:/QuanLyBanHangBC/client/src/components/customer/ReviewFormModal.jsx).
   - Admin xử lý tại [ReturnsPage.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/admin/returns/ReturnsPage.jsx) / [ReturnDetailModal.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/admin/returns/ReturnDetailModal.jsx) và [ReviewsPage.jsx](file:///d:/QuanLyBanHangBC/client/src/pages/admin/reviews/ReviewsPage.jsx).
2. **Đi qua những thành phần nào?**
   - `returnApi.js` → `returnRequestRoutes.js` (`upload.array('images', 5)`) → [returnRequestController.js](file:///d:/QuanLyBanHangBC/server/controllers/returnRequestController.js) (`checkOrderReturnEligibility`, `createReturnRequest`, `cancelMyReturnRequest`, `updateReturnRequestStatus`).
3. **Logic nghiệp vụ nằm ở đâu?**
   - Ràng buộc cứng ở Backend: chỉ đơn hàng của chính user và có `status === 'delivered'` mới đủ điều kiện đổi/trả hoặc đánh giá.
   - Chặn tạo trùng: một đơn hàng không thể tạo thêm phiếu nếu đang có phiếu `PENDING`, `APPROVED`, `PROCESSING` hoặc `COMPLETED`.
   - Với `RETURN`, Backend tự tính `refundAmount` theo đơn giá lúc mua trong `order.items`, bắt buộc có `bankInfo`. Khách chỉ được tự hủy khi phiếu còn `PENDING`.
4. **Lưu xuống DB thế nào?**
   - Lưu vào `returnrequests` ([ReturnRequest.js](file:///d:/QuanLyBanHangBC/server/models/ReturnRequest.js)) theo 6 trạng thái (`PENDING` → `APPROVED` → `PROCESSING` → `COMPLETED` | `REJECTED` | `CANCELLED`) với mã phiếu `DT-YYMMDD-XXXX`.
5. **Cách hiện thực hiện tại có hợp lý chưa?**
   - **Hợp lý:** Kiểm tra quyền sở hữu + trạng thái `delivered` + chống trùng lặp ngay ở Backend; ảnh minh chứng upload qua Multer lên Cloudinary (có fallback base64 nếu Cloudinary lỗi).
   - **Hạn chế:** Phần thống kê doanh thu ở [statisticController.js](file:///d:/QuanLyBanHangBC/server/controllers/statisticController.js#L31-L49) hiện đang cộng `totalAmount` của các đơn `delivered`, chưa trừ ngược lại số tiền của các phiếu `ReturnRequest` đã hoàn (`COMPLETED`). Đây là ý rất hay để nói với thầy nếu được hỏi *"Còn điểm nào cần cải thiện không?"*.

---

### 2.7. Thống kê (`Statistics`) & Nhật ký kiểm toán (`ActivityLog`)

- **Thống kê (`statisticController.js`):** Tổng hợp từ `Order`, `User`, `Product`; doanh thu tính trên các đơn `status === 'delivered'` (như lưu ý ở trên).
- **Audit Log (`activityLogService.js` + `activityLogController.js`):** Ghi nhận bất đồng bộ (fire-and-forget không làm chậm API chính) mỗi khi Admin/Hệ thống thay đổi trạng thái đơn hàng, đổi/trả, khóa tài khoản, xác nhận thanh toán VNPay, lưu `oldValue` → `newValue` để truy vết trách nhiệm.

---

## PHẦN 3: LỘ TRÌNH ÔN TẬP TRONG 2 NGÀY ĐỂ "LÀM CHỦ CODE" KHI HỎI ĐÁP

Đừng học thuộc lòng từng dòng code — thầy muốn bạn **nắm tư duy luồng dữ liệu**. Hãy làm đúng 3 bước sau:

1. **Bước 1 — Tự trace bằng mắt 3 luồng xương sống (30 phút/luồng):**
   Mở song song VS Code 2 cột (trái là Frontend, phải là Backend) và tự bấm `Ctrl + Click` đi theo đúng 3 luồng sau:
   - *Luồng 1:* `RegisterPage` → `AuthContext` → `authRoutes` → `authController` → `User`.
   - *Luồng 2:* `StoreModals` → `orderApi` → `orderRoutes` → `orderController.createOrder` → `promotionEngine` + `ghnService` → `Order` + `Product`.
   - *Luồng 3:* `StoreModals` → `paymentRoutes` → `paymentController` → `vnpay.js` → `VnpayReturnPage`.
2. **Bước 2 — Tự tập trả lời miệng theo đúng khung 6 câu của thầy:**
   Lấy bất kỳ 1 chức năng nào (ví dụ *Thêm/Sửa sản phẩm*, *Đặt hàng*, *Đổi trả*), tự nói thành tiếng trong 1–2 phút theo đúng thứ tự:
   - *"Bắt đầu từ component `...`, gọi hàm `...` trong `...Api.js`, đi qua route `...`, qua middleware `...`, vào controller `...`, xử lý kiểm tra `...`, gọi service `...`, rồi lưu vào collection `...`."*
3. **Bước 3 — Ghi nhớ sẵn 3 điểm "Tự phản biện hệ thống" (Giảng viên cực thích!):**
   Khi thầy hỏi *"Cách hiện thực hiện tại có hợp lý chưa? Còn thiếu ngoại lệ nào?"*, đừng trả lời *"Dạ hoàn hảo rồi"*, mà hãy trả lời tự tin bằng 3 điểm thực tế từ chính code của bạn:
   1. **Về Tính giá & Khuyến mãi:** Đã tính lại toàn bộ ở Backend (`orderController` + `promotionEngine`) nên rất an toàn chống sửa giá từ Frontend.
   2. **Về Giao dịch Đặt hàng (Trade-off):** Hiện trừ `stock` từng sản phẩm trong vòng lặp trước khi check đơn tối thiểu & gọi GHN; hướng nâng cấp chuẩn Production là dùng **MongoDB Transaction** hoặc kiểm tra toàn bộ điều kiện rồi mới trừ kho đồng loạt để chống race condition.
   3. **Về Doanh thu & VNPay localhost:** Doanh thu thống kê đang tính theo đơn `delivered` (chưa trừ phần `refundAmount` của phiếu trả hàng `COMPLETED`); còn VNPay trên localhost đang xác thực qua `Return URL` kèm `HMAC-SHA512` (đã chuẩn bị sẵn route `/ipn` cho khi deploy public domain).
