const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// Load biến môi trường từ .env
dotenv.config();

// Kết nối MongoDB
connectDB();

const app = express();

// --- Middleware ---
app.use(cors()); // Cho phép frontend gọi API
app.use(express.json()); // Parse JSON body

// --- Routes ---
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/customers', require('./routes/customerRoutes'));
app.use('/api/suppliers', require('./routes/supplierRoutes'));
app.use('/api/warehouse', require('./routes/warehouseRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/shipping', require('./routes/shippingRoutes'));
app.use('/api/statistics', require('./routes/statisticRoutes'));
app.use('/api/activity-logs', require('./routes/activityLogRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/promotions', require('./routes/promotionRoutes'));
app.use('/api/returns', require('./routes/returnRequestRoutes'));

// Route test server
app.get('/', (req, res) => {
  res.json({ message: 'API Quản Lý Bán Hàng đang chạy' });
});

const { cancelExpiredUnpaidVnpayOrders } = require('./controllers/orderController');

// --- Khởi động server ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server đang chạy tại http://localhost:${PORT}`);

  // Tự động kiểm tra & hủy đơn VNPay chưa thanh toán quá 15 phút mỗi 1 phút
  setTimeout(() => {
    cancelExpiredUnpaidVnpayOrders();
  }, 5000);
  setInterval(() => {
    cancelExpiredUnpaidVnpayOrders();
  }, 60 * 1000);
});
