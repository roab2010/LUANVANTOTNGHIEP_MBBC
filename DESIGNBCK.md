# 🎓 HƯỚNG DẪN BẢO VỆ TRƯỚC HỘI ĐỒNG – CÂU HỎI DỰ KIẾN & LỜI GIẢI CHI TIẾT
> **Dự án:** M.B.B.C – Hệ thống quản lý bán hàng & kho hàng trên nền tảng Web
> **Đi kèm 2 tài liệu:** [`HUONG_DAN_BAO_VE.md`](./HUONG_DAN_BAO_VE.md) (bản đồ chức năng, lý thuyết) và [`KICH_BAN_SUA_CODE_TRUC_TIEP.md`](./KICH_BAN_SUA_CODE_TRUC_TIEP.md) (30 tình huống sửa code).
> **Mục tiêu file này:** Bám sát **đúng các dạng câu hỏi hội đồng hay ra** (ảnh thông báo của khoa), mỗi câu có: *Câu hỏi → Bản chất → File cần mở → Code CŨ / Code MỚI → Giải thích từng dòng → Cách test → Câu trả lời mẫu*.

---

## 📌 CÂU HỎI DỰ KIẾN CỦA HỘI ĐỒNG (theo thông báo)

| Nhóm | Câu hỏi | Mục trong tài liệu |
|---|---|---|
| **Front end** | 1. Tạo 1 tab mới trên menu (Header) | [Phần A1](#a1-tạo-1-tab-mới-trên-menu-header) |
| | 2. Tạo 1–2 textbox + 1 nút: truy vấn đổ dữ liệu vào textbox (1 bảng hoặc kết nhiều bảng) | [Phần A2](#a2-textbox--nút-truy-vấn-đổ-dữ-liệu-vào-textbox) |
| | 3. Định dạng lại 1 phần layout | [Phần A3](#a3-định-dạng-lại-1-phần-layout) |
| **Back end** | 1. Thêm / xóa / sửa / truy vấn nối dữ liệu trong 1 cột bất kỳ | [Phần B1](#b1-thêm--xóa--sửa--truy-vấn-nối-dữ-liệu-trong-1-cột) |
| | 2. Sử dụng AI: câu prompt, lấy bao nhiêu dữ liệu, giải thuật gì, luồng dữ liệu | [Phần B2](#b2-câu-hỏi-về-ai) |
| Bổ sung | Câu hỏi lý thuyết hay gặp khi đang sửa code | [Phần C](#c-câu-hỏi-vấn-đáp-thêm-khi-đang-live-code) |
| Tra nhanh | Cheat sheet | [Phần D](#d-cheat-sheet-tra-nhanh-trong-phòng-bảo-vệ) |

---

## 0. CHIẾN THUẬT TRONG PHÒNG BẢO VỆ (ĐỌC TRƯỚC)

1. **Chuẩn bị trước khi vào phòng:**
   - Mở sẵn 2 terminal: `cd server && npm run dev` (port 5000) và `cd client && npm run dev` (port 5173).
   - Mở sẵn VS Code ở thư mục dự án, trình duyệt ở `http://localhost:5173`, tài khoản admin `admin@quanlybanhang.com / Admin@123`.
   - Mở sẵn MongoDB Atlas / Compass (để chứng minh dữ liệu thay đổi trong DB).
2. **Khi nhận đề, luôn nói theo khung 4 bước** (hội đồng chấm phần này rất nhiều):
   > *"Dạ, yêu cầu này em sẽ sửa ở **[FE / BE / cả 2]**. Luồng dữ liệu là: giao diện React → gọi API qua Axios → Route Express → Controller → Model Mongoose → MongoDB. Em sẽ mở file … , sửa …, rồi test bằng …"*
3. **Tìm file nhanh:** `Ctrl + P` (tìm file theo tên) → `Ctrl + F` (tìm chữ trong file) → `Ctrl + Shift + F` (tìm trong toàn dự án).
4. **Sửa xong phải test trước mặt hội đồng.** Lỗi thì đọc Console trình duyệt (`F12`) hoặc terminal server, đừng hoảng.
5. **Trước khi sửa, nên tạo nhánh git** để lỡ sai có thể quay lại: `git checkout -b bao-ve` (sửa sai → `git checkout .`).

### Sơ đồ luồng dữ liệu chung của dự án (dùng để giải thích mọi câu)

```mermaid
flowchart LR
  A["React Component (pages/...)"] -->|"gọi hàm"| B["services/xxxApi.js (Axios)"]
  B -->|"HTTP GET/POST/PUT/DELETE + Bearer token"| C["server.js -> routes/xxxRoutes.js"]
  C -->|"middleware: authenticateToken, requireAdmin"| D["controllers/xxxController.js"]
  D -->|"Mongoose: find / create / update / populate / aggregate"| E["models/Xxx.js"]
  E --> F[("MongoDB Atlas")]
  F -->|"JSON { success, data }"| A
```

---

# PHẦN A – FRONT END

## A1. Tạo 1 tab mới trên menu (Header)

> **Hội đồng hỏi:** *"Em thêm cho thầy 1 tab mới tên **'LIÊN HỆ'** (hoặc 'TRA CỨU', 'TIN TỨC'…) trên thanh menu, bấm vào thì chuyển sang 1 trang mới."*

### 1. Bản chất
- Thanh menu khách hàng nằm trong component dùng chung **`StoreHeader.jsx`** → sửa 1 chỗ, mọi trang đều có.
- Một "tab" = 1 **nút bấm** trong `<nav>` + 1 **Route** (đường dẫn URL) trong `App.jsx` + 1 **Page** (component trang).
- Điều hướng không reload trang nhờ `useNavigate()` của **React Router** (đặc trưng SPA).

### 2. Các file cần mở
| Bước | File | Việc làm |
|---|---|---|
| 1 | `client/src/pages/customer/ContactPage.jsx` | **Tạo mới** trang |
| 2 | [client/src/App.jsx](./client/src/App.jsx#L25-L46) | Import trang + khai báo `<Route>` |
| 3 | [client/src/components/common/StoreHeader.jsx](./client/src/components/common/StoreHeader.jsx#L413-L425) | Thêm nút trong menu Desktop (Ctrl+F: `ƯU ĐÃI / VOUCHER`) |
| 4 | [client/src/components/common/StoreHeader.jsx](./client/src/components/common/StoreHeader.jsx#L721-L734) | Thêm nút trong menu Mobile (Ctrl+F: `ƯU ĐÃI & VOUCHER`) |

### 3. Code

**Bước 1 – Tạo trang mới** `client/src/pages/customer/ContactPage.jsx` (copy khung của `PromotionsCenterPage.jsx`):
```jsx
// CODE MỚI (file mới hoàn toàn)
import StoreHeader from '../../components/common/StoreHeader';   // Thanh menu dùng chung
import StoreModals from '../../components/common/StoreModals';   // Giỏ hàng, checkout... dùng chung

const ContactPage = () => {
  return (
    <div className="min-h-screen bg-white font-['Montserrat',sans-serif]">
      <StoreHeader />
      <StoreModals />

      {/* pt-24: chừa khoảng trống vì Header đang fixed ở trên cùng */}
      <main className="pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <h1 className="text-3xl font-black uppercase tracking-tight">Liên hệ</h1>
        <p className="mt-2 text-sm text-neutral-500">Hotline: 0909 000 000 – Email: admin@quanlybanhang.com</p>
      </main>
    </div>
  );
};

export default ContactPage;
```

**Bước 2 – Khai báo Route** trong [App.jsx](./client/src/App.jsx#L26):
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

// CODE MỚI – thêm 1 Route ngay dưới
<Route path="/promotions" element={<PromotionsCenterPage />} />
<Route path="/contact" element={<ContactPage />} />
```
> ⚠️ Route phải đặt **trên** dòng `<Route path="*" ...>` (route 404), nếu đặt dưới sẽ bị chuyển về trang chủ.

**Bước 3 – Thêm nút trên menu Desktop** trong [StoreHeader.jsx](./client/src/components/common/StoreHeader.jsx#L413-L425):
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

// CODE MỚI – chèn khối LIÊN HỆ ngay TRƯỚC thẻ </nav>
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
**Giải thích:**
- `navigate('/contact')`: đổi URL sang `/contact` mà không tải lại trang → React Router render `ContactPage`.
- `isHeaderActive`: biến có sẵn trong Header – khi cuộn xuống/hover thì nền trắng chữ đen, ở đầu trang chủ thì nền trong suốt chữ trắng. Copy y chang class của các tab khác để tab mới **đồng bộ giao diện**.

**Bước 4 – Thêm vào menu Mobile** (dòng 721 – 734, Ctrl+F `ƯU ĐÃI & VOUCHER`), chèn ngay dưới khối đó:
```jsx
// CODE MỚI
              {/* LIÊN HỆ (mobile) */}
              <div className="border-b border-neutral-100 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);   // đóng drawer trước khi chuyển trang
                    navigate('/contact');
                  }}
                  className="w-full text-left py-2 text-[13px] font-bold uppercase tracking-[0.14em] text-neutral-800 hover:text-black"
                >
                  LIÊN HỆ
                </button>
              </div>
```

### 4. Biến thể: thêm tab ở **menu Admin** (sidebar)
Menu admin là 1 **mảng cấu hình** trong [AdminLayout.jsx](./client/src/layouts/AdminLayout.jsx#L92-L101) → chỉ cần thêm 1 phần tử:
```jsx
// CODE CŨ (dòng 101)
  { label: 'Nhật ký hoạt động', path: '/admin/activity-logs', icon: ActivityLogIcon },

// CODE MỚI
  { label: 'Nhật ký hoạt động', path: '/admin/activity-logs', icon: ActivityLogIcon },
  { label: 'Tra cứu', path: '/admin/lookup', icon: ChartIcon },   // tái sử dụng icon có sẵn
```
và trong `App.jsx` thêm **route con** bên trong `<Route path="/admin" ...>`:
```jsx
<Route path="lookup" element={<LookupPage />} />
```
> Vì là route con của `/admin` (được bọc `ProtectedRoute role="admin"`), trang mới **tự động được bảo vệ**, khách hàng không vào được.

### 5. Cách test
`Ctrl + S` lưu → trình duyệt tự cập nhật (Vite HMR) → thấy tab **LIÊN HỆ** → bấm → URL đổi thành `/contact`. Thu nhỏ trình duyệt → mở hamburger → thấy tab ở mobile.

### 6. Câu trả lời mẫu
> *"Dạ, Header là component dùng chung nên em chỉ thêm 1 nút trong `StoreHeader.jsx`, dùng `useNavigate` của React Router để chuyển trang không reload. Đồng thời em khai báo Route `/contact` trong `App.jsx` trỏ tới component trang mới. Em thêm cả ở menu mobile để đảm bảo responsive."*

---

## A2. Textbox + nút: truy vấn đổ dữ liệu vào textbox

> **Hội đồng hỏi:** *"Em tạo 1 ô textbox nhập tên/mã, bấm nút **Tìm** thì đổ dữ liệu vào các textbox bên dưới. Truy vấn 1 bảng trước, sau đó nối nhiều bảng."*

### Bản chất chung (nói trước khi code)
1. **State React:** mỗi textbox gắn với 1 biến state (`useState`) → gõ chữ thì `onChange` cập nhật state (*controlled input*).
2. **Nút bấm** gọi hàm `async` → gọi API qua Axios → nhận JSON → `setState` → React tự vẽ lại → dữ liệu hiện vào textbox.
3. **Truy vấn 1 bảng** = `Model.find()` một collection. **Nối nhiều bảng** trong MongoDB = `populate()` (theo `ref`) hoặc `aggregate` với `$lookup` (tương đương `JOIN` trong SQL).

---

### A2.1 – Truy vấn **1 bảng** (bảng `products`) – KHÔNG cần sửa Backend

**Đề:** Nhập tên sản phẩm → bấm "Tìm" → đổ **Giá bán, Tồn kho, Danh mục** vào 3 textbox.

**Vì sao không cần sửa BE?** API công khai `GET /api/products?search=...` đã có sẵn ([productController.js](./server/controllers/productController.js#L52-L53)):
```js
// Code có sẵn – tìm theo tên không phân biệt hoa thường
if (search) {
  filter.name = { $regex: search, $options: 'i' };
}
```
Frontend đã có hàm `getProducts(params)` trong [productApi.js](./client/src/services/productApi.js).

**Code FE** – đặt vào trang mới ở A1 (`ContactPage.jsx`) hoặc tạo `LookupPage.jsx`:
```jsx
// CODE MỚI
import { useState } from 'react';
import { getProducts } from '../../services/productApi';

const ProductLookup = () => {
  // 1 state cho ô nhập + 1 state chứa kết quả đổ vào textbox
  const [keyword, setKeyword] = useState('');
  const [result, setResult] = useState({ price: '', stock: '', category: '' });
  const [error, setError] = useState('');

  const handleSearch = async () => {
    setError('');
    if (!keyword.trim()) {                       // Validate FE: không cho để trống
      setError('Vui lòng nhập tên sản phẩm');
      return;
    }
    try {
      // GET /api/products?search=keyword&limit=1
      const res = await getProducts({ search: keyword.trim(), limit: 1 });
      const product = res.data.data.products[0]; // Cấu trúc response: { success, data: { products, pagination } }

      if (!product) {
        setResult({ price: '', stock: '', category: '' });
        setError('Không tìm thấy sản phẩm');
        return;
      }
      // Đổ dữ liệu vào các textbox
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
    <div className="max-w-md space-y-3 p-5 border border-neutral-200 rounded-lg shadow-sm">
      <div className="flex gap-2">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Nhập tên sản phẩm..."
          className="flex-1 border border-neutral-300 rounded px-3 py-2 text-sm"
        />
        <button onClick={handleSearch} className="px-4 py-2 bg-black text-white text-sm font-bold rounded">
          Tìm
        </button>
      </div>
      {error && <p className="text-red-600 text-sm">{error}</p>}

      {/* readOnly: textbox chỉ để hiển thị kết quả */}
      <input readOnly value={result.price} placeholder="Giá bán" className="w-full border rounded px-3 py-2 text-sm bg-neutral-50" />
      <input readOnly value={result.stock} placeholder="Tồn kho" className="w-full border rounded px-3 py-2 text-sm bg-neutral-50" />
      <input readOnly value={result.category} placeholder="Danh mục" className="w-full border rounded px-3 py-2 text-sm bg-neutral-50" />
    </div>
  );
};

export default ProductLookup;
```
Rồi trong `ContactPage.jsx` thêm `import ProductLookup from './ProductLookup';` và đặt `<ProductLookup />` trong `<main>` (nếu viết chung file thì dùng trực tiếp).

**Test:** gõ "tee" → bấm Tìm → 3 ô hiện giá/tồn/danh mục. Gõ "xyz" → báo "Không tìm thấy sản phẩm".

---

### A2.2 – Truy vấn **nối nhiều bảng** (`products` ⨝ `suppliers`) – CÓ sửa Backend

**Đề:** Nhập tên sản phẩm → đổ **Tên sản phẩm, Giá, Tên nhà cung cấp, SĐT nhà cung cấp**.

**Bản chất:** Trong [Product.js](./server/models/Product.js#L81-L85) có trường khóa ngoại:
```js
supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
```
→ `populate('supplier')` sẽ thay ObjectId bằng cả document nhà cung cấp (giống `JOIN products p ON p.supplier = s._id`). Thông tin nhà cung cấp là dữ liệu nội bộ nên làm API **chỉ admin** gọi được.

**Các file:**
| Tầng | File | Việc |
|---|---|---|
| BE | `server/controllers/lookupController.js` | **Tạo mới** |
| BE | `server/routes/lookupRoutes.js` | **Tạo mới** |
| BE | [server/server.js](./server/server.js#L29-L31) | Đăng ký route |
| FE | `client/src/services/lookupApi.js` | **Tạo mới** |
| FE | `client/src/pages/admin/LookupPage.jsx` | **Tạo mới** + route + menu (xem A1 mục 4) |

**BE – Controller** `server/controllers/lookupController.js`:
```js
// CODE MỚI
const Product = require('../models/Product');
const Order = require('../models/Order');

// GET /api/lookup/product-supplier?name=...
// Nối 2 bảng: products + suppliers
const getProductWithSupplier = async (req, res) => {
  try {
    const { name } = req.query;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập tên sản phẩm' });
    }

    const product = await Product.findOne({ name: { $regex: name.trim(), $options: 'i' } })
      .select('name price stock category supplier')   // chỉ lấy cột cần thiết
      .populate('supplier', 'name phone address');    // JOIN sang bảng suppliers, lấy 3 cột

    if (!product) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    }

    res.json({ success: true, data: product });
  } catch (error) {
    console.error('Lỗi tra cứu:', error);
    res.status(500).json({ success: false, message: 'Lỗi server, vui lòng thử lại sau' });
  }
};

// GET /api/lookup/order?code=DH-...
// Nối 3 bảng: orders + users (khách) + products (sản phẩm trong đơn)
const getOrderDetailJoin = async (req, res) => {
  try {
    const { code } = req.query;
    const order = await Order.findOne({ orderCode: code?.trim() })
      .populate('customer.customerId', 'fullName email phone')  // JOIN users
      .populate('items.product', 'name category price');        // JOIN products

    if (!order) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    }
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server, vui lòng thử lại sau' });
  }
};

module.exports = { getProductWithSupplier, getOrderDetailJoin };
```

**BE – Route** `server/routes/lookupRoutes.js`:
```js
// CODE MỚI
const express = require('express');
const router = express.Router();
const { getProductWithSupplier, getOrderDetailJoin } = require('../controllers/lookupController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/roleMiddleware');

router.use(authenticateToken, requireAdmin);   // Chỉ admin
router.get('/product-supplier', getProductWithSupplier);
router.get('/order', getOrderDetailJoin);

module.exports = router;
```

**BE – Đăng ký** trong [server.js](./server/server.js#L31):
```js
// CODE CŨ
app.use('/api/returns', require('./routes/returnRequestRoutes'));

// CODE MỚI – thêm 1 dòng
app.use('/api/returns', require('./routes/returnRequestRoutes'));
app.use('/api/lookup', require('./routes/lookupRoutes'));
```
> ⚠️ Sửa file backend thì `nodemon` tự restart. Nếu chạy `npm start` thì phải tắt bật lại server.

**FE – Service** `client/src/services/lookupApi.js`:
```js
// CODE MỚI
import api from './api';   // api đã tự gắn token Bearer qua interceptor

export const lookupProductSupplier = (name) => api.get('/lookup/product-supplier', { params: { name } });
export const lookupOrder = (code) => api.get('/lookup/order', { params: { code } });
```

**FE – Trang** `client/src/pages/admin/LookupPage.jsx`:
```jsx
// CODE MỚI
import { useState } from 'react';
import { lookupProductSupplier } from '../../services/lookupApi';

const emptyForm = { name: '', price: '', supplierName: '', supplierPhone: '' };

const LookupPage = () => {
  const [keyword, setKeyword] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();               // chặn form reload trang
    setError('');
    setLoading(true);
    try {
      const res = await lookupProductSupplier(keyword);
      const p = res.data.data;
      setForm({
        name: p.name,
        price: p.price.toLocaleString('vi-VN') + ' ₫',
        supplierName: p.supplier?.name || 'Chưa gán nhà cung cấp',  // ?. tránh lỗi khi supplier = null
        supplierPhone: p.supplier?.phone || '—',
      });
    } catch (err) {
      setForm(emptyForm);
      setError(err.response?.data?.message || 'Không thể tra cứu');
    } finally {
      setLoading(false);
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
      <h1 className="text-lg font-bold mb-4">Tra cứu sản phẩm & nhà cung cấp</h1>
      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Nhập tên sản phẩm"
          className="flex-1 h-10 px-3 border border-gray-300 rounded-lg text-sm"
        />
        <button disabled={loading} className="px-4 h-10 bg-indigo-600 text-white text-sm font-semibold rounded-lg">
          {loading ? 'Đang tìm...' : 'Tìm'}
        </button>
      </form>
      {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Tên sản phẩm" value={form.name} />
        <Field label="Giá bán" value={form.price} />
        <Field label="Nhà cung cấp" value={form.supplierName} />
        <Field label="SĐT nhà cung cấp" value={form.supplierPhone} />
      </div>
    </div>
  );
};

export default LookupPage;
```
Gắn route + menu admin như **A1 mục 4** (`import LookupPage from './pages/admin/LookupPage';` + `<Route path="lookup" element={<LookupPage />} />`).

### Cách nối bảng thứ 2: `aggregate + $lookup` (nếu hội đồng hỏi "không dùng populate thì sao?")
```js
const result = await Product.aggregate([
  { $match: { name: { $regex: name, $options: 'i' } } },     // WHERE name LIKE '%...%'
  {
    $lookup: {                                                // LEFT JOIN suppliers
      from: 'suppliers',          // tên collection (số nhiều, chữ thường)
      localField: 'supplier',     // products.supplier
      foreignField: '_id',        // suppliers._id
      as: 'supplierInfo',         // kết quả là 1 MẢNG
    },
  },
  { $unwind: { path: '$supplierInfo', preserveNullAndEmptyArrays: true } }, // mảng -> object, giữ SP chưa có NCC
  { $project: { name: 1, price: 1, 'supplierInfo.name': 1, 'supplierInfo.phone': 1 } }, // SELECT cột
  { $limit: 1 },
]);
```
| SQL | MongoDB |
|---|---|
| `SELECT` cột | `.select()` / `$project` |
| `WHERE` | `find({...})` / `$match` |
| `JOIN` | `.populate()` / `$lookup` |
| `GROUP BY`, `SUM`, `COUNT` | `$group` + `$sum` |
| `ORDER BY` | `.sort()` / `$sort` |

### Cách test
Đăng nhập admin → menu **Tra cứu** → nhập tên 1 sản phẩm có gán nhà cung cấp → bấm **Tìm** → 4 ô hiện dữ liệu. Có thể test API riêng bằng `F12 → Network` xem response JSON có object `supplier` lồng bên trong.

### Câu trả lời mẫu
> *"Dạ, MongoDB là NoSQL nên không có JOIN như SQL. Bảng Product lưu `supplier` là ObjectId có `ref: 'Supplier'`, em dùng `populate()` để Mongoose tự truy vấn thêm bảng suppliers và ghép vào kết quả. Nếu cần xử lý phức tạp hơn thì dùng `aggregate` với `$lookup`. Ở frontend, em dùng state React cho từng textbox, bấm nút thì gọi API qua Axios, nhận JSON rồi `setForm` để đổ dữ liệu vào."*

---

## A3. Định dạng lại 1 phần layout

> **Hội đồng hỏi:** *"Em đổi lưới sản phẩm từ 4 cột thành 3 cột / đổi màu, căn giữa, đổi kích thước chữ / đổi thứ tự 2 khối…"*

### Bản chất
Dự án dùng **Tailwind CSS**: định dạng bằng **class tiện ích** ngay trong `className`, không viết file CSS riêng.
- Tiền tố responsive: *(không tiền tố)* = mobile, `sm:` ≥ 640px, `md:` ≥ 768px, `lg:` ≥ 1024px.
- **Quy tắc dự án: KHÔNG dùng gradient** (PROJECT_RULES mục 3) – nếu hội đồng bảo đổi màu nền thì dùng màu đơn (`bg-indigo-600`), không dùng `bg-gradient-...`.

### Ví dụ 1 – Lưới sản phẩm trang danh mục 4 cột → 3 cột
File: [CategoryPage.jsx](./client/src/pages/customer/CategoryPage.jsx#L770) – Ctrl+F `lg:grid-cols-4` (có **2 chỗ**: dòng 721 là khung loading skeleton, dòng 770 là lưới thật → sửa cả 2 cho đồng bộ).
```jsx
// CODE CŨ
<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">

// CODE MỚI – màn hình lớn chỉ còn 3 cột, khoảng cách rộng hơn
<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-10">
```
**Giải thích:** `grid-cols-2` mobile 2 cột, `md:grid-cols-3` tablet 3 cột, `lg:grid-cols-3` desktop 3 cột (trước là 4); `gap-*` là khoảng cách giữa các ô (1 đơn vị = 4px).

### Ví dụ 2 – Đổi tiêu đề trang danh mục: căn giữa, chữ to hơn, đổi màu
File: `CategoryPage.jsx` – Ctrl+F `{displayTitle}` (khoảng dòng 549), sửa `className` của thẻ `<h1>` bao ngoài:
```jsx
// CODE MỚI – ví dụ thêm các class sau vào thẻ <h1>
className="text-center text-4xl sm:text-6xl font-black uppercase text-indigo-700"
```
| Muốn | Class |
|---|---|
| Căn giữa chữ | `text-center` |
| Cỡ chữ | `text-sm` → `text-base` → `text-xl` → `text-4xl` → `text-6xl` |
| Đậm | `font-medium` / `font-bold` / `font-black` |
| Màu chữ / nền | `text-red-600`, `bg-neutral-100` |
| Bo góc / đổ bóng | `rounded-lg`, `shadow-md` |
| Đảo thứ tự 2 khối | khối cha `flex flex-col-reverse md:flex-row` hoặc khối con `order-first` / `order-last` |
| Ẩn trên mobile | `hidden md:block` |

### Ví dụ 3 – Đổi bảng nhà cung cấp (admin): thêm cột STT căn giữa, ghi chú cắt ngắn
File: [SuppliersPage.jsx](./client/src/pages/admin/suppliers/SuppliersPage.jsx#L225-L234). Muốn ẩn cột "Ghi chú" trên màn hình nhỏ: thêm `className="hidden md:table-cell"` cho cả `<th>Ghi chú</th>` và `<td>` tương ứng.

### Câu trả lời mẫu
> *"Dạ dự án dùng Tailwind CSS theo hướng utility-first, mỗi class là 1 thuộc tính CSS, có tiền tố `sm: md: lg:` để responsive theo mobile-first. Em đổi `lg:grid-cols-4` thành `lg:grid-cols-3` thì trên màn hình ≥1024px lưới còn 3 cột, còn mobile vẫn 2 cột."*

---

# PHẦN B – BACK END

## B1. Thêm / xóa / sửa / truy vấn nối dữ liệu trong 1 cột

> **Hội đồng hỏi:** *"Bảng Nhà cung cấp em thêm cột **Email**. Cho thêm/sửa được trên giao diện, hiển thị trên bảng. Sau đó xóa cột đó đi / đổi tên cột / truy vấn nối theo cột đó."*

> 💡 Dùng bảng **Supplier** để làm vì controller đơn giản nhất (không có upload ảnh, biến thể). Với bảng Product đã có hướng dẫn chi tiết ở [KICH_BAN Tình huống 7](./KICH_BAN_SUA_CODE_TRUC_TIEP.md).

### Bản chất – "1 cột" phải đi qua 4 tầng
```mermaid
flowchart LR
  M["1. Model: khai báo field trong Schema"] --> C["2. Controller: đọc req.body, validate, lưu"]
  C --> F["3. Form FE: state + input gửi lên"]
  F --> T["4. Table FE: hiển thị cột"]
```
> MongoDB **không cần ALTER TABLE**: document cũ chưa có cột vẫn đọc bình thường (giá trị lấy theo `default`). Đây là ưu điểm *schema linh hoạt* của NoSQL – nên nói khi trả lời.

---

### B1.1 – THÊM cột `email` vào bảng `suppliers`

**Tầng 1 – Model** [server/models/Supplier.js](./server/models/Supplier.js) – thêm sau field `address`:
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
      lowercase: true,                                        // tự chuyển chữ thường
      match: [/^$|^\S+@\S+\.\S+$/, 'Email không hợp lệ'],    // cho phép rỗng hoặc đúng định dạng
    },
    note: { ... },
```

**Tầng 2 – Controller** [server/controllers/supplierController.js](./server/controllers/supplierController.js) – 4 chỗ:
```js
// (a) createSupplier – dòng 96. CODE CŨ:
const { name, phone, address, note, status } = req.body;
// CODE MỚI:
const { name, phone, address, email, note, status } = req.body;

// (b) createSupplier – dòng 152 Supplier.create. CODE CŨ:
    const supplier = await Supplier.create({
      name: name.trim(),
      phone: phone?.trim() || '',
      address: address?.trim() || '',
      note: note?.trim() || '',
      status: status || 'active',
    });
// CODE MỚI: thêm 1 dòng
      address: address?.trim() || '',
      email: email?.trim() || '',
      note: note?.trim() || '',

// (c) updateSupplier – dòng 189: thêm email vào destructuring giống (a)

// (d) updateSupplier – dòng 264-268. CODE CŨ:
    if (address !== undefined) updateData.address = address.trim();
    if (note !== undefined) updateData.note = note.trim();
// CODE MỚI:
    if (address !== undefined) updateData.address = address.trim();
    if (email !== undefined) updateData.email = email.trim();
    if (note !== undefined) updateData.note = note.trim();
```
*(Tùy chọn để nhật ký ghi nhận thay đổi: thêm `email: existingSupplier.email,` vào `oldSupplierSnapshot` và `email: 'Email',` vào object tên cột của `diffObjects`.)*

**Giải thích:** `findByIdAndUpdate(..., { new: true, runValidators: true })` – `runValidators` bắt Mongoose chạy lại `match` khi **sửa**, nên sửa email sai định dạng cũng bị chặn → trả lỗi 400/500 kèm message tiếng Việt.

**Tầng 3 – Form** [SupplierFormModal.jsx](./client/src/pages/admin/suppliers/SupplierFormModal.jsx#L28-L49):
```jsx
// (a) State ban đầu – CODE CŨ:
    address: '',
    note: '',
// CODE MỚI:
    address: '',
    email: '',
    note: '',

// (b) useEffect khi mở form Sửa – CODE CŨ:
        address: supplier.address || '',
        note: supplier.note || '',
// CODE MỚI:
        address: supplier.address || '',
        email: supplier.email || '',
        note: supplier.note || '',
```
```jsx
// (c) Thêm ô input – chèn ngay TRƯỚC comment {/* Ghi chú */}
          {/* Email */}
          <div>
            <label htmlFor="sf-email" className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
            <input
              id="sf-email"
              name="email"                 // name trùng key trong formData -> handleChange tự cập nhật
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="vidu@congty.com"
              className="w-full h-10 px-3.5 bg-white border border-gray-300 rounded-lg text-sm"
            />
          </div>
```
> `handleChange` có sẵn dùng `e.target.name` để cập nhật đúng key → không phải viết thêm hàm. Form gửi cả `formData` lên API nên `email` tự đi theo.

**Tầng 4 – Bảng** [SuppliersPage.jsx](./client/src/pages/admin/suppliers/SuppliersPage.jsx#L229-L249):
```jsx
// Header – CODE CŨ:
                <th>Số điện thoại</th>
// CODE MỚI:
                <th>Số điện thoại</th>
                <th>Email</th>

// Body – ngay sau ô <td> chứa {supplier.phone || '—'} thêm:
                  <td><span className="text-gray-700 text-sm">{supplier.email || '—'}</span></td>
```
> ⚠️ Số `<th>` và `<td>` phải bằng nhau, nếu không bảng sẽ lệch cột. Nếu có dòng "không có dữ liệu" dùng `colSpan` thì tăng thêm 1.

**Test:** Admin → Nhà cung cấp → Thêm mới có email → bảng hiện cột Email → mở Atlas collection `suppliers` thấy field `email`. Nhập `abc@` → bị báo lỗi.

---

### B1.2 – SỬA dữ liệu của 1 cột (hàng loạt) / ĐỔI TÊN cột

Sửa 1 bản ghi thì dùng chính form Sửa ở trên. Nếu hội đồng yêu cầu **sửa hàng loạt / đổi tên cột trong DB**, viết script chạy 1 lần `server/scripts/updateColumn.js`:
```js
// CODE MỚI
const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const Supplier = require('../models/Supplier');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  // 1) SỬA: gán email mặc định cho NCC chưa có email   (UPDATE ... SET ... WHERE)
  const r1 = await Supplier.updateMany(
    { $or: [{ email: { $exists: false } }, { email: '' }] },
    { $set: { email: 'chua-cap-nhat@mbbc.vn' } }
  );
  console.log('Đã sửa:', r1.modifiedCount);

  // 2) ĐỔI TÊN cột note -> ghiChu (nếu được yêu cầu, nhớ đổi cả Model/Controller/FE)
  // await Supplier.updateMany({}, { $rename: { note: 'ghiChu' } }, { strict: false });

  await mongoose.disconnect();
})();
```
Chạy: `cd server` → `node scripts/updateColumn.js`.

### B1.3 – XÓA cột
1. **Xóa khỏi code:** bỏ field ở Model, bỏ trong Controller (destructuring, create, updateData), bỏ input ở Form và `<th>/<td>` ở Table – tức là **làm ngược lại B1.1**.
2. **Xóa dữ liệu thật trong DB** (`ALTER TABLE DROP COLUMN` tương đương):
```js
await Supplier.updateMany({}, { $unset: { email: 1 } }, { strict: false });
```
> `strict: false` cần thiết khi field đã bị xóa khỏi Schema, vì Mongoose mặc định bỏ qua field không có trong Schema.

**Giải thích khi bị hỏi "Xóa cột có làm mất dữ liệu khác không?":** `$unset` chỉ xóa đúng key đó trong mỗi document, các field khác giữ nguyên.

### B1.4 – XÓA dòng (bản ghi) theo điều kiện 1 cột
Dự án dùng **xóa mềm** cho dữ liệu quan trọng (khách hàng, danh mục). Nếu hội đồng yêu cầu xóa theo 1 cột:
```js
// Xóa cứng: các NCC đang inactive
await Supplier.deleteMany({ status: 'inactive' });
// Xóa mềm (khuyến nghị): chỉ đổi trạng thái
await Supplier.updateMany({ phone: '' }, { $set: { status: 'inactive' } });
```

### B1.5 – TRUY VẤN NỐI dữ liệu theo 1 cột
**Đề:** *"Thống kê mỗi nhà cung cấp đang cung cấp bao nhiêu sản phẩm, tổng tồn kho bao nhiêu"* (JOIN + GROUP BY trên cột `supplier`).

Thêm vào `lookupController.js` (đã tạo ở A2.2):
```js
// CODE MỚI – GET /api/lookup/supplier-stats
const getSupplierStats = async (req, res) => {
  try {
    const stats = await Product.aggregate([
      { $match: { supplier: { $ne: null } } },               // chỉ SP có NCC
      {
        $group: {                                            // GROUP BY products.supplier
          _id: '$supplier',
          productCount: { $sum: 1 },                         // COUNT(*)
          totalStock: { $sum: '$stock' },                    // SUM(stock)
        },
      },
      {
        $lookup: { from: 'suppliers', localField: '_id', foreignField: '_id', as: 'supplier' }, // JOIN
      },
      { $unwind: '$supplier' },
      { $project: { _id: 0, supplierName: '$supplier.name', productCount: 1, totalStock: 1 } },
      { $sort: { productCount: -1 } },                       // ORDER BY DESC
    ]);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server, vui lòng thử lại sau' });
  }
};
// nhớ thêm vào module.exports và route: router.get('/supplier-stats', getSupplierStats);
```
**SQL tương đương để giải thích:**
```sql
SELECT s.name, COUNT(*) AS productCount, SUM(p.stock) AS totalStock
FROM products p JOIN suppliers s ON p.supplier = s._id
GROUP BY s.name ORDER BY productCount DESC;
```
**Test nhanh không cần FE:** đăng nhập admin, F12 → Console gõ:
```js
fetch('http://localhost:5000/api/lookup/supplier-stats', { headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } }).then(r => r.json()).then(console.log)
```

### Các ví dụ truy vấn nối có sẵn trong dự án (chỉ cho hội đồng xem)
| Truy vấn | File | Từ khóa Ctrl+F |
|---|---|---|
| Sản phẩm bán chạy (gom nhóm từ đơn hàng) | `server/controllers/productController.js` | `best_seller` |
| Thống kê doanh thu, top sản phẩm | `server/controllers/statisticController.js` | `aggregate` |
| Đơn hàng kèm đánh giá của khách | `server/controllers/orderController.js` | `getMyOrders` |
| Phiếu đổi trả kèm đơn gốc + sản phẩm | `server/controllers/returnRequestController.js` | `populate('orderId'` |

---

## B2. Câu hỏi về AI

> **Hội đồng hỏi:** *"Em có dùng AI không? Prompt là gì? Lấy bao nhiêu bảng dữ liệu? AI dùng giải thuật gì? Luồng dữ liệu thế nào?"*

### ⚠️ Nguyên tắc: TRẢ LỜI TRUNG THỰC, phân biệt rõ 2 trường hợp
| Trường hợp | Thực tế dự án MBBC |
|---|---|
| **(1) Dùng AI để hỗ trợ viết code** (AI coding assistant) | ✅ **Có** – dùng trợ lý AI trong IDE để sinh khung code, giải thích lỗi, review. |
| **(2) Hệ thống có tích hợp mô hình AI chạy bên trong** (gọi API Gemini/OpenAI, Machine Learning) | ❌ **Hiện tại chưa có** – `server/package.json` không có thư viện AI. Các tính năng "thông minh" (chọn khuyến mãi tốt nhất, gợi ý bán chạy, tìm kiếm) là **thuật toán do em viết bằng luật (rule-based)** và truy vấn CSDL. |

> Không nên nói "hệ thống dùng AI" nếu không có – hội đồng mở `package.json` là biết ngay.

---

### B2.1 – Nếu hỏi về AI hỗ trợ viết code

**1. Câu prompt mẫu em đã dùng** (học thuộc 2–3 câu, nêu rõ có **ngữ cảnh + ràng buộc + đầu ra**):
```text
Đọc file PROJECT_RULES.md. Dự án dùng React + Tailwind (không gradient), Express, MongoDB/Mongoose.
Hãy làm chức năng Đổi/Trả hàng phía khách hàng: tạo Model ReturnRequest, controller, routes,
modal React tạo yêu cầu và xem danh sách. Chỉ cho đơn hàng trạng thái delivered,
validate cả FE và BE, thông báo lỗi tiếng Việt. Trước khi code hãy liệt kê file cần tạo/sửa.
```
```text
Trong orderController.js, khi admin đổi đơn sang 'cancelled' thì hoàn lại tồn kho theo
đúng biến thể size/màu. Giải thích từng dòng code cho sinh viên.
```
**Cấu trúc prompt tốt:** *Vai trò/ngữ cảnh (đọc rules, công nghệ)* → *Yêu cầu cụ thể* → *Ràng buộc (không gradient, tiếng Việt, không cài package thừa)* → *Định dạng đầu ra (liệt kê file trước, giải thích từng dòng)*.

**2. "Lấy bao nhiêu bảng dữ liệu?"** – AI coding không đọc dữ liệu thật trong DB, chỉ đọc **mã nguồn** em cung cấp (file Model, Controller liên quan). Dự án có **13 collection**:
`users, categories, products, suppliers, orders, stockhistories, reviews, activitylogs, promotions, promotionusages, usersavedpromotions, returnrequests` (+ dữ liệu master địa chỉ lấy từ API GHN, không lưu DB).
Ví dụ chức năng Đổi/Trả dùng **3 bảng**: `orders` (đơn gốc), `products` (sản phẩm), `returnrequests` (phiếu), và tham chiếu `users`.

**3. Em kiểm soát code AI sinh ra thế nào?** *(câu ăn điểm)*
> *"Em không chép nguyên. Em đọc lại từng file, chạy `npm run build` để kiểm tra lỗi biên dịch, test thủ công từng luồng (đơn chưa giao thì không cho đổi trả, gửi trùng thì bị chặn), kiểm tra dữ liệu trên MongoDB, và giữ đúng quy tắc trong PROJECT_RULES. Phần nào em không hiểu thì em yêu cầu AI giải thích từng dòng rồi mới đưa vào."*

---

### B2.2 – Nếu hỏi "Hệ thống dùng giải thuật gì?" → trình bày 3 thuật toán có thật trong code

#### (a) Thuật toán chọn khuyến mãi tốt nhất – [server/services/promotionEngine.js](./server/services/promotionEngine.js#L238) (`evaluateBestPromotion`)
- **Loại giải thuật:** Rule-based + **tham lam (greedy) chọn giá trị lớn nhất**.
- **Dữ liệu dùng:** bảng `promotions` (chương trình), `promotionusages` (lịch sử dùng mã của khách), `products` (lấy danh mục của từng sản phẩm qua `enrichItemsWithCategory`).
- **Các bước:**
  1. `getComputedStatus`: loại chương trình nháp/tạm dừng/chưa tới hạn/hết hạn/hết lượt.
  2. `validatePromotionEligibility`: kiểm tra điều kiện (giá trị đơn tối thiểu, danh mục/sản phẩm áp dụng, giới hạn lượt/khách).
  3. `getEligibleItemsAndSubtotal` + `calculateDiscountAmount`: tính số tiền giảm (theo % có trần tối đa, hoặc số tiền cố định).
  4. So sánh mọi khuyến mãi hợp lệ → **chọn cái giảm nhiều nhất**. Nếu khách tự chọn 1 mã cụ thể thì giữ mã đó, không hợp lệ thì báo lỗi rõ lý do.
- **Độ phức tạp:** O(P × N) với P = số khuyến mãi đang chạy, N = số sản phẩm trong giỏ.

#### (b) Xếp hạng "Bán chạy nhất" – `productController.js` (Ctrl+F `best_seller`)
- Gom nhóm bảng `orders` theo sản phẩm, cộng tổng `quantity` đã bán (`$group` + `$sum`), sắp xếp giảm dần → đây là **thống kê tần suất**, không phải AI.

#### (c) Tìm kiếm sản phẩm
- So khớp **biểu thức chính quy** không phân biệt hoa thường (`$regex`, `$options: 'i'`) trên cột `name`, có `text index` hỗ trợ.

---

### B2.3 – Nếu hội đồng yêu cầu: *"Thêm 1 chức năng AI gợi ý sản phẩm"* (chuẩn bị sẵn để không bị động)

Có 2 mức, nên đề xuất **Mức 1** trước vì không cần key, không cần cài thêm gói:

#### Mức 1 – Gợi ý sản phẩm tương tự bằng thuật toán **Content-based filtering** (lọc theo nội dung)
**Ý tưởng:** điểm tương đồng giữa sản phẩm đang xem và sản phẩm khác:

$$score = 3 \times [\text{cùng danh mục}] + 2 \times \left(1 - \frac{|p_1 - p_2|}{\max(p_1, p_2)}\right) + 1 \times \frac{rating}{5}$$

Thêm vào `lookupController.js`:
```js
// CODE MỚI – GET /api/lookup/recommend/:productId  (có thể để public)
const recommendProducts = async (req, res) => {
  try {
    const current = await Product.findById(req.params.productId);
    if (!current) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });

    // Lấy tối đa 200 sản phẩm đang bán (giới hạn dữ liệu đầu vào)
    const candidates = await Product.find({ _id: { $ne: current._id }, status: 'active', stock: { $gt: 0 } })
      .select('name price category image ratingAverage')
      .limit(200);

    const scored = candidates.map((p) => {
      const sameCategory = p.category === current.category ? 1 : 0;
      const priceSimilarity = 1 - Math.abs(p.price - current.price) / Math.max(p.price, current.price, 1);
      const score = 3 * sameCategory + 2 * priceSimilarity + (p.ratingAverage || 0) / 5;
      return { ...p.toObject(), score: Number(score.toFixed(3)) };
    });

    scored.sort((a, b) => b.score - a.score);          // sắp xếp điểm giảm dần
    res.json({ success: true, data: scored.slice(0, 4) }); // trả Top 4
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server, vui lòng thử lại sau' });
  }
};
```
- **Dữ liệu:** 1 bảng `products`, tối đa 200 bản ghi, 4 thuộc tính (danh mục, giá, đánh giá, tồn kho).
- **Giải thuật:** tính điểm có trọng số + sắp xếp → độ phức tạp O(n log n).

#### Mức 2 – Gọi mô hình ngôn ngữ lớn (Gemini API) để tư vấn
> Chỉ làm khi hội đồng yêu cầu và có API key. Node 18+ có sẵn `fetch` nên **không cần cài thêm thư viện**. Lưu key trong `server/.env`: `GEMINI_API_KEY=...` (không commit).
```js
// CODE MỚI – POST /api/lookup/ai-advice   body: { question: "Em cao 1m70 nặng 65kg mặc size gì?" }
const aiAdvice = async (req, res) => {
  try {
    const { question } = req.body;
    if (!question?.trim()) return res.status(400).json({ success: false, message: 'Vui lòng nhập câu hỏi' });

    // 1) Lấy dữ liệu từ DB làm ngữ cảnh: 20 sản phẩm đang bán (bảng products)
    const products = await Product.find({ status: 'active' }).select('name price category').limit(20);
    const context = products.map((p) => `- ${p.name} | ${p.category} | ${p.price}đ`).join('\n');

    // 2) Ghép prompt: vai trò + dữ liệu + ràng buộc + câu hỏi
    const prompt = `Bạn là nhân viên tư vấn của shop thời trang M.B.B.C.
Chỉ được gợi ý trong danh sách sản phẩm sau:
${context}
Trả lời ngắn gọn bằng tiếng Việt, tối đa 3 sản phẩm, có giá.
Câu hỏi của khách: ${question.trim()}`;

    // 3) Gọi API Gemini
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
    const aiRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    const json = await aiRes.json();
    const answer = json.candidates?.[0]?.content?.parts?.[0]?.text || 'AI chưa trả lời được';

    res.json({ success: true, data: { answer, usedProducts: products.length } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Không gọi được dịch vụ AI' });
  }
};
```
**Trả lời 4 ý hội đồng hỏi cho Mức 2:**
| Ý hỏi | Trả lời |
|---|---|
| **Câu prompt** | Gồm 4 phần: *vai trò* ("nhân viên tư vấn MBBC") + *dữ liệu ngữ cảnh* (danh sách sản phẩm) + *ràng buộc* (chỉ gợi ý trong danh sách, tiếng Việt, tối đa 3) + *câu hỏi khách*. Kỹ thuật này gọi là **RAG đơn giản** (Retrieval-Augmented Generation): lấy dữ liệu thật từ DB nhét vào prompt để AI không bịa sản phẩm. |
| **Lấy bao nhiêu dữ liệu** | 1 bảng `products`, giới hạn **20 bản ghi**, 3 cột (tên, danh mục, giá) – giới hạn để tiết kiệm token và giữ prompt ngắn. |
| **AI dùng giải thuật gì** | Gemini là **mô hình ngôn ngữ lớn (LLM) kiến trúc Transformer**, cơ chế **self-attention**, sinh câu trả lời bằng cách **dự đoán token tiếp theo** dựa trên xác suất. Phần "chọn dữ liệu" (truy vấn 20 sản phẩm) do backend em làm, phần "hiểu câu hỏi và diễn đạt" do LLM làm. |
| **Luồng dữ liệu** | Xem sơ đồ dưới. API key chỉ nằm ở backend, frontend không bao giờ thấy key. |

```mermaid
sequenceDiagram
  participant U as Khách (React)
  participant BE as Express /api/lookup/ai-advice
  participant DB as MongoDB (products)
  participant AI as Gemini API
  U->>BE: POST { question }
  BE->>DB: find 20 sản phẩm active (name, category, price)
  DB-->>BE: danh sách sản phẩm
  BE->>BE: ghép prompt = vai trò + dữ liệu + ràng buộc + câu hỏi
  BE->>AI: POST generateContent (kèm API key trong .env)
  AI-->>BE: văn bản trả lời
  BE-->>U: JSON { answer, usedProducts }
```

---

# C. CÂU HỎI VẤN ĐÁP THÊM KHI ĐANG LIVE CODE

**C1. Vì sao sửa backend xong không cần F5 mà vẫn chạy?**
> Server chạy bằng `nodemon` (`npm run dev`) – theo dõi file và tự khởi động lại. Frontend chạy Vite có **HMR** (Hot Module Replacement) – chỉ thay module vừa sửa.

**C2. `useState` và `useEffect` khác nhau thế nào?**
> `useState` lưu dữ liệu của component, đổi giá trị thì component vẽ lại. `useEffect` chạy tác vụ phụ (gọi API, đăng ký sự kiện) sau khi render; mảng phụ thuộc `[]` = chạy 1 lần khi mở trang, `[supplier]` = chạy lại khi `supplier` đổi.

**C3. Tại sao phải validate cả FE và BE?**
> FE validate để phản hồi nhanh cho người dùng. BE validate vì người dùng có thể gọi thẳng API bằng Postman bỏ qua giao diện – **BE mới là lớp bảo vệ thật**. Thêm lớp Schema ở Model là chốt chặn cuối.

**C4. `populate` khác `$lookup` ở đâu?**
> `populate` là tính năng của Mongoose, chạy thêm 1 truy vấn phụ rồi ghép kết quả, viết ngắn, dễ đọc. `$lookup` là toán tử của MongoDB chạy trong aggregate pipeline ngay trên server DB, dùng khi cần kết hợp `$group`, `$sort`, tính toán.

**C5. Mã lỗi HTTP dự án dùng?**
> `200` OK, `201` tạo mới thành công, `400` dữ liệu sai, `401` chưa đăng nhập/token sai, `403` không đủ quyền hoặc bị khóa, `404` không tìm thấy, `500` lỗi server.

**C6. Vì sao API tra cứu nhà cung cấp phải là admin?**
> Vì route có `router.use(authenticateToken, requireAdmin)`: middleware 1 giải mã JWT lấy `role`, middleware 2 kiểm tra `role === 'admin'`, không phải thì trả `403`. Thông tin nhà cung cấp, giá nhập là dữ liệu nội bộ.

**C7. Thêm cột vào MongoDB thì dữ liệu cũ có lỗi không?**
> Không. MongoDB lưu document dạng BSON linh hoạt, document cũ không có field thì Mongoose trả về giá trị `default`. Nếu muốn dữ liệu cũ có giá trị thật thì chạy `updateMany` với `$set`.

**C8. `?.` và `||` trong code là gì?**
> `?.` (optional chaining) truy cập an toàn, nếu object là `null/undefined` thì trả `undefined` thay vì làm sập ứng dụng (ví dụ `p.supplier?.name` khi sản phẩm chưa gán NCC). `||` lấy giá trị mặc định khi vế trái rỗng.

**C9. Nếu đang sửa mà bị lỗi trắng trang?**
> Mở `F12 → Console` đọc dòng lỗi đỏ (thường là sai tên import, thiếu đóng thẻ JSX, gọi biến chưa khai báo). Lỗi API thì xem `Network` → response, hoặc terminal server. Bình tĩnh nói với hội đồng: *"Dạ em đọc log lỗi ạ"* – hội đồng đánh giá cao kỹ năng debug.

---

# D. CHEAT SHEET TRA NHANH TRONG PHÒNG BẢO VỆ

| Yêu cầu | File chính | Ctrl+F |
|---|---|---|
| Thêm tab menu khách | `client/src/components/common/StoreHeader.jsx` | `ƯU ĐÃI / VOUCHER` và `ƯU ĐÃI & VOUCHER` |
| Thêm tab menu admin | `client/src/layouts/AdminLayout.jsx` | `activity-logs` |
| Khai báo trang mới | `client/src/App.jsx` | `<Route path="/promotions"` |
| Gọi API | `client/src/services/*.js` | `api.get` |
| Truy vấn 1 bảng có sẵn | `server/controllers/productController.js` | `$regex: search` |
| Nối bảng | Controller bất kỳ | `.populate(` / `$lookup` |
| Đăng ký route BE mới | `server/server.js` | `app.use('/api/` |
| Lưới sản phẩm (layout) | `client/src/pages/customer/CategoryPage.jsx` | `lg:grid-cols-4` |
| Thêm cột NCC | `Supplier.js` → `supplierController.js` → `SupplierFormModal.jsx` → `SuppliersPage.jsx` | `address` |
| Thuật toán khuyến mãi | `server/services/promotionEngine.js` | `evaluateBestPromotion` |
| Bán chạy | `server/controllers/productController.js` | `best_seller` |
| Phân quyền | `server/middleware/roleMiddleware.js` | `requireAdmin` |

### Câu "chốt" khi kết thúc mỗi câu hỏi
> *"Dạ em đã sửa xong ở tầng [Model/Controller/Route/Giao diện], em xin phép demo kết quả trên trình duyệt và kiểm tra dữ liệu trong MongoDB ạ."*

🍀 **Chúc bạn bảo vệ thành công!**

