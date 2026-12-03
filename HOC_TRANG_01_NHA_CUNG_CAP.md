# 📘 HỌC TỪNG TRANG – TRANG 01: QUẢN LÝ NHÀ CUNG CẤP (`/admin/suppliers`)
> **Quy ước nhãn trong tài liệu này (để bạn biết chỗ nào cần chép vào vở):**
> - ✍️ **`[CHÉP VÀO VỞ]`**: Ghi ngắn gọn vào vở — lên hội đồng mở ra nói được ngay!
> - 📖 **`[ĐỌC HIỂU – KHÔNG CẦN CHÉP DÀI]`**: Đọc để hiểu bản chất & xem lúc thực hành gõ thử trên máy.
> - 🔴 **`CODE CŨ`** = Code đang có sẵn trong dự án hiện tại.
> - 🟢 **`CODE MỚI`** = Code sau khi sửa/thêm (dòng mới được đánh dấu `// <--- THÊM MỚI` hoặc `// <--- SỬA`).

---

## 🔍 PHẦN 1: NHÌN VÀO ĐÂU BIẾT TRANG NÀY DÙNG BAO NHIÊU TABLE (BẢNG) DB? `✍️ [CHÉP VÀO VỞ]`

> 💡 **MẸO VÀNG CHO MỌI TRANG:** Muốn biết 1 trang dùng bao nhiêu bảng (collection) trong MongoDB, mở file **Controller** của trang đó và nhìn **các dòng `require('../models/...')` trên cùng**!

Mở [server/controllers/supplierController.js](./server/controllers/supplierController.js#L1-L2) (`Ctrl + P` → gõ `supplierController.js`):
```js
const Supplier = require('../models/Supplier');                       // 👉 BẢNG 1: suppliers
const { logActivity, diffObjects } = require('../services/activityLogService'); // 👉 bên trong dùng BẢNG 2: activitylogs
```

### ✍️ Chép bảng này vào vở (4 dòng):
| STT | Tên Table (Collection) | File Model | Vai trò | Cột chính |
|---|---|---|---|---|
| 1 | **`suppliers`** *(chính)* | `Supplier.js` | Lưu đối tác cung ứng | `_id, name, phone, address, note, status, createdAt` |
| 2 | **`activitylogs`** *(phụ)* | `ActivityLog.js` | Ghi nhật ký admin thêm/sửa/xóa | `actorId, action, module, changes` |
| *(Nối)* | **`products`** *(liên kết)* | `Product.js` (dòng 81) | Cột `supplier` (`ref: 'Supplier'`) trỏ tới `suppliers._id` | `name, price, stock, supplier` |

---

## 🧩 PHẦN 2: GIẢI THÍCH 6 FILE CỦA TRANG NÀY (BẰNG NGÔN NGỮ ĐỜI THƯỜNG) `✍️ [CHÉP 6 DÒNG NÀY VÀO VỞ]`

Quên hết mấy từ tiếng Anh phức tạp đi — chỉ cần nhớ **1 trang = 3 file Màn hình (`client`) + 3 file Xử lý (`server`)**:

### 🖥️ 3 file bên `client` (những gì hiện trên trình duyệt của bạn)
1. **`SuppliersPage.jsx`** → **Cái bảng danh sách** bạn đang nhìn thấy trên web (có ô tìm kiếm, nút Thêm, Sửa, Xóa).
2. **`SupplierFormModal.jsx`** → **Cái khung popup bật lên** khi bạn bấm nút Thêm hoặc Sửa để gõ Tên, SĐT, Địa chỉ.
3. **`supplierApi.js`** → **Cái dây điện thoại** để màn hình gọi sang `server` (vì trình duyệt không tự mở MongoDB được).

### ⚙️ 3 file bên `server` (chạy ngầm để làm việc với MongoDB)
4. **`supplierRoutes.js`** → **Tổng đài nghe máy**: nhận cuộc gọi từ `client`, kiểm tra đúng **Admin** chưa, rồi chuyển cho người làm.
5. **`supplierController.js`** → **Người làm việc chính**: kiểm tra dữ liệu (bỏ trống tên hay trùng SĐT là báo lỗi) rồi ra lệnh lấy/lưu dữ liệu.
6. **`Supplier.js`** → **Tờ giấy ghi tên các cột** của bảng `suppliers` trong MongoDB (`name`, `phone`, `address`, `note`, `status`).

---

### 👀 Hình dung trong 10 giây: Chuyện gì xảy ra khi bạn vừa mở trang `/admin/suppliers`?
1. Màn hình **`SuppliersPage.jsx`** mở lên (lúc đầu bảng chưa có gì).
2. **`SuppliersPage.jsx`** nhờ **`supplierApi.js`** gọi sang server: *"Cho tui xin danh sách nhà cung cấp!"*
3. **`supplierRoutes.js`** nghe máy, thấy đúng tài khoản Admin → đẩy qua **`supplierController.js`**.
4. **`supplierController.js`** cầm tờ danh sách cột **`Supplier.js`** vào MongoDB lấy toàn bộ dữ liệu bảng `suppliers`.
5. Server gửi dữ liệu trả ngược về cho **`SuppliersPage.jsx`**.
6. **`SuppliersPage.jsx`** vẽ từng dòng ra bảng cho bạn nhìn thấy!

*(Còn lúc bạn bấm **Thêm** hoặc **Sửa** thì khung **`SupplierFormModal.jsx`** bật lên cho bạn gõ → bấm **Lưu** → nó cũng gọi **`supplierApi.js` → `supplierRoutes.js` → `supplierController.js` → `Supplier.js`** để cất vào MongoDB, cất xong thì bảng tự tải lại!)*

> 💡 **Nhớ 1 câu duy nhất để trả lời Hội đồng:**
> *"Dạ 1 trang của em chia 2 bên: bên `client` có 3 file (**Page** hiện bảng, **Modal** hiện form nhập, **Api** gọi sang server), bên `server` có 3 file (**Routes** kiểm tra quyền Admin và điều hướng, **Controller** xử lý logic, **Model** khai báo các cột của bảng trong MongoDB)."*

---

## 🎯 PHẦN 3: THỰC HÀNH 5 CÂU HỎI CỦA CÔ NGAY TRÊN TRANG NÀY (SO SÁNH 🔴 CODE CŨ ↔ 🟢 CODE MỚI)

---

### CÂU FE 1: Tạo 1 tab mới trên Menu (Sidebar Admin / Header Khách) `✍️ [CHÉP 3 BƯỚC + VỊ TRÍ FILE VÀO VỞ]`
> **Đề:** *"Tạo thêm 1 tab tên **'Tra cứu NCC'** trên menu Admin, bấm vào mở trang mới."*

#### Bước 1 – Tạo file mới `client/src/pages/admin/suppliers/SupplierLookupPage.jsx` *(xem code ở Câu FE 2)*.

#### Bước 2 – Khai báo Route trong [client/src/App.jsx](./client/src/App.jsx#L15) (`Ctrl + F`: `SuppliersPage`)
```jsx
// 🔴 CODE CŨ (dòng 15)
import SuppliersPage from './pages/admin/suppliers/SuppliersPage';

// 🟢 CODE MỚI
import SuppliersPage from './pages/admin/suppliers/SuppliersPage';
import SupplierLookupPage from './pages/admin/suppliers/SupplierLookupPage'; // <--- THÊM MỚI
```
```jsx
// 🔴 CODE CŨ (dòng 69 – nằm TRONG <Route path="/admin" ...>)
<Route path="suppliers" element={<SuppliersPage />} />

// 🟢 CODE MỚI
<Route path="suppliers" element={<SuppliersPage />} />
<Route path="supplier-lookup" element={<SupplierLookupPage />} /> // <--- THÊM MỚI
```

#### Bước 3 – Thêm tab vào Sidebar Admin trong [client/src/layouts/AdminLayout.jsx](./client/src/layouts/AdminLayout.jsx#L95) (`Ctrl + F`: `Nhà cung cấp`)
```jsx
// 🔴 CODE CŨ (dòng 95)
  { label: 'Nhà cung cấp', path: '/admin/suppliers', icon: SupplierIcon },

// 🟢 CODE MỚI
  { label: 'Nhà cung cấp', path: '/admin/suppliers', icon: SupplierIcon },
  { label: 'Tra cứu NCC', path: '/admin/supplier-lookup', icon: SupplierIcon }, // <--- THÊM MỚI
```
*(Nếu Cô bảo thêm tab trên **Header Khách** `StoreHeader.jsx`: `Ctrl + F` tìm `ƯU ĐÃI / VOUCHER` dòng 413, thêm 1 nút `<button onClick={() => navigate('/ten-trang')}>TÊN TAB</button>` và đặt `<Route path="/ten-trang" ...>` ở ngoài `/admin` trong `App.jsx`.)*

---

### CÂU FE 2 (ƯU TIÊN TỰ CODE): Tạo 1–2 textbox + 1 nút đổ dữ liệu vào textbox
> **Đề:** *"Tạo 1 textbox nhập tên nhà cung cấp, 1 nút **Tra cứu**, bấm vào đổ SĐT, Địa chỉ (và nếu nối 2 bảng thì đổ thêm Số sản phẩm, Tổng tồn kho) vào các textbox."*

#### Trường hợp A – Tự code truy vấn **1 BẢNG (`suppliers`)** *(KHÔNG cần sửa Backend!)* `📖 [ĐỌC HIỂU – CHÉP 4 DÒNG Ý CHÍNH]`
Tạo mới file `client/src/pages/admin/suppliers/SupplierLookupPage.jsx`:
```jsx
// 🟢 CODE MỚI (file mới hoàn toàn – không có code cũ)
import { useState } from 'react';
import { getSuppliers } from '../../../services/supplierApi';

const SupplierLookupPage = () => {
  const [keyword, setKeyword] = useState(''); // giữ chữ gõ vào textbox tìm
  const [result, setResult] = useState({ name: '', phone: '', address: '' }); // giữ dữ liệu đổ ra
  const [error, setError] = useState('');

  const handleLookup = async (e) => {
    e.preventDefault();
    setError('');
    if (!keyword.trim()) return setError('Vui lòng nhập tên nhà cung cấp');

    try {
      // Gọi API có sẵn: GET /api/suppliers?search=...&limit=1
      const res = await getSuppliers({ search: keyword.trim(), limit: 1 });
      const sup = res.data.data.suppliers[0];

      if (!sup) {
        setResult({ name: '', phone: '', address: '' });
        return setError('Không tìm thấy nhà cung cấp nào');
      }
      // Đổ dữ liệu vào 3 textbox bên dưới
      setResult({ name: sup.name, phone: sup.phone || '—', address: sup.address || '—' });
    } catch (err) {
      setError(err.response?.data?.message || 'Lỗi kết nối server');
    }
  };

  return (
    <div className="max-w-lg bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
      <h1 className="text-lg font-bold text-gray-900">Tra cứu nhà cung cấp</h1>
      <form onSubmit={handleLookup} className="flex gap-2">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Nhập tên nhà cung cấp..."
          className="flex-1 h-10 px-3 border border-gray-300 rounded-lg text-sm"
        />
        <button type="submit" className="px-4 h-10 bg-primary-600 text-white text-sm font-semibold rounded-lg">
          Tra cứu
        </button>
      </form>
      {error && <p className="text-sm text-red-600">{error}</p>}

      <input readOnly value={result.name} placeholder="Tên nhà cung cấp" className="w-full h-10 px-3 border rounded-lg text-sm bg-gray-50" />
      <input readOnly value={result.phone} placeholder="Số điện thoại" className="w-full h-10 px-3 border rounded-lg text-sm bg-gray-50" />
      <input readOnly value={result.address} placeholder="Địa chỉ" className="w-full h-10 px-3 border rounded-lg text-sm bg-gray-50" />
    </div>
  );
};

export default SupplierLookupPage;
```

#### Trường hợp B – Nâng cấp lên **KẾT 2 BẢNG (`suppliers` ⨝ `products`)** `✍️ [CHÉP 3 FILE CẦN SỬA VÀO VỞ]`

**1) BE Controller** [server/controllers/supplierController.js](./server/controllers/supplierController.js):
```js
// 🔴 CODE CŨ (dòng 1–2)
const Supplier = require('../models/Supplier');
const { logActivity, diffObjects } = require('../services/activityLogService');

// 🟢 CODE MỚI (dòng 1–3)
const Supplier = require('../models/Supplier');
const Product = require('../models/Product'); // <--- THÊM MỚI để nối sang bảng products
const { logActivity, diffObjects } = require('../services/activityLogService');
```
Thêm hàm mới ngay trước `module.exports` (dòng 360):
```js
// 🟢 CODE MỚI – thêm hàm nối 2 bảng suppliers + products
const lookupSupplierWithProducts = async (req, res) => {
  try {
    const { name } = req.query;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập tên nhà cung cấp' });
    }
    const supplier = await Supplier.findOne({ name: { $regex: name.trim(), $options: 'i' } });
    if (!supplier) return res.status(404).json({ success: false, message: 'Không tìm thấy nhà cung cấp' });

    // Nối sang bảng products theo cột khóa ngoại `supplier`
    const products = await Product.find({ supplier: supplier._id }).select('name stock');
    const productCount = products.length;
    const totalStock = products.reduce((sum, p) => sum + (p.stock || 0), 0);

    res.json({
      success: true,
      data: { name: supplier.name, phone: supplier.phone, address: supplier.address, productCount, totalStock },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server, vui lòng thử lại sau' });
  }
};
```
```js
// 🔴 CODE CŨ (dòng 362 – cuối file supplierController.js)
module.exports = { getSuppliers, getSupplierById, createSupplier, updateSupplier, deleteSupplier };

// 🟢 CODE MỚI
module.exports = { getSuppliers, getSupplierById, createSupplier, updateSupplier, deleteSupplier, lookupSupplierWithProducts }; // <--- THÊM MỚI
```

**2) BE Route** [server/routes/supplierRoutes.js](./server/routes/supplierRoutes.js#L15) *(⚠️ PHẢI đặt TRÊN `/:id`)*:
```js
// 🔴 CODE CŨ (dòng 15–16)
router.get('/', getSuppliers);
router.get('/:id', getSupplierById);

// 🟢 CODE MỚI
router.get('/', getSuppliers);
router.get('/lookup-stats', lookupSupplierWithProducts); // <--- THÊM MỚI (nhớ import ở đầu file)
router.get('/:id', getSupplierById);
```

**3) FE API** [client/src/services/supplierApi.js](./client/src/services/supplierApi.js#L28):
```js
// 🔴 CODE CŨ (cuối file)
export const deleteSupplier = (id) => {
  return api.delete(`/suppliers/${id}`);
};

// 🟢 CODE MỚI – thêm 1 hàm ở cuối file
export const deleteSupplier = (id) => {
  return api.delete(`/suppliers/${id}`);
};
export const lookupSupplierStats = (name) => {                    // <--- THÊM MỚI
  return api.get('/suppliers/lookup-stats', { params: { name } }); // <--- THÊM MỚI
};
```

**4) FE Trang `SupplierLookupPage.jsx`** *(so sánh chỗ thay đổi so với Trường hợp A)*:
```jsx
// 🔴 CODE CŨ (bản 1 bảng)
const res = await getSuppliers({ search: keyword.trim(), limit: 1 });
const sup = res.data.data.suppliers[0];
setResult({ name: sup.name, phone: sup.phone || '—', address: sup.address || '—' });

// 🟢 CODE MỚI (bản nối 2 bảng – gọi lookupSupplierStats và thêm 2 ô productCount, totalStock)
const res = await lookupSupplierStats(keyword.trim());                      // <--- SỬA
const sup = res.data.data;                                                  // <--- SỬA
setResult({
  name: sup.name,
  phone: sup.phone || '—',
  address: sup.address || '—',
  productCount: sup.productCount,                                           // <--- THÊM MỚI
  totalStock: sup.totalStock,                                               // <--- THÊM MỚI
});
// Và thêm 2 thẻ <input readOnly value={result.productCount} ... /> và <input readOnly value={result.totalStock} ... />
```

---

### CÂU FE 3: Định dạng lại 1 phần layout trên `SuppliersPage.jsx` `✍️ [CHÉP 3 DÒNG CODE CŨ ↔ MỚI]`
> **Đề:** *"Đổi màu nút 'Thêm nhà cung cấp', căn giữa cột Trạng thái, ẩn cột Ghi chú trên mobile."*

Mở [client/src/pages/admin/suppliers/SuppliersPage.jsx](./client/src/pages/admin/suppliers/SuppliersPage.jsx):

**1) Đổi màu nút "Thêm nhà cung cấp" (dòng 159) — *cấm dùng gradient theo PROJECT_RULES*:**
```jsx
// 🔴 CODE CŨ (dòng 159)
className="inline-flex items-center gap-2 h-10 px-4 bg-primary-600 text-white text-sm font-semibold rounded-lg hover:bg-primary-700 active:scale-[0.98] transition-all duration-150 shrink-0"

// 🟢 CODE MỚI (đổi bg-primary-600 -> bg-emerald-600)
className="inline-flex items-center gap-2 h-10 px-4 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 active:scale-[0.98] transition-all duration-150 shrink-0" // <--- SỬA
```

**2) Ẩn cột "Ghi chú" trên màn hình điện thoại (dòng 231 & dòng 254):**
```jsx
// 🔴 CODE CŨ (dòng 231 & 254)
<th>Ghi chú</th>
<td><span className="text-gray-500 text-xs line-clamp-1 max-w-xs">{supplier.note || '—'}</span></td>

// 🟢 CODE MỚI (thêm hidden md:table-cell vào CẢ th và td)
<th className="hidden md:table-cell">Ghi chú</th>                                                                  // <--- SỬA
<td className="hidden md:table-cell"><span className="text-gray-500 text-xs line-clamp-1 max-w-xs">{supplier.note || '—'}</span></td> // <--- SỬA
```

**3) Căn giữa cột "Trạng thái" (dòng 232 & dòng 257):**
```jsx
// 🔴 CODE CŨ (dòng 232 & 257)
<th>Trạng thái</th>
<td><span className={`badge ...`}>...</span></td>

// 🟢 CODE MỚI (thêm text-center vào CẢ th và td)
<th className="text-center">Trạng thái</th>                                     // <--- SỬA
<td className="text-center"><span className={`badge ...`}>...</span></td>       // <--- SỬA
```

---

### CÂU BE 1: Thêm / Sửa / Xóa / Truy vấn nối dữ liệu trong 1 cột bất kỳ `✍️ [CHÉP ĐỦ 4 TẦNG VÀO VỞ]`
> **Đề:** *"Thêm cột `email` vào bảng Nhà cung cấp (thêm, sửa, hiển thị, tìm kiếm). Sau đó sửa hàng loạt / xóa cột `email` / truy vấn nối theo cột `supplier`."*

#### 1) THÊM cột `email` qua đủ **4 tầng** (Model → Controller → Form → Table)

**Tầng 1 – Model** [server/models/Supplier.js](./server/models/Supplier.js) (`Ctrl + F`: `address:`):
```js
// 🔴 CODE CŨ
    address: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Địa chỉ không được vượt quá 200 ký tự'],
    },
    note: { ... },

// 🟢 CODE MỚI – chèn cột email ngay dưới address
    address: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Địa chỉ không được vượt quá 200 ký tự'],
    },
    email: {                                                    // <--- THÊM MỚI
      type: String,
      default: '',
      trim: true,
      lowercase: true,
      match: [/^$|^\S+@\S+\.\S+$/, 'Email không hợp lệ'],
    },
    note: { ... },
```

**Tầng 2 – Controller** [server/controllers/supplierController.js](./server/controllers/supplierController.js) *(4 chỗ)*:
```js
// CHỖ 1 – Tìm kiếm theo email trong getSuppliers (dòng 14)
// 🔴 CODE CŨ
filter.$or = [
  { name: { $regex: search, $options: 'i' } },
  { phone: { $regex: search, $options: 'i' } },
  { address: { $regex: search, $options: 'i' } },
];
// 🟢 CODE MỚI
filter.$or = [
  { name: { $regex: search, $options: 'i' } },
  { phone: { $regex: search, $options: 'i' } },
  { address: { $regex: search, $options: 'i' } },
  { email: { $regex: search, $options: 'i' } },                 // <--- THÊM MỚI
];
```
```js
// CHỖ 2 – Đọc req.body trong createSupplier (dòng 96) VÀ updateSupplier (dòng 189)
// 🔴 CODE CŨ
const { name, phone, address, note, status } = req.body;
// 🟢 CODE MỚI
const { name, phone, address, email, note, status } = req.body; // <--- THÊM MỚI
```
```js
// CHỖ 3 – Lưu khi tạo mới trong createSupplier (dòng 152)
// 🔴 CODE CŨ
const supplier = await Supplier.create({
  name: name.trim(),
  phone: phone?.trim() || '',
  address: address?.trim() || '',
  note: note?.trim() || '',
  status: status || 'active',
});
// 🟢 CODE MỚI
const supplier = await Supplier.create({
  name: name.trim(),
  phone: phone?.trim() || '',
  address: address?.trim() || '',
  email: email?.trim() || '',                                   // <--- THÊM MỚI
  note: note?.trim() || '',
  status: status || 'active',
});
```
```js
// CHỖ 4 – Lưu khi cập nhật trong updateSupplier (dòng 264)
// 🔴 CODE CŨ
if (address !== undefined) updateData.address = address.trim();
if (note !== undefined) updateData.note = note.trim();
// 🟢 CODE MỚI
if (address !== undefined) updateData.address = address.trim();
if (email !== undefined) updateData.email = email.trim();       // <--- THÊM MỚI
if (note !== undefined) updateData.note = note.trim();
```

**Tầng 3 – Form Thêm/Sửa** [client/src/pages/admin/suppliers/SupplierFormModal.jsx](./client/src/pages/admin/suppliers/SupplierFormModal.jsx):
```jsx
// CHỖ 1 – State formData ban đầu (dòng 28)
// 🔴 CODE CŨ
const [formData, setFormData] = useState({ name: '', phone: '', address: '', note: '', status: 'active' });
// 🟢 CODE MỚI
const [formData, setFormData] = useState({ name: '', phone: '', address: '', email: '', note: '', status: 'active' }); // <--- THÊM MỚI

// CHỖ 2 – Đổ dữ liệu cũ khi bấm Sửa (dòng 41)
// 🔴 CODE CŨ
setFormData({ name: supplier.name || '', phone: supplier.phone || '', address: supplier.address || '', note: supplier.note || '', status: supplier.status || 'active' });
// 🟢 CODE MỚI
setFormData({ name: supplier.name || '', phone: supplier.phone || '', address: supplier.address || '', email: supplier.email || '', note: supplier.note || '', status: supplier.status || 'active' }); // <--- THÊM MỚI
```
```jsx
// CHỖ 3 – Ô input nhập Email (chèn ngay TRƯỚC dòng {/* Ghi chú */} – dòng 232)
// 🟢 CODE MỚI
<div>
  <label htmlFor="sf-email" className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
  <input
    id="sf-email"
    name="email"
    type="email"
    value={formData.email}
    onChange={handleChange}
    placeholder="vidu@congty.com"
    className="w-full h-10 px-3.5 bg-white border border-gray-300 rounded-lg text-sm"
  />
</div>
```

**Tầng 4 – Bảng hiển thị** [client/src/pages/admin/suppliers/SuppliersPage.jsx](./client/src/pages/admin/suppliers/SuppliersPage.jsx):
```jsx
// HEADER (dòng 229)
// 🔴 CODE CŨ
<th>Số điện thoại</th>
<th>Địa chỉ</th>
// 🟢 CODE MỚI
<th>Số điện thoại</th>
<th>Email</th>                                                  // <--- THÊM MỚI
<th>Địa chỉ</th>

// BODY (dòng 248)
// 🔴 CODE CŨ
<td><span className="text-gray-700 text-sm">{supplier.phone || '—'}</span></td>
<td><span className="text-gray-600 text-sm line-clamp-1 max-w-xs">{supplier.address || '—'}</span></td>
// 🟢 CODE MỚI
<td><span className="text-gray-700 text-sm">{supplier.phone || '—'}</span></td>
<td><span className="text-gray-700 text-sm">{supplier.email || '—'}</span></td> // <--- THÊM MỚI
<td><span className="text-gray-600 text-sm line-clamp-1 max-w-xs">{supplier.address || '—'}</span></td>
```

#### 2) SỬA hàng loạt / XÓA cột / TRUY VẤN NỐI theo 1 cột `✍️ [CHÉP 3 LỆNH MONGOOSE VÀO VỞ]`
```js
// 1. SỬA hàng loạt 1 cột (UPDATE ... SET ... WHERE):
await Supplier.updateMany({ $or: [{ email: { $exists: false } }, { email: '' }] }, { $set: { email: 'chua-cap-nhat@mbbc.vn' } });

// 2. XÓA hẳn 1 cột khỏi DB (ALTER TABLE DROP COLUMN):
await Supplier.updateMany({}, { $unset: { email: 1 } }, { strict: false });

// 3. TRUY VẤN NỐI theo cột `supplier` (JOIN products + suppliers + GROUP BY):
const stats = await Product.aggregate([
  { $match: { supplier: { $ne: null } } },
  { $group: { _id: '$supplier', productCount: { $sum: 1 }, totalStock: { $sum: '$stock' } } },
  { $lookup: { from: 'suppliers', localField: '_id', foreignField: '_id', as: 'ncc' } },
  { $unwind: '$ncc' },
  { $project: { _id: 0, supplierName: '$ncc.name', productCount: 1, totalStock: 1 } },
]);
```

---

### CÂU BE 2: Nếu Cô hỏi về sử dụng AI trên trang này `✍️ [CHÉP 4 DÒNG NÀY VÀO VỞ]`
1. **Câu Prompt tạo:** *"Dự án M.B.B.C (React + Tailwind không gradient, Express, Mongoose). Thêm API `GET /api/suppliers/lookup-stats?name=...` nối bảng `suppliers` và `products` qua cột `supplier`, trả về SĐT, địa chỉ, số SP, tổng tồn kho; tạo trang React có 1 textbox + 1 nút đổ dữ liệu vào textbox. Ghi rõ code cũ/mới và giải thích."*
2. **Lấy bao nhiêu bảng dữ liệu?** Toàn dự án có **12 bảng** (collections). Trang Nhà cung cấp dùng **2 bảng** (`suppliers`, `activitylogs`); khi tra cứu nối bảng dùng **3 bảng** (thêm `products`), luôn giới hạn bản ghi bằng `.limit(10)`.
3. **Dùng giải thuật gì?** Không cài model AI/ML trong `package.json`. Dùng **Regex không phân biệt hoa thường** (`$regex`, `$options: 'i'`) để tìm kiếm, **phân trang `skip/limit`**, và **Aggregate `$group + $lookup`** (tương đương `JOIN + GROUP BY` trong SQL).
4. **Luồng dữ liệu:** `Textbox (useState)` → `nút Tìm` → `supplierApi.js (Axios + JWT)` → `supplierRoutes.js (authenticateToken + requireAdmin)` → `supplierController.js` → `Model (Supplier + Product)` → `MongoDB Atlas` → `JSON { success, data }` → `setResult` đổ vào textbox.

---

---

## 🚀 PHẦN 3B: 6 TRƯỜNG HỢP MỞ RỘNG HAY BỊ HỎI THÊM (3 FE + 3 BE)

> 💡 Toàn bộ 6 câu này đều sửa **rất ngắn (3–10 dòng)** nhưng Hội đồng cực hay hỏi để xem bạn có thật sự hiểu code của mình không!

---

### 🖥️ BÊN FRONTEND (3 trường hợp hay gặp)

#### FE Mở rộng 1: Đổi số dòng hiển thị trên 1 trang (Phân trang: từ 10 → 5 dòng) `✍️ [CHÉP 2 DÒNG VÀO VỞ]`
> **Đề:** *"Bảng nhà cung cấp đang hiện 10 dòng/trang, em đổi xuống còn 5 dòng/trang cho thầy xem nút chuyển trang có chạy không?"*

Mở [SuppliersPage.jsx](./client/src/pages/admin/suppliers/SuppliersPage.jsx#L65-L70) (`Ctrl + F`: `limit: 10`):
```jsx
// 🔴 CODE CŨ (dòng 65–70)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

// 🟢 CODE MỚI
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 5, // <--- SỬA từ 10 thành 5
    total: 0,
    totalPages: 0,
  });
```
- **Giải thích:** `SuppliersPage` gửi `limit: 5` lên backend → `supplierController.js` dùng `.limit(5)` và tính lại `totalPages = Math.ceil(total / 5)` → nếu có từ 6 nhà cung cấp trở lên, thanh chuyển trang `Trang 1 / 2` sẽ tự hiện ra.

---

#### FE Mở rộng 2: Thêm nút **"Xóa bộ lọc"** trên thanh tìm kiếm `✍️ [CHÉP CODE MỚI VÀO VỞ]`
> **Đề:** *"Khách đang lọc theo tên và trạng thái, thêm 1 nút 'Xóa lọc' bấm vào là reset về danh sách ban đầu."*

Mở [SuppliersPage.jsx](./client/src/pages/admin/suppliers/SuppliersPage.jsx#L188-L194) (`Ctrl + F`: `Ngừng hợp tác`):
```jsx
// 🔴 CODE CŨ (dòng 189–193)
          <option value="">Tất cả trạng thái</option>
          <option value="active">Đang hợp tác</option>
          <option value="inactive">Ngừng hợp tác</option>
        </select>
      </div>

// 🟢 CODE MỚI – thêm 1 nút ngay sau </select>
          <option value="">Tất cả trạng thái</option>
          <option value="active">Đang hợp tác</option>
          <option value="inactive">Ngừng hợp tác</option>
        </select>

        {(search || statusFilter) && (                                   // <--- THÊM MỚI (chỉ hiện khi đang lọc)
          <button
            type="button"
            onClick={() => {
              setSearch('');                                             // xóa chữ ô tìm kiếm
              setStatusFilter('');                                       // đưa dropdown về Tất cả
              setPagination((prev) => ({ ...prev, page: 1 }));           // quay về trang 1
            }}
            className="h-10 px-3 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg"
          >
            Xóa lọc
          </button>
        )}
      </div>
```

---

#### FE Mở rộng 3: Bắt buộc phải nhập Số điện thoại trên Form (Validate FE) `✍️ [CHÉP 3 DÒNG VÀO VỞ]`
> **Đề:** *"Hiện tại bỏ trống SĐT vẫn lưu được, em sửa lại bắt buộc phải nhập SĐT (9–11 số) mới cho lưu!"*

Mở [SupplierFormModal.jsx](./client/src/pages/admin/suppliers/SupplierFormModal.jsx#L99-L105) (`Ctrl + F`: `phoneRegex`):
```jsx
// 🔴 CODE CŨ (dòng 99–105 – chỉ kiểm tra nếu có nhập, bỏ trống vẫn cho qua)
    if (formData.phone.trim()) {
      const phoneRegex = /^[0-9]{9,11}$/;
      if (!phoneRegex.test(formData.phone.trim())) {
        setError('Số điện thoại không hợp lệ (phải gồm 9-11 chữ số)');
        return;
      }
    }

// 🟢 CODE MỚI – bắt buộc không được để trống
    if (!formData.phone.trim()) {                                        // <--- THÊM MỚI
      setError('Vui lòng nhập số điện thoại liên hệ');
      return;
    }
    const phoneRegex = /^[0-9]{9,11}$/;
    if (!phoneRegex.test(formData.phone.trim())) {
      setError('Số điện thoại không hợp lệ (phải gồm 9-11 chữ số)');
      return;
    }
```
*(Thêm dấu `*` đỏ ở dòng 191: `Số điện thoại liên hệ <span className="text-danger-500">*</span>` để người dùng biết là bắt buộc.)*

---

### ⚙️ BÊN BACKEND (3 trường hợp hay gặp)

#### BE Mở rộng 1: Chặn KHÔNG cho Xóa nhà cung cấp nếu đang có sản phẩm thuộc NCC đó! `✍️ [CHÉP VÀO VỞ – CÂU KINH ĐIỂN]`
> **Đề:** *"Nếu nhà cung cấp này đang cung cấp 5 sản phẩm mà em xóa luôn thì mấy sản phẩm kia mất liên kết. Em chặn lại không cho xóa xem?"*

Mở [server/controllers/supplierController.js](./server/controllers/supplierController.js#L318):
- Nhớ import `const Product = require('../models/Product');` ở dòng 2.
```js
// 🔴 CODE CŨ (dòng 318–327 – xóa thẳng luôn không kiểm tra)
const deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id);

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy nhà cung cấp' });
    }

// 🟢 CODE MỚI – đếm xem có sản phẩm nào đang dùng NCC này không trước khi xóa
const deleteSupplier = async (req, res) => {
  try {
    const productCount = await Product.countDocuments({ supplier: req.params.id }); // <--- THÊM MỚI
    if (productCount > 0) {                                                         // <--- THÊM MỚI
      return res.status(400).json({
        success: false,
        message: `Không thể xóa! Nhà cung cấp này đang có ${productCount} sản phẩm liên kết.`,
      });
    }

    const supplier = await Supplier.findByIdAndDelete(req.params.id);
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy nhà cung cấp' });
    }
```
- **Giải thích:** Đếm số bản ghi trong bảng `products` có cột `supplier === id`. Nếu `> 0` trả lỗi `400 Bad Request` kèm thông báo tiếng Việt để bảo vệ toàn vẹn dữ liệu!

---

#### BE Mở rộng 2: Đổi thứ tự sắp xếp danh sách (từ Mới nhất → Tên A → Z) `✍️ [CHÉP 1 DÒNG VÀO VỞ]`
> **Đề:** *"Sắp xếp bảng Nhà cung cấp theo thứ tự tên từ A đến Z thay vì mới tạo lên đầu."*

Mở [server/controllers/supplierController.js](./server/controllers/supplierController.js#L30-L33) (`Ctrl + F`: `createdAt: -1`):
```js
// 🔴 CODE CŨ (dòng 31 – -1 là giảm dần, mới nhất lên đầu)
      Supplier.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),

// 🟢 CODE MỚI (1 là tăng dần: A -> Z; -1 là giảm dần: Z -> A)
      Supplier.find(filter)
        .sort({ name: 1 }) // <--- SỬA từ createdAt: -1 thành name: 1
        .skip(skip)
        .limit(limitNum),
```

---

#### BE Mở rộng 3: Chuyển Xóa cứng (Hard Delete) thành Xóa mềm (Soft Delete) `✍️ [CHÉP 4 DÒNG VÀO VỞ]`
> **Đề:** *"Không xóa mất bản ghi nhà cung cấp khỏi MongoDB nữa, khi bấm Xóa chỉ đổi trạng thái sang 'Ngừng hợp tác' (`inactive`) thôi."*

Mở [server/controllers/supplierController.js](./server/controllers/supplierController.js#L320) (`Ctrl + F`: `findByIdAndDelete`):
```js
// 🔴 CODE CŨ (dòng 320 – Xóa cứng: mất vĩnh viễn khỏi MongoDB)
    const supplier = await Supplier.findByIdAndDelete(req.params.id);

// 🟢 CODE MỚI – Xóa mềm: vẫn giữ dữ liệu trong MongoDB, chỉ đổi status -> 'inactive'
    const supplier = await Supplier.findByIdAndUpdate(  // <--- SỬA
      req.params.id,
      { status: 'inactive' },                           // <--- SỬA
      { new: true }
    );
```
- **Câu trả lời ăn điểm:** *"Dạ xóa mềm giúp bảo toàn dữ liệu lịch sử nhập hàng và sản phẩm cũ trong MongoDB, tránh lỗi mồ côi khóa ngoại khi làm báo cáo ạ."*

---

## 📝 PHẦN 4: KHUNG CHÉP GỌN 1 MẶT VỞ (MỞ RA ĐỌC TRƯỚC HỘI ĐỒNG TRONG 30 GIÂY) `✍️ [CHÉP NGUYÊN KHUNG NÀY]`

```text
TRANG 01: QUẢN LÝ NHÀ CUNG CẤP  |  URL: /admin/suppliers
====================================================================
1. MẤY BẢNG DB? (Mở supplierController.js nhìn 2 dòng đầu!)
   - 2 bảng: suppliers (chính), activitylogs (ghi log)
   - Nối bảng: products.supplier (ref: 'Supplier') -> suppliers._id

2. 6 FILE CỦA TRANG (Ctrl + P):
   Client (màn hình): SuppliersPage.jsx (bảng) + SupplierFormModal.jsx (popup) + supplierApi.js (gọi API)
   Server (xử lý DB): supplierRoutes.js (check Admin) + supplierController.js (logic) + Supplier.js (cột DB)

3. 5 CÂU CỦA CÔ:
   [FE1 - Tab mới]   AdminLayout.jsx (dòng 95) + App.jsx (dòng 69)
   [FE2 - Textbox]   useState(keyword) + useState(result) + input readOnly
                     1 bảng: getSuppliers({ search, limit: 1 })
                     2 bảng: GET /api/suppliers/lookup-stats (đặt TRÊN /:id!)
   [FE3 - Layout]    SuppliersPage.jsx: bg-emerald-600 (cấm gradient),
                     text-center, hidden md:table-cell (nhớ sửa CẢ th và td)
   [BE1 - 1 cột]     Thêm cột email = 4 tầng (Model -> Controller -> Form -> Table)
                     Tìm: filter.$or | Sửa: $set | Xóa cột: $unset (strict:false)
                     Nối: Product.aggregate([$match, $group, $lookup, $unwind])
   [BE2 - AI]        12 bảng tổng; trang này 2 bảng (+ products = 3);
                     Giải thuật: Regex + skip/limit + Aggregate $lookup/$group;
                     Luồng: React -> Axios(JWT) -> Route(Admin) -> Controller -> DB.

4. 6 CÂU MỞ RỘNG HAY BỊ HỎI THÊM:
   [FE] Đổi số dòng/trang: limit: 5 (SuppliersPage dòng 67)
        Nút Xóa lọc: setSearch(''); setStatusFilter('');
        Bắt buộc SĐT: if (!formData.phone.trim()) (SupplierFormModal dòng 99)
   [BE] Chặn xóa nếu có SP: Product.countDocuments({ supplier: id }) > 0 -> 400
        Đổi sắp xếp A->Z: .sort({ name: 1 }) (supplierController dòng 31)
        Xóa mềm: findByIdAndUpdate(id, { status: 'inactive' }) (dòng 320)
====================================================================
```
