const express = require('express');
const router = express.Router();
const {
  getOrders,
  getMyOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  updateOrderAdminNote,
  cancelMyOrder,
  deleteOrder,
} = require('../controllers/orderController');
const {
  submitRefundBankInfo,
  confirmManualRefund,
} = require('../controllers/orderRefundController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/roleMiddleware');

// 1. Tạo đơn hàng (bắt buộc đăng nhập)
router.post('/', authenticateToken, createOrder);

// 2. Lấy danh sách đơn hàng của khách hàng đăng nhập
router.get('/my-orders', authenticateToken, getMyOrders);

// 3. Xem chi tiết đơn hàng (Admin hoặc chính khách hàng sở hữu đơn)
router.get('/:id', authenticateToken, getOrderById);

// 3b. Khách hàng tự hủy đơn khi còn ở trạng thái Chờ xác nhận
router.put('/:id/cancel', authenticateToken, cancelMyOrder);

// 3c. Khách hàng hoặc Admin gửi/cập nhật thông tin tài khoản nhận hoàn tiền
router.put('/:id/refund-bank-info', authenticateToken, submitRefundBankInfo);

// 4. Các routes dành riêng cho Quản trị viên (Admin)
router.get('/', authenticateToken, requireAdmin, getOrders);
router.put('/:id/status', authenticateToken, requireAdmin, updateOrderStatus);
router.put('/:id/admin-note', authenticateToken, requireAdmin, updateOrderAdminNote);
router.put('/:id/confirm-refund', authenticateToken, requireAdmin, confirmManualRefund);
router.delete('/:id', authenticateToken, requireAdmin, deleteOrder);

module.exports = router;
