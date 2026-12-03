# 📓 SỔ TAY HỌC TỪNG TRANG & BẢO VỆ TRƯỚC HỘI ĐỒNG (M.B.B.C)
> **Dành cho:** Bảo & Cường – học **từng trang một**, chép vào vở rồi chia nhau ôn, **chỉ chỗ tìm là thấy luôn**, bám sát **100% câu hỏi dự kiến của Cô / Hội đồng**.
> **Tài liệu kèm theo:** [`HUONG_DAN_BAO_VE.md`](./HUONG_DAN_BAO_VE.md) (lý thuyết tổng quan) • [`KICH_BAN_SUA_CODE_TRUC_TIEP.md`](./KICH_BAN_SUA_CODE_TRUC_TIEP.md) (30 tình huống live code).

---

## 📌 5 CÂU HỎI DỰ KIẾN CỦA CÔ / HỘI ĐỒNG ↔ HỌC Ở BÀI NÀO?

| Câu hỏi của Cô | Học ở Bài nào trong sổ tay này? |
|---|---|
| **FE 1:** Tạo 1 tab mới trên menu (Header) | 👉 **[BÀI 1: Thanh Menu (Header & Sidebar)](#bài-1--thanh-menu-header-khách--sidebar-admin)** |
| **FE 2:** Tạo 1–2 textbox, 1 nút: truy vấn đổ dữ liệu vào textbox (1 bảng hoặc kết nhiều bảng, tự code hoặc AI) | 👉 **[BÀI 2 (1 bảng)](#bài-2--trang-danh-mục-sản-phẩm-categorycategory)** & **[BÀI 4 (nối nhiều bảng + Prompt AI)](#bài-4--trang-tra-cứu-nối-nhiều-bảng-adminlookup)** |
| **FE 3:** Định dạng lại 1 phần layout | 👉 **[BÀI 2: Trang Danh mục sản phẩm](#bài-2--trang-danh-mục-sản-phẩm-categorycategory)** |
| **BE 1:** Thêm / xóa / sửa / truy vấn nối dữ liệu trong 1 cột bất kỳ | 👉 **[BÀI 3 (Thêm/Sửa/Xóa 1 cột)](#bài-3--trang-nhà-cung-cấp-adminsuppliers)** & **[BÀI 4 (Truy vấn nối theo cột)](#bài-4--trang-tra-cứu-nối-nhiều-bảng-adminlookup)** |
| **BE 2:** Sử dụng AI (prompt, lấy bao nhiêu bảng/bản ghi, giải thuật gì, luồng dữ liệu) | 👉 **[BÀI 6: Chuyên đề trả lời câu hỏi về AI](#bài-6--chuyên-đề-câu-hỏi-về-ai-be-2)** |

---

## 0. CÁCH 2 ANH EM CHÉP VỞ & TÌM FILE TRONG 5 GIÂY

### Cách chép 1 trang vào vở (mỗi trang chỉ cần 1 mặt giấy)
1. **Tên trang + URL** (ví dụ: Trang Nhà cung cấp `/admin/suppliers`)
2. **Dùng bảng (table) nào trong MongoDB** + tên các cột chính
3. **Đường dây 5 file** (`Page.jsx` → `xxxApi.js` → `xxxRoutes.js` → `xxxController.js` → `Model.js`)
4. **Từ khóa `Ctrl + F`** để mở ra là thấy liền
5. **CODE CŨ → CODE MỚI** cho câu hỏi của Cô áp dụng vào trang đó

### 3 phím tắt sống còn trong VS Code
- `Ctrl + P`: gõ tên file (vd `StoreHeader.jsx`) → Enter mở ngay.
- `Ctrl + F`: tìm dòng code trong file đang mở.
- `Ctrl + Shift + F`: tìm 1 chữ trong toàn bộ dự án.

### Đường dây luồng dữ liệu chung của MỌI trang (chép lên trang đầu vở!)
```mermaid
flowchart LR
  A["1. Giao diện React (pages/...)"] -->|"gọi hàm"| B["2. API Client (services/xxxApi.js)"]
  B -->|"HTTP + Bearer Token"| C["3. Route (server.js -> routes/xxxRoutes.js)"]
  C -->|"Middleware kiểm tra đăng nhập/admin"| D["4. Controller (controllers/xxxController.js)"]
  D -->|"Mongoose truy vấn"| E["5. Model (models/Xxx.js)"]
  E --> F[("6. MongoDB Atlas (12 bảng)")]
```

---

## 🗺️ BẢN ĐỒ TỔNG QUAN: TRANG NÀO DÙNG TABLE (BẢNG) NÀO TRONG DATABASE?
*(Dự án có đúng **12 bảng / collection** trong MongoDB Atlas — tra bảng này là biết ngay trang nào đụng bảng nào và mở file nào!)*

| # | Trang / Chức năng | URL | File Giao diện (`client/src/...`) | Dùng những Table (Collection) nào? | File Controller (`server/controllers/...`) |
|---|---|---|---|---|---|
| 1 | **Thanh Menu (Header)** | Mọi trang khách | `components/common/StoreHeader.jsx` | `categories` (đổ dropdown Cửa hàng) | `categoryController.js` |
| 2 | **Đăng nhập / Đăng ký / OTP** | `/login`, `/register` | `pages/auth/LoginPage.jsx`, `RegisterPage.jsx` | `users`, `activitylogs` | `authController.js` |
| 3 | **Trang chủ Khách** | `/` | `pages/customer/CustomerHome.jsx` | `products`, `categories`, `promotions` | `productController.js`, `categoryController.js` |
| 4 | **Trang Danh mục & Lọc** | `/category/:category` | `pages/customer/CategoryPage.jsx` | `products`, `categories`, `promotions`, `orders` *(bán chạy)* | `productController.js` |
| 5 | **Chi tiết Sản phẩm & Đánh giá** | `/product/:id` | `pages/customer/ProductDetailPage.jsx` | `products`, `reviews`, `orders`, `promotions` | `productController.js`, `reviewController.js` |
| 6 | **Giỏ hàng & Đặt hàng (Checkout)** | Modal mọi trang | `components/common/StoreModals.jsx` | `orders`, `products` *(trừ kho)*, `promotions`, `promotionusages` | `orderController.js`, `shippingController.js` |
| 7 | **Đơn hàng & Đổi trả của tôi** | Modal khách | `pages/customer/MyOrdersModal.jsx`, `components/customer/MyReturnsModal.jsx` | `orders`, `reviews`, `returnrequests`, `products` | `orderController.js`, `returnRequestController.js` |
| 8 | **Ưu đãi & Kho Voucher** | `/promotions`, `/my-vouchers` | `pages/customer/PromotionsCenterPage.jsx`, `MyVouchersPage.jsx` | `promotions`, `usersavedpromotions`, `promotionusages` | `promotionController.js` |
| 9 | **Admin: Dashboard & Thống kê** | `/admin`, `/admin/statistics` | `pages/admin/AdminDashboard.jsx`, `statistics/StatisticsPage.jsx` | `orders`, `products`, `users` | `statisticController.js` |
| 10 | **Admin: Sản phẩm & Kho** | `/admin/products` | `pages/admin/products/ProductsPage.jsx` | `products`, `categories`, `suppliers`, `stockhistories`, `activitylogs` | `productController.js`, `warehouseController.js` |
| 11 | **Admin: Danh mục** | `/admin/categories` | `pages/admin/categories/CategoriesPage.jsx` | `categories`, `products` *(đếm SP)*, `activitylogs` | `categoryController.js` |
| 12 | **Admin: Nhà cung cấp** | `/admin/suppliers` | `pages/admin/suppliers/SuppliersPage.jsx` | `suppliers`, `activitylogs` | `supplierController.js` |
| 13 | **Admin: Đơn hàng** | `/admin/orders` | `pages/admin/orders/OrdersPage.jsx` | `orders`, `products` *(hoàn kho khi hủy)*, `promotionusages`, `activitylogs` | `orderController.js` |
| 14 | **Admin: Khuyến mãi** | `/admin/promotions` | `pages/admin/promotions/PromotionsPage.jsx` | `promotions`, `promotionusages`, `products`, `categories`, `activitylogs` | `promotionController.js` |
| 15 | **Admin: Khách hàng** | `/admin/customers` | `pages/admin/customers/CustomersPage.jsx` | `users`, `activitylogs` | `customerController.js` |
| 16 | **Admin: Đánh giá** | `/admin/reviews` | `pages/admin/reviews/ReviewsPage.jsx` | `reviews`, `products`, `orders`, `users`, `activitylogs` | `reviewController.js` |
| 17 | **Admin: Nhật ký hoạt động** | `/admin/activity-logs` | `pages/admin/activityLogs/ActivityLogsPage.jsx` | `activitylogs`, `users` | `activityLogController.js` |

> 💡 **Gợi ý chia việc cho 2 anh em học & chép vở:**
> - **Cường học trước:** Bài 1 (Menu) + Bài 2 (Trang Danh mục) + Bài 5 (Đơn hàng & Đổi trả)
> - **Bảo học trước:** Bài 3 (Nhà cung cấp CRUD 1 cột) + Bài 4 (Tra cứu nối bảng) + Bài 6 (Chuyên đề AI)
> - Xong **chụp vở share cho nhau**, rồi tự chạy thử lại bài của người kia 1 lần!

---

# 📚 PHẦN 1: HỌC TỪNG TRANG TRỌNG TÂM (GẮN ĐÚNG CÂU HỎI CỦA CÔ)

---

## BÀI 1 – THANH MENU (HEADER KHÁCH & SIDEBAR ADMIN)
> **Trúng câu hỏi FE 1 của Cô:** *"Tạo 1 tab mới trên menu (Header), bấm vào chuyển sang 1 trang mới."*

### 1.1. Thông tin chép vào vở
- **Dùng bảng (table) nào trong DB?**
  - Menu khách hàng (`StoreHeader.jsx`) gọi API `GET /api/categories/public` → đọc bảng **`categories`** (cột `name`, `status`) để tự động đổ danh sách danh mục vào dropdown **"CỬA HÀNG"**.
  - Các tab cố định (`VỀ CHÚNG TÔI`, `CHIẾN DỊCH`, `GIAO HÀNG TOÀN CẦU`, `ƯU ĐÃI`) nằm cứng trong JSX, không gọi DB.
- **Chỉ chỗ tìm là thấy luôn:**

| Muốn tìm gì? | `Ctrl + P` mở file | `Ctrl + F` gõ từ khóa | Dòng |
|---|---|---|---|
| Nơi khai báo đường dẫn URL (Route) | `App.jsx` | `path="/promotions"` | 46 |
| Thanh menu Desktop của khách | `StoreHeader.jsx` | `ƯU ĐÃI / VOUCHER` | 413 |
| Thanh menu Mobile của khách | `StoreHeader.jsx` | `ƯU ĐÃI & VOUCHER` | 721 |
| Thanh menu Sidebar của Admin | `AdminLayout.jsx` | `activity-logs` | 101 |

### 1.2. Thực hành câu FE 1: Thêm tab **"LIÊN HỆ"** trên Header khách

**Bước 1 – Tạo trang mới** `client/src/pages/customer/ContactPage.jsx`:
```jsx
// CODE MỚI (tạo file mới hoàn toàn)
import StoreHeader from '../../components/common/StoreHeader'; // Thanh menu dùng chung
import StoreModals from '../../components/common/StoreModals'; // Giỏ hàng, đơn hàng dùng chung

const ContactPage = () => {
  return (
    <div className="min-h-screen bg-white font-['Montserrat',sans-serif]">
      <StoreHeader />
      <StoreModals />
      {/* pt-24 để không bị thanh Header (fixed) che mất tiêu đề */}
      <main className="pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <h1 className="text-3xl font-black uppercase tracking-tight">Liên hệ M.B.B.C</h1>
        <p className="mt-2 text-sm text-neutral-500">Hotline: 0909 000 000 – Email: admin@quanlybanhang.com</p>
      </main>
    </div>
  );
};

export default ContactPage;
```

**Bước 2 – Khai báo đường dẫn `/contact`** trong [App.jsx](./client/src/App.jsx#L26):
```jsx
// CODE CŨ (dòng 26)
import MyVouchersPage from './pages/customer/MyVouchersPage';

// CODE MỚI – thêm 1 dòng import ngay dưới
import MyVouchersPage from './pages/customer/MyVouchersPage';
import ContactPage from './pages/customer/ContactPage';
```
```jsx
// CODE CŨ (dòng 46)
<Route path="/promotions" element={<PromotionsCenterPage />} />

// CODE MỚI – đặt TRÊN dòng <Route path="*" ...>
<Route path="/promotions" element={<PromotionsCenterPage />} />
<Route path="/contact" element={<ContactPage />} />
```

**Bước 3 – Gắn nút trên Menu Desktop** trong [StoreHeader.jsx](./client/src/components/common/StoreHeader.jsx#L413-L425):
```jsx
// CODE CŨ (dòng 413 – 425)
            {/* ƯU ĐÃI / VOUCHER */}
            <div className="py-2">
              <button type="button" onClick={() => navigate('/promotions')} ...>
                <span>ƯU ĐÃI</span>
                ...
              </button>
            </div>
          </nav>

// CODE MỚI – chèn khối LIÊN HỆ ngay trước thẻ </nav>
            {/* ƯU ĐÃI / VOUCHER */}
            <div className="py-2"> ... (giữ nguyên) ... </div>

            {/* LIÊN HỆ – TAB MỚI */}
            <div className="py-2">
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className={`text-[12px] lg:text-[13px] font-bold tracking-[0.14em] uppercase transition-colors focus:outline-none ${
                  isHeaderActive ? 'text-black hover:text-neutral-600' : 'text-white hover:text-white/80'
                }`}
              >
                LIÊN HỆ
              </button>
            </div>
          </nav>
```

**Bước 4 – Gắn nút trên Menu Mobile** trong [StoreHeader.jsx](./client/src/components/common/StoreHeader.jsx#L721-L735) (ngay dưới khối `ƯU ĐÃI & VOUCHER`):
```jsx
// CODE MỚI
              <div className="border-b border-neutral-100 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false); // đóng menu mobile trước khi chuyển trang
                    navigate('/contact');
                  }}
                  className="w-full text-left py-2 text-[13px] font-bold uppercase tracking-[0.14em] text-neutral-800 hover:text-black"
                >
                  LIÊN HỆ
                </button>
              </div>
```

**Biến thể – Nếu Cô bảo thêm tab ở Menu Admin (Sidebar):**
Mở [AdminLayout.jsx](./client/src/layouts/AdminLayout.jsx#L101), thêm 1 dòng vào mảng menu:
```jsx
// CODE CŨ (dòng 101)
  { label: 'Nhật ký hoạt động', path: '/admin/activity-logs', icon: ActivityLogIcon },

// CODE MỚI
  { label: 'Nhật ký hoạt động', path: '/admin/activity-logs', icon: ActivityLogIcon },
  { label: 'Tra cứu', path: '/admin/lookup', icon: ChartIcon },
```
Và trong `App.jsx`, đặt `<Route path="lookup" element={<LookupPage />} />` **bên trong** `<Route path="/admin" ...>` (tự động được `ProtectedRoute role="admin"` bảo vệ).

### 1.3. Câu trả lời mẫu trước Hội đồng
> *"Dạ, thanh Header nằm trong component dùng chung `StoreHeader.jsx`. Em tạo trang mới `ContactPage.jsx`, khai báo đường dẫn `/contact` trong `App.jsx`, rồi thêm nút bấm gọi `navigate('/contact')` của React Router để chuyển trang không reload. Em gắn ở cả menu Desktop và Mobile để đảm bảo responsive ạ."*

---

## BÀI 2 – TRANG DANH MỤC SẢN PHẨM (`/category/:category`)
> **Trúng 2 câu hỏi của Cô:**
> - **FE 3:** *"Định dạng lại 1 phần layout nào đó."*
> - **FE 2 (phần 1 bảng):** *"Tạo 1–2 textbox, 1 nút: truy vấn đổ dữ liệu vào textbox (1 bảng)."*

### 2.1. Thông tin chép vào vở
- **URL:** `/category/ÁO` hoặc `/shop`
- **Dùng những Table (Collection) nào trong MongoDB?**
  1. **`products`** *(chính)* — cột: `name`, `price`, `costPrice`, `stock`, `variants` *(size, color, stock)*, `category`, `supplier`, `image`, `status`, `isFeatured`, `ratingAverage`.
  2. **`categories`** — lấy mô tả danh mục (`name`, `description`).
  3. **`promotions`** — hiện tag khuyến mãi trên sản phẩm.
  4. **`orders`** — chỉ dùng khi khách chọn sắp xếp *"Bán chạy nhất"* (`best_seller`).
- **Đường dây 5 file (chỉ chỗ tìm là thấy luôn):**

| Tầng | `Ctrl + P` mở file | `Ctrl + F` gõ từ khóa | Ý nghĩa |
|---|---|---|---|
| Giao diện FE | `CategoryPage.jsx` | `lg:grid-cols-4` | Lưới sản phẩm (dòng 721 & 770) |
| Giao diện FE | `CategoryPage.jsx` | `{displayTitle}` | Tiêu đề lớn danh mục (dòng 548) |
| API Client | `productApi.js` | `getProducts` | Gọi `GET /api/products` |
| Route BE | `productRoutes.js` | `router.get('/'` | Nhận request công khai |
| Controller BE | `productController.js` | `$regex: search` | Tìm kiếm theo tên SP (dòng 52) |
| Model DB | `Product.js` | `productSchema` | Khai báo cột bảng `products` |

### 2.2. Thực hành câu FE 3: Định dạng lại Layout trên trang này

#### Ví dụ 1 – Đổi lưới sản phẩm từ **4 cột → 3 cột** (màn hình lớn)
Mở [CategoryPage.jsx](./client/src/pages/customer/CategoryPage.jsx#L770), `Ctrl + F`: `lg:grid-cols-4` *(sửa cả dòng 721 khung loading và dòng 770 lưới thật)*:
```jsx
// CODE CŨ (dòng 721 và 770)
<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">

// CODE MỚI – đổi lg:grid-cols-4 thành lg:grid-cols-3, tăng khoảng cách gap-10
<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-10">
```
- **Giải thích:** Tailwind CSS dùng class tiện ích mobile-first: `grid-cols-2` (điện thoại 2 cột), `md:grid-cols-3` (tablet 3 cột), `lg:grid-cols-3` (máy tính ≥1024px 3 cột), `gap-10` (khoảng cách 40px).

#### Ví dụ 2 – Căn giữa tiêu đề, tăng cỡ chữ, đổi màu xanh chủ đạo
Mở [CategoryPage.jsx](./client/src/pages/customer/CategoryPage.jsx#L548), `Ctrl + F`: `{displayTitle}`:
```jsx
// CODE CŨ (dòng 548)
<h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-neutral-950">
  {displayTitle}
</h1>

// CODE MỚI – căn giữa, chữ to hơn, đổi sang màu indigo-700 (KHÔNG dùng gradient theo PROJECT_RULES)
<h1 className="text-center text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight text-indigo-700">
  {displayTitle}
</h1>
```

| Cô yêu cầu sửa gì? | Class Tailwind thay nhanh |
|---|---|
| Căn giữa / phải | `text-center` / `text-right` |
| Đổi cỡ chữ | `text-sm`, `text-lg`, `text-2xl`, `text-5xl`, `text-6xl` |
| Đổi màu chữ / màu nền | `text-indigo-700`, `text-red-600`, `bg-neutral-100` *(cấm gradient)* |
| Bo góc / đổ bóng | `rounded-lg`, `shadow-md` |
| Đảo vị trí 2 khối | khối cha `flex flex-col-reverse md:flex-row` hoặc `order-first` / `order-last` |
| Ẩn trên điện thoại | `hidden md:block` (hoặc `hidden md:table-cell` cho cột bảng) |

### 2.3. Thực hành câu FE 2 (1 bảng `products`): Tạo 1–2 textbox + 1 nút đổ dữ liệu (KHÔNG cần sửa BE)
**Đề:** Nhập **Tên sản phẩm** (và tùy chọn **Giá tối đa**) → bấm nút **Tìm** → đổ **Giá bán, Tồn kho, Danh mục** vào 3 textbox bên dưới.

**Vì sao không cần sửa BE?** API `GET /api/products?search=...&maxPrice=...` đã viết sẵn trong [productController.js](./server/controllers/productController.js#L52).

Đặt đoạn code sau vào trang `ContactPage.jsx` (vừa tạo ở Bài 1) hoặc tạo file `client/src/pages/customer/ProductLookup.jsx`:
```jsx
// CODE MỚI
import { useState } from 'react';
import { getProducts } from '../../services/productApi';

const ProductLookup = () => {
  // 2 textbox đầu vào + 1 state chứa kết quả đổ ra 3 textbox bên dưới
  const [keyword, setKeyword] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [result, setResult] = useState({ price: '', stock: '', category: '' });
  const [error, setError] = useState('');

  const handleSearch = async () => {
    setError('');
    if (!keyword.trim()) {
      setError('Vui lòng nhập tên sản phẩm');
      return;
    }
    try {
      // Gọi GET /api/products?search=...&maxPrice=...&limit=1 (truy vấn 1 bảng products)
      const res = await getProducts({
        search: keyword.trim(),
        maxPrice: maxPrice.trim() || undefined,
        limit: 1,
      });
      const product = res.data.data.products[0];
      if (!product) {
        setResult({ price: '', stock: '', category: '' });
        setError('Không tìm thấy sản phẩm phù hợp');
        return;
      }
      // Đổ dữ liệu từ DB vào 3 textbox
      setResult({
        price: product.price.toLocaleString('vi-VN') + ' ₫',
        stock: product.stock,
        category: product.category,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Lỗi kết nối server');
    }
  };

  return (
    <div className="max-w-md space-y-3 p-5 border border-neutral-200 rounded-lg shadow-sm bg-white">
      <h2 className="text-base font-bold uppercase">Tra cứu nhanh sản phẩm (1 bảng)</h2>
      <div className="flex gap-2">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Tên sản phẩm (vd: tee)..."
          className="flex-1 border border-neutral-300 rounded px-3 py-2 text-sm"
        />
        <input
          type="number"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="Giá tối đa"
          className="w-32 border border-neutral-300 rounded px-3 py-2 text-sm"
        />
        <button onClick={handleSearch} className="px-4 py-2 bg-black text-white text-sm font-bold rounded">
          Tìm
        </button>
      </div>
      {error && <p className="text-red-600 text-sm">{error}</p>}

      {/* 3 textbox chỉ đọc (readOnly) để đổ dữ liệu kết quả */}
      <input readOnly value={result.price} placeholder="Giá bán" className="w-full border rounded px-3 py-2 text-sm bg-neutral-50" />
      <input readOnly value={result.stock} placeholder="Tồn kho" className="w-full border rounded px-3 py-2 text-sm bg-neutral-50" />
      <input readOnly value={result.category} placeholder="Danh mục" className="w-full border rounded px-3 py-2 text-sm bg-neutral-50" />
    </div>
  );
};

export default ProductLookup;
```
**Test:** Gõ `tee` → bấm **Tìm** → 3 ô tự đổ Giá bán, Tồn kho, Danh mục. Gõ `xyz` → báo *"Không tìm thấy sản phẩm phù hợp"*.

---

## BÀI 3 – TRANG NHÀ CUNG CẤP ADMIN (`/admin/suppliers`)
> **Trúng câu hỏi BE 1 của Cô:** *"Thêm / xóa / sửa dữ liệu trong 1 cột bất kỳ."*
> 💡 **Tại sao học trang này trước?** Đây là trang CRUD gọn nhất dự án (không dính ảnh Cloudinary hay biến thể), nắm chắc 4 tầng của trang này là làm được cho **mọi bảng khác**!

### 3.1. Thông tin chép vào vở
- **URL:** `/admin/suppliers` (cần đăng nhập tài khoản Admin)
- **Dùng những Table (Collection) nào trong MongoDB?**
  1. **`suppliers`** *(chính)* — cột: `name`, `phone`, `address`, `note`, `status`, `createdAt`, `updatedAt`.
  2. **`activitylogs`** — tự động ghi nhật ký khi admin thêm/sửa/xóa nhà cung cấp.
- **Đường dây 4 tầng khi đụng tới 1 cột (chỉ chỗ tìm là thấy luôn):**

| Tầng | `Ctrl + P` mở file | `Ctrl + F` gõ từ khóa | Dòng |
|---|---|---|---|
| 1. Model DB | `Supplier.js` | `address:` | 18 |
| 2. Controller BE | `supplierController.js` | `const { name, phone` | 96 *(tạo)* & 189 *(sửa)* |
| 2b. Tìm kiếm BE | `supplierController.js` | `filter.$or` | 14 |
| 3. Form FE | `SupplierFormModal.jsx` | `address:` | 31 *(state)*, 44 *(sửa)*, 210 *(input)* |
| 4. Bảng FE | `SuppliersPage.jsx` | `Số điện thoại` | 229 *(header)* & 249 *(body)* |

### 3.2. Thực hành câu BE 1: THÊM cột `email` vào bảng `suppliers` (đủ 4 tầng)

**Tầng 1 – Model** [Supplier.js](./server/models/Supplier.js) *(thêm ngay dưới `address`)*:
```js
// CODE CŨ
    address: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Địa chỉ không được vượt quá 200 ký tự'],
    },
    note: { ... },

// CODE MỚI
    address: { ...giữ nguyên... },
    email: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,                                     // tự chuyển về chữ thường
      match: [/^$|^\S+@\S+\.\S+$/, 'Email không hợp lệ'], // rỗng hoặc đúng định dạng email
    },
    note: { ... },
```

**Tầng 2 – Controller** [supplierController.js](./server/controllers/supplierController.js) *(sửa 4 chỗ)*:
```js
// (a) createSupplier – dòng 96. CODE CŨ:
const { name, phone, address, note, status } = req.body;
// CODE MỚI:
const { name, phone, address, email, note, status } = req.body;

// (b) createSupplier – dòng 152 (Supplier.create). CODE CŨ:
      address: address?.trim() || '',
      note: note?.trim() || '',
// CODE MỚI:
      address: address?.trim() || '',
      email: email?.trim() || '',
      note: note?.trim() || '',

// (c) updateSupplier – dòng 189: thêm email vào const { ... } = req.body giống (a)

// (d) updateSupplier – dòng 266. CODE CŨ:
    if (address !== undefined) updateData.address = address.trim();
    if (note !== undefined) updateData.note = note.trim();
// CODE MỚI:
    if (address !== undefined) updateData.address = address.trim();
    if (email !== undefined) updateData.email = email.trim();
    if (note !== undefined) updateData.note = note.trim();
```
*(Nếu Cô bảo *"Cho tìm kiếm theo cột `email` luôn"* → sửa `getSuppliers` dòng 14 trong `supplierController.js`)*:
```js
// CODE CŨ (dòng 14 – 18)
filter.$or = [
  { name: { $regex: search, $options: 'i' } },
  { phone: { $regex: search, $options: 'i' } },
  { address: { $regex: search, $options: 'i' } },
];

// CODE MỚI – thêm 1 dòng
filter.$or = [
  { name: { $regex: search, $options: 'i' } },
  { phone: { $regex: search, $options: 'i' } },
  { address: { $regex: search, $options: 'i' } },
  { email: { $regex: search, $options: 'i' } },
];
```

**Tầng 3 – Form Thêm/Sửa** [SupplierFormModal.jsx](./client/src/pages/admin/suppliers/SupplierFormModal.jsx#L28-L49):
```jsx
// (a) State ban đầu (dòng 31) – CODE CŨ:       address: '', note: '',
//                               CODE MỚI:      address: '', email: '', note: '',

// (b) useEffect khi bấm Sửa (dòng 44) – CODE CŨ:  address: supplier.address || '', note: supplier.note || '',
//                                       CODE MỚI: address: supplier.address || '', email: supplier.email || '', note: supplier.note || '',
```
```jsx
// (c) Chèn ô input ngay TRƯỚC dòng {/* Ghi chú */} (dòng 232):
          {/* Email */}
          <div>
            <label htmlFor="sf-email" className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
            <input
              id="sf-email"
              name="email"            // trùng tên key trong formData -> handleChange tự nhận
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="vidu@congty.com"
              className="w-full h-10 px-3.5 bg-white border border-gray-300 rounded-lg text-sm"
            />
          </div>
```

**Tầng 4 – Bảng danh sách** [SuppliersPage.jsx](./client/src/pages/admin/suppliers/SuppliersPage.jsx#L229-L249):
```jsx
// Header (dòng 229) – CODE CŨ:  <th>Số điện thoại</th>
//                     CODE MỚI: <th>Số điện thoại</th><th>Email</th>

// Body (dòng 249) – ngay sau <td> chứa {supplier.phone || '—'} thêm:
<td><span className="text-gray-700 text-sm">{supplier.email || '—'}</span></td>
```
> ⚠️ Số thẻ `<th>` và `<td>` phải bằng nhau để không lệch cột!

### 3.3. SỬA hàng loạt / ĐỔI TÊN cột / XÓA cột / XÓA dòng trong DB
Tạo file script chạy 1 lần `server/scripts/columnAction.js` rồi chạy `cd server && node scripts/columnAction.js`:
```js
const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const Supplier = require('../models/Supplier');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  // 1. SỬA giá trị cột hàng loạt (tương đương UPDATE ... SET ... WHERE)
  await Supplier.updateMany(
    { $or: [{ email: { $exists: false } }, { email: '' }] },
    { $set: { email: 'chua-cap-nhat@mbbc.vn' } }
  );

  // 2. XÓA hẳn 1 cột khỏi mọi bản ghi (tương đương ALTER TABLE DROP COLUMN)
  // await Supplier.updateMany({}, { $unset: { email: 1 } }, { strict: false });

  // 3. ĐỔI TÊN cột note -> ghiChu
  // await Supplier.updateMany({}, { $rename: { note: 'ghiChu' } }, { strict: false });

  // 4. XÓA dòng theo điều kiện 1 cột (khuyến nghị xóa mềm: đổi status = 'inactive')
  // await Supplier.deleteMany({ status: 'inactive' });

  await mongoose.disconnect();
})();
```
> **Câu trả lời ăn điểm:** *"MongoDB là NoSQL schema linh hoạt nên thêm cột không cần `ALTER TABLE`, bản ghi cũ không bị lỗi mà nhận giá trị `default`. Khi sửa trong Controller em bật `runValidators: true` để bắt lỗi định dạng email. Khi xóa cột thật trong DB em dùng `$unset` kèm `strict: false`."*

---

## BÀI 4 – TRANG TRA CỨU NỐI NHIỀU BẢNG (`/admin/lookup`)
> **Trúng 2 câu hỏi khó nhất của Cô:**
> - **FE 2 (nối nhiều bảng):** *"Tạo 1–2 textbox, 1 nút: truy vấn kết nhiều bảng đổ vào textbox (tự code hoặc AI)."*
> - **BE 1 (truy vấn nối dữ liệu trong 1 cột bất kỳ):** *"Nối bảng theo cột khóa ngoại `supplier` hoặc `orderCode`."*

### 4.1. Thông tin chép vào vở
- **Dùng những Table (Collection) nào?**
  - **Nối 2 bảng:** `products` ⨝ `suppliers` (nối qua cột `products.supplier` có `ref: 'Supplier'` ở [Product.js dòng 81](./server/models/Product.js#L81)).
  - **Nối 3 bảng:** `orders` ⨝ `users` ⨝ `products` (nối qua `customer.customerId` và `items.product` ở [Order.js](./server/models/Order.js)).
- **Đường dây 5 file cần tạo/sửa:**
  1. BE Controller: `server/controllers/lookupController.js` *(tạo mới)*
  2. BE Route: `server/routes/lookupRoutes.js` *(tạo mới)*
  3. BE Đăng ký: [server/server.js](./server/server.js#L31) *(thêm 1 dòng)*
  4. FE API: `client/src/services/lookupApi.js` *(tạo mới)*
  5. FE Giao diện: `client/src/pages/admin/LookupPage.jsx` *(tạo mới + gắn route & menu như Bài 1)*

### 4.2. Code Backend (có đủ 3 kiểu nối: `populate` 2 bảng, `populate` 3 bảng, `aggregate + $lookup`)

**File 1 – `server/controllers/lookupController.js`:**
```js
// CODE MỚI
const Product = require('../models/Product');
const Order = require('../models/Order');

// 1) NỐI 2 BẢNG: products + suppliers (GET /api/lookup/product-supplier?name=...)
const getProductWithSupplier = async (req, res) => {
  try {
    const { name } = req.query;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập tên sản phẩm' });
    }
    const product = await Product.findOne({ name: { $regex: name.trim(), $options: 'i' } })
      .select('name price stock category supplier')
      .populate('supplier', 'name phone address'); // JOIN sang bảng suppliers qua cột supplier

    if (!product) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server, vui lòng thử lại sau' });
  }
};

// 2) NỐI 3 BẢNG: orders + users + products (GET /api/lookup/order?code=DH-...)
const getOrderDetailJoin = async (req, res) => {
  try {
    const order = await Order.findOne({ orderCode: req.query.code?.trim() })
      .populate('customer.customerId', 'fullName email phone') // JOIN bảng users
      .populate('items.product', 'name category price');       // JOIN bảng products
    if (!order) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server, vui lòng thử lại sau' });
  }
};

// 3) NỐI + THỐNG KÊ BẰNG AGGREGATE $LOOKUP (GET /api/lookup/supplier-stats)
// Tương đương SQL: SELECT s.name, COUNT(*), SUM(p.stock) FROM products p JOIN suppliers s GROUP BY s.name
const getSupplierStats = async (req, res) => {
  try {
    const stats = await Product.aggregate([
      { $match: { supplier: { $ne: null } } },                 // WHERE supplier IS NOT NULL
      {
        $group: {                                              // GROUP BY cột supplier
          _id: '$supplier',
          productCount: { $sum: 1 },                           // COUNT(*)
          totalStock: { $sum: '$stock' },                      // SUM(stock)
        },
      },
      { $lookup: { from: 'suppliers', localField: '_id', foreignField: '_id', as: 'supplier' } }, // JOIN
      { $unwind: '$supplier' },                                // tách mảng -> object
      { $project: { _id: 0, supplierName: '$supplier.name', productCount: 1, totalStock: 1 } },
      { $sort: { productCount: -1 } },                         // ORDER BY DESC
    ]);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server, vui lòng thử lại sau' });
  }
};

module.exports = { getProductWithSupplier, getOrderDetailJoin, getSupplierStats };
```

**File 2 – `server/routes/lookupRoutes.js`:**
```js
// CODE MỚI
const express = require('express');
const router = express.Router();
const { getProductWithSupplier, getOrderDetailJoin, getSupplierStats } = require('../controllers/lookupController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/roleMiddleware');

router.use(authenticateToken, requireAdmin); // Chỉ admin mới được gọi
router.get('/product-supplier', getProductWithSupplier);
router.get('/order', getOrderDetailJoin);
router.get('/supplier-stats', getSupplierStats);

module.exports = router;
```

**File 3 – Đăng ký trong [server/server.js](./server/server.js#L31):**
```js
// CODE CŨ (dòng 31)
app.use('/api/returns', require('./routes/returnRequestRoutes'));

// CODE MỚI – thêm 1 dòng ngay dưới
app.use('/api/returns', require('./routes/returnRequestRoutes'));
app.use('/api/lookup', require('./routes/lookupRoutes'));
```

### 4.3. Code Frontend (Textbox + nút đổ dữ liệu nối 2 bảng)

**File 4 – `client/src/services/lookupApi.js`:**
```js
// CODE MỚI
import api from './api'; // tự động gắn Bearer token qua Axios Interceptor
export const lookupProductSupplier = (name) => api.get('/lookup/product-supplier', { params: { name } });
```

**File 5 – `client/src/pages/admin/LookupPage.jsx`:**
```jsx
// CODE MỚI
import { useState } from 'react';
import { lookupProductSupplier } from '../../services/lookupApi';

const emptyForm = { name: '', price: '', supplierName: '', supplierPhone: '' };

const LookupPage = () => {
  const [keyword, setKeyword] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault(); // chặn form reload trang
    setError('');
    try {
      const res = await lookupProductSupplier(keyword);
      const p = res.data.data;
      setForm({
        name: p.name,
        price: p.price.toLocaleString('vi-VN') + ' ₫',
        supplierName: p.supplier?.name || 'Chưa gán nhà cung cấp', // ?. tránh lỗi khi supplier = null
        supplierPhone: p.supplier?.phone || '—',
      });
    } catch (err) {
      setForm(emptyForm);
      setError(err.response?.data?.message || 'Không thể tra cứu');
    }
  };

  const Field = ({ label, value }) => (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      <input readOnly value={value} className="w-full h-10 px-3 border border-gray-300 rounded-lg text-sm bg-gray-50" />
    </div>
  );

  return (
    <div className="max-w-xl bg-white p-6 rounded-xl shadow-sm border border-gray-200">
      <h1 className="text-lg font-bold mb-4">Tra cứu sản phẩm & nhà cung cấp (Nối 2 bảng)</h1>
      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Nhập tên sản phẩm..."
          className="flex-1 h-10 px-3 border border-gray-300 rounded-lg text-sm"
        />
        <button className="px-4 h-10 bg-indigo-600 text-white text-sm font-semibold rounded-lg">Tìm</button>
      </form>
      {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Tên sản phẩm" value={form.name} />
        <Field label="Giá bán" value={form.price} />
        <Field label="Nhà cung cấp (bảng suppliers)" value={form.supplierName} />
        <Field label="SĐT nhà cung cấp" value={form.supplierPhone} />
      </div>
    </div>
  );
};

export default LookupPage;
```

### 4.4. Nếu Cô cho dùng AI làm Bài 4 → Prompt chuẩn & 4 ý phải giải thích lại
```text
Dự án M.B.B.C (React + Tailwind không gradient, Express, Mongoose).
Tạo API GET /api/lookup/product-supplier?name=... (có authenticateToken, requireAdmin)
dùng Product.findOne().populate('supplier', 'name phone') nối bảng products và suppliers.
Ở Frontend tạo trang có 1 textbox nhập tên SP, 1 nút Tìm, và 4 textbox readOnly đổ:
Tên SP, Giá bán, Tên NCC, SĐT NCC. Thông báo lỗi tiếng Việt, giải thích luồng dữ liệu.
```
**4 ý bắt buộc tự nói được sau khi AI sinh code:**
1. **Nối bảng nào:** `products` ⨝ `suppliers` qua cột `supplier` (`ref: 'Supplier'`).
2. **So sánh SQL ↔ MongoDB:** `JOIN` = `.populate()` hoặc `$lookup`; `WHERE` = `$match`; `GROUP BY` = `$group`.
3. **Luồng chạy:** Gõ vào textbox (`keyword`) → bấm Tìm → `lookupApi.js` (Axios tự gắn JWT token) → `authenticateToken + requireAdmin` → `populate` → trả JSON → `setForm(...)` đổ vào 4 ô `readOnly`.
4. **Bẫy lỗi:** `p.supplier?.name || 'Chưa gán'` để không lỗi trắng trang nếu SP chưa có NCC.

---

## BÀI 5 – TRANG ĐƠN HÀNG & ĐỔI TRẢ (`/admin/orders`, `MyOrdersModal`, `MyReturnsModal`)
> *(Trang nghiệp vụ quan trọng nhất — hay bị hỏi vấn đáp: trừ kho ở đâu, hủy đơn có hoàn kho không, đổi trả hoạt động sao?)*

### 5.1. Thông tin chép vào vở
- **Dùng 6 Table (Collection) trong MongoDB:**
  1. `orders` — đơn hàng (`orderCode`, `customer`, `items`, `shippingFee`, `discountAmount`, `totalAmount`, `status`, `paymentStatus`).
  2. `products` — trừ tồn kho đúng biến thể (`size`, `color`) khi đặt hàng; cộng hoàn lại tồn kho khi hủy đơn.
  3. `users` — thông tin tài khoản khách hàng (`customer.customerId`).
  4. `promotions` & `promotionusages` — áp mã giảm giá và hoàn lượt dùng voucher nếu hủy đơn.
  5. `returnrequests` — phiếu đổi size/mẫu hoặc trả hàng hoàn tiền (`returnCode`, `orderId`, `requestType`, `items`, `reason`, `images`, `bankInfo`, `status`).
- **Chỉ chỗ tìm là thấy luôn:**

| Nghiệp vụ Cô hay hỏi | `Ctrl + P` mở file | `Ctrl + F` gõ từ khóa |
|---|---|---|
| Đặt hàng & trừ tồn kho theo size/màu | `orderController.js` | `const createOrder = async` |
| Hủy đơn → tự động hoàn tồn kho + hoàn voucher | `orderController.js` | `status === 'cancelled'` |
| Xuất hóa đơn PDF A4 & gửi Gmail | `orderController.js` | `generateOrderPDF` |
| Giao diện xem đơn hàng & nút "Yêu cầu Đổi / Trả" | `MyOrdersModal.jsx` | `openReturnRequestModal` |
| Backend kiểm tra điều kiện & tạo phiếu Đổi/Trả | `returnRequestController.js` | `createReturnRequest` |
| Giao diện form Đổi/Trả của khách | `ReturnRequestModal.jsx` | `handleSubmit` |

---

## BÀI 6 – CHUYÊN ĐỀ CÂU HỎI VỀ AI (BE 2)
> **Trúng câu hỏi BE 2 của Cô:** *"Sử dụng AI: phải biết câu prompt tạo, lấy trong bao nhiêu bảng/bản ghi dữ liệu, AI dùng giải thuật gì để làm, hiểu được luồng dữ liệu..."*

### 6.1. Nguyên tắc sống còn: TRẢ LỜI TRUNG THỰC 2 vế
| Vế | Sự thật của dự án M.B.B.C |
|---|---|
| **1. Dùng AI để hỗ trợ lập trình (AI Coding Assistant)** | ✅ **CÓ** — dùng AI trong IDE để sinh khung code, gợi ý sửa lỗi, review theo `PROJECT_RULES.md`. |
| **2. Tích hợp mô hình AI (Gemini/OpenAI/ML) chạy trong hệ thống** | ❌ **CHƯA** — trong `server/package.json` không cài thư viện AI. Các chức năng thông minh (chọn mã giảm giá tốt nhất, xếp hạng bán chạy) là **thuật toán rule-based / thống kê** do nhóm tự code. |

### 6.2. Học thuộc 4 ý trả lời đúng trọng tâm câu hỏi của Cô

#### Ý 1 – Câu Prompt mẫu nhóm đã dùng *(Công thức 4 phần: Ngữ cảnh → Yêu cầu → Ràng buộc → Đầu ra)*
```text
[Prompt mẫu 1 – Làm chức năng Đổi/Trả hàng]
Đọc file PROJECT_RULES.md. Dự án dùng React + Tailwind (không gradient), Express, MongoDB/Mongoose.
Hãy làm chức năng Đổi/Trả hàng phía khách hàng: Model ReturnRequest, controller, routes,
modal React tạo yêu cầu và xem danh sách. Chỉ cho đơn hàng trạng thái delivered,
validate cả FE và BE, báo lỗi tiếng Việt. Liệt kê file cần tạo/sửa trước khi code.
```
```text
[Prompt mẫu 2 – Sửa 1 cột trong Backend/Frontend ngay tại phòng bảo vệ]
Dự án M.B.B.C (React + Tailwind không gradient, Express, Mongoose).
Thêm cột email vào bảng suppliers (Supplier.js, supplierController.js, SupplierFormModal.jsx,
SuppliersPage.jsx), validate email hợp lệ, cho tìm kiếm theo email. Ghi rõ code cũ và code mới.
```

#### Ý 2 – Lấy trong bao nhiêu bảng & bản ghi dữ liệu?
- **Số bảng (Collections):** Toàn hệ thống có **12 bảng** trong MongoDB Atlas. Khi nhờ AI viết chức năng nào, chỉ cung cấp **đúng các file Model/Controller liên quan** (ví dụ: Đổi/Trả đụng 4 bảng `returnrequests, orders, products, users`; Tra cứu SP–NCC đụng 2 bảng `products, suppliers`; Khuyến mãi đụng 4 bảng `promotions, promotionusages, usersavedpromotions, products`).
- **Số bản ghi (Documents):** AI coding chỉ đọc code/schema, không đọc dữ liệu thật trong DB. Khi hệ thống chạy truy vấn (hoặc gọi AI API), luôn dùng `.limit(...)` (ví dụ 10–20 bản ghi/lần) để chống chậm server và tiết kiệm token.

#### Ý 3 – Giải thuật đang dùng trong dự án là gì?
1. **Chọn khuyến mãi tốt nhất** ([promotionEngine.js dòng 238](./server/services/promotionEngine.js#L238) – `evaluateBestPromotion`):
   - **Giải thuật:** Rule-based kết hợp **Tham lam (Greedy)** — lọc khuyến mãi còn hạn (`getComputedStatus`) → kiểm tra điều kiện đơn/danh mục/lượt dùng (`validatePromotionEligibility`) → tính số tiền giảm (`calculateDiscountAmount`) → **chọn mã giảm nhiều tiền nhất**.
   - **Độ phức tạp:** `O(P × N)` *(P = số khuyến mãi, N = số sản phẩm trong giỏ)*.
2. **Xếp hạng bán chạy** (`productController.js`, Ctrl+F `best_seller`): gom nhóm `orders` bằng `$group` + `$sum` số lượng bán → sắp xếp giảm dần (`$sort`).
3. **Tìm kiếm sản phẩm:** so khớp biểu thức chính quy không phân biệt hoa thường (`$regex`, `$options: 'i'`).

#### Ý 4 – Nếu Cô yêu cầu thêm 1 API có AI gợi ý ngay tại chỗ (dự phòng 2 mức)
- **Mức 1 (Không cần API key – thuật toán Content-based Filtering):** Tính điểm tương đồng `score = 3*(cùng danh mục) + 2*(độ gần giá) + (số sao/5)` trên tối đa **200 bản ghi** bảng `products`, sắp xếp giảm dần lấy Top 4 (`O(n log n)`).
- **Mức 2 (Gọi Gemini API – kỹ thuật RAG đơn giản):** Backend lấy **20 sản phẩm** đang bán từ bảng `products` (`name, category, price`) → ghép vào prompt *(vai trò + 20 SP + ràng buộc chỉ gợi ý trong danh sách + câu hỏi khách)* → gửi tới Gemini API (mô hình LLM kiến trúc **Transformer**, cơ chế **self-attention**, dự đoán token tiếp theo) bằng `fetch` có sẵn trong Node.js, API key giấu trong `server/.env`.

```mermaid
sequenceDiagram
  participant U as Khách (React)
  participant BE as Express Backend
  participant DB as MongoDB (bảng products)
  participant AI as Gemini API
  U->>BE: POST { question }
  BE->>DB: lấy 20 sản phẩm active (name, category, price)
  DB-->>BE: danh sách 20 sản phẩm
  BE->>BE: ghép Prompt (vai trò + 20 SP + ràng buộc + câu hỏi)
  BE->>AI: POST generateContent (kèm GEMINI_API_KEY trong .env)
  AI-->>BE: câu trả lời gợi ý
  BE-->>U: JSON { answer }
```

---

# 💬 PHẦN 2: 8 CÂU VẤN ĐÁP NHANH KHI ĐANG SỬA CODE

1. **Sửa code xong có cần tắt bật lại không?** → FE có **Vite HMR**, BE có **nodemon**, lưu (`Ctrl+S`) là tự cập nhật.
2. **`useState` khác `useEffect` sao?** → `useState` giữ dữ liệu (đổi là vẽ lại giao diện); `useEffect` chạy tác vụ phụ (gọi API khi mở trang `[]` hoặc khi biến đổi `[supplier]`).
3. **Sao phải validate cả FE và BE?** → FE để báo nhanh cho khách; BE để chặn người dùng gọi thẳng API bằng Postman (lớp bảo vệ thật).
4. **`populate` khác `$lookup` sao?** → `populate` của Mongoose viết gọn cho nối đơn giản; `$lookup` của MongoDB chạy trong `aggregate` khi cần kết hợp `$group`, `$sum`, `$sort`.
5. **Mã lỗi HTTP trong dự án?** → `200` OK, `201` tạo thành công, `400` sai dữ liệu, `401` chưa đăng nhập, `403` không phải admin / bị khóa, `404` không tìm thấy, `500` lỗi server.
6. **Xóa mềm (Soft Delete) là gì?** → Đổi `status` thành `'deleted'` hoặc `'inactive'` thay vì xóa hẳn khỏi DB, để giữ nguyên lịch sử đơn hàng và thống kê doanh thu.
7. **`p.supplier?.name || '—'` nghĩa là gì?** → `?.` truy cập an toàn không sập web nếu `supplier` là `null`; `||` hiện giá trị mặc định nếu rỗng.
8. **Lỡ đang live code bị trắng trang thì sao?** → Bấm `F12 → Console` đọc dòng lỗi đỏ (hoặc xem terminal server) rồi nói bình tĩnh: *"Dạ em xem log lỗi để sửa ngay ạ."*

---

> 🍀 **Câu chốt sau mỗi lần demo:**
> *"Dạ em đã hoàn thành phần sửa ở tầng [Model / Controller / Route / Giao diện], em xin phép test trực tiếp trên trình duyệt và kiểm tra lại dữ liệu trong MongoDB Atlas ạ."*
