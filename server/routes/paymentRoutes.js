const express = require('express');
const router = express.Router();
const {
  createVnpayUrl,
  handleVnpayReturn,
  handleVnpayIpn,
} = require('../controllers/paymentController');
const { authenticateToken } = require('../middleware/authMiddleware');

// 1. Tạo link thanh toán VNPay cho đơn hàng (bắt buộc đăng nhập)
router.post('/vnpay/create-url', authenticateToken, createVnpayUrl);

// 2. Xác thực kết quả VNPay Return URL trả về trình duyệt
router.get('/vnpay/return', handleVnpayReturn);

// 3. IPN URL cho server VNPay gọi (dự phòng khi chạy domain thật)
router.get('/vnpay/ipn', handleVnpayIpn);

module.exports = router;

