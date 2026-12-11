const express = require('express');
const router = express.Router();
const {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  toggleSupplierStatus,
  deleteSupplier,
} = require('../controllers/supplierController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/roleMiddleware');

// Tất cả routes nhà cung cấp đều yêu cầu đăng nhập + quyền admin
router.use(authenticateToken, requireAdmin);

router.get('/', getSuppliers);
router.get('/:id', getSupplierById);
router.post('/', createSupplier);
router.put('/:id', updateSupplier);
router.patch('/:id/toggle-status', toggleSupplierStatus);
router.delete('/:id', deleteSupplier);

module.exports = router;
