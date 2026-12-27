const express = require('express');
const router = express.Router();
const {
  getOrders,
  getMyOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  deleteOrder,
} = require('../controllers/orderController');
<<<<<<< HEAD
const { authenticateToken } = require('../middleware/authMiddleware');
=======
const {
  submitRefundBankInfo,
  confirmManualRefund,
} = require('../controllers/orderRefundController');
const { authenticateToken, optionalAuth } = require('../middleware/authMiddleware');
>>>>>>> 8ed2bec2d500511dad428d8bcd3ec70e1a4f1cf2
const { requireAdmin } = require('../middleware/roleMiddleware');

// 1. Tạo đơn hàng (bắt buộc đăng nhập)
router.post('/', authenticateToken, createOrder);

// 2. Lấy danh sách đơn hàng của khách hàng đăng nhập
router.get('/my-orders', authenticateToken, getMyOrders);

// 3. Xem chi tiết đơn hàng (Admin hoặc chính khách hàng sở hữu đơn)
router.get('/:id', authenticateToken, getOrderById);

// 3b. Khách hàng hoặc Admin gửi/cập nhật thông tin tài khoản nhận hoàn tiền
router.put('/:id/refund-bank-info', authenticateToken, submitRefundBankInfo);

// 4. Các routes dành riêng cho Quản trị viên (Admin)
router.get('/', authenticateToken, requireAdmin, getOrders);
router.put('/:id/status', authenticateToken, requireAdmin, updateOrderStatus);
router.put('/:id/confirm-refund', authenticateToken, requireAdmin, confirmManualRefund);
router.delete('/:id', authenticateToken, requireAdmin, deleteOrder);

module.exports = router;
