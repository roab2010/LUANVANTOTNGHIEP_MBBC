const Order = require('../models/Order');
const User = require('../models/User');
const { logActivity } = require('../services/activityLogService');
const {
  sendRefundCompletedEmail,
  sendOrderCancelledRefundPendingEmail,
} = require('../services/emailService');

const notifyCustomerRefundPending = async (order) => {
  try {
    const customerUser = order.customer?.customerId
      ? await User.findById(order.customer.customerId).select('email fullName')
      : null;
    if (customerUser?.email) {
      await sendOrderCancelledRefundPendingEmail({
        toEmail: customerUser.email,
        fullName: order.customer?.fullName || customerUser.fullName,
        orderCode: order.orderCode,
        refundAmount: order.refundDetails?.amount || order.totalAmount || 0,
        cancelReason: order.refundDetails?.reason || '',
      });
    }
  } catch (emailErr) {
    console.error('Lỗi gửi email thông báo chờ hoàn tiền:', emailErr.message);
  }
};

const sanitizeBankInfo = (raw = {}) => {
  const bankCode = String(raw.bankCode || '').trim().toUpperCase().slice(0, 30);
  const bankName = String(raw.bankName || '').trim().slice(0, 120);
  const accountNumber = String(raw.accountNumber || '').replace(/\s+/g, '').trim().slice(0, 35);
  const accountHolder = String(raw.accountHolder || '').trim().toUpperCase().slice(0, 120);

  return { bankCode, bankName, accountNumber, accountHolder };
};

const validateBankInfo = (bankInfo) => {
  if (!bankInfo.bankName) {
    return 'Vui lòng chọn hoặc nhập tên ngân hàng nhận hoàn tiền';
  }
  if (!bankInfo.accountNumber || !/^[A-Za-z0-9]{5,30}$/.test(bankInfo.accountNumber)) {
    return 'Số tài khoản ngân hàng không hợp lệ (từ 5 đến 30 ký tự chữ/số, không chứa khoảng trắng)';
  }
  if (!bankInfo.accountHolder || bankInfo.accountHolder.length < 2) {
    return 'Vui lòng nhập đầy đủ tên chủ tài khoản';
  }
  return null;
};

// ============================================
// KHÁCH HÀNG HOẶC ADMIN CUNG CẤP / CẬP NHẬT STK HOÀN TIỀN
// PUT /api/orders/:id/refund-bank-info
// ============================================
const submitRefundBankInfo = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product', 'name image images');
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng',
      });
    }

    const isAdmin = req.user.role === 'admin';
    if (!isAdmin) {
      const ownerId = order.customer?.customerId?.toString();
      if (!ownerId || ownerId !== req.user.userId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Bạn không có quyền cập nhật thông tin hoàn tiền cho đơn hàng này',
        });
      }
    }

    if (order.status !== 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ có thể cung cấp tài khoản hoàn tiền cho đơn hàng đã bị hủy',
      });
    }

    if (order.paymentStatus === 'refunded') {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng này đã được hoàn tiền, không thể thay đổi thông tin tài khoản',
      });
    }

    if (order.paymentStatus !== 'refund_pending') {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng này không ở trạng thái chờ hoàn tiền',
      });
    }

    const cleaned = sanitizeBankInfo(req.body);
    const validationErr = validateBankInfo(cleaned);
    if (validationErr) {
      return res.status(400).json({
        success: false,
        message: validationErr,
      });
    }

    const existingRefund = order.refundDetails?.toObject?.() || order.refundDetails || {};
    const hadBankInfo = Boolean(existingRefund.bankInfo?.accountNumber);

    order.refundDetails = {
      ...existingRefund,
      amount: existingRefund.amount > 0 ? existingRefund.amount : order.totalAmount || 0,
      requestedAt: existingRefund.requestedAt || new Date(),
      bankInfo: {
        ...cleaned,
        submittedBy: isAdmin ? 'admin' : 'customer',
        submittedAt: new Date(),
      },
    };

    await order.save();

    logActivity({
      req,
      action: 'UPDATE',
      module: 'ORDER',
      targetType: 'Order',
      targetId: order._id,
      targetName: order.orderCode,
      description: `${isAdmin ? 'Admin nhập hộ' : 'Khách hàng cung cấp'} STK hoàn tiền cho đơn "${order.orderCode}": ${cleaned.bankName} - ${cleaned.accountNumber} (${cleaned.accountHolder})`,
      changes: [
        {
          field: 'refundDetails.bankInfo',
          fieldNameVi: 'Tài khoản nhận hoàn tiền',
          oldValue: hadBankInfo ? existingRefund.bankInfo.accountNumber : 'Chưa có',
          newValue: `${cleaned.bankName} - ${cleaned.accountNumber}`,
        },
      ],
    });

    return res.json({
      success: true,
      message: hadBankInfo
        ? 'Đã cập nhật thông tin tài khoản nhận hoàn tiền'
        : 'Đã lưu thông tin tài khoản nhận hoàn tiền thành công',
      data: { order },
    });
  } catch (error) {
    console.error('Lỗi cập nhật STK hoàn tiền:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Mã ID đơn hàng không hợp lệ',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi lưu thông tin tài khoản hoàn tiền',
    });
  }
};

// ============================================
// ADMIN XÁC NHẬN ĐÃ CHUYỂN KHOẢN HOÀN TIỀN THỦ CÔNG
// PUT /api/orders/:id/confirm-refund
// ============================================
const confirmManualRefund = async (req, res) => {
  try {
    const { transactionRef, note, bankInfo: incomingBankInfo, amount } = req.body;

    const order = await Order.findById(req.params.id).populate('items.product', 'name image images');
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng',
      });
    }

    if (order.status !== 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ có thể xác nhận hoàn tiền cho đơn hàng đã bị hủy',
      });
    }

    if (order.paymentStatus === 'refunded') {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng này đã được hoàn tiền trước đó',
      });
    }

    if (order.paymentStatus !== 'refund_pending') {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng không ở trạng thái chờ hoàn tiền',
      });
    }

    const cleanedTxnRef = String(transactionRef || '').trim().slice(0, 100);
    if (!cleanedTxnRef) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập mã giao dịch / số tham chiếu chuyển khoản hoàn tiền',
      });
    }

    const existingRefund = order.refundDetails?.toObject?.() || order.refundDetails || {};
    let finalBankInfo = existingRefund.bankInfo || {};

    if (incomingBankInfo && (incomingBankInfo.accountNumber || incomingBankInfo.bankName)) {
      const cleaned = sanitizeBankInfo(incomingBankInfo);
      const bankErr = validateBankInfo(cleaned);
      if (bankErr) {
        return res.status(400).json({
          success: false,
          message: bankErr,
        });
      }
      finalBankInfo = {
        ...cleaned,
        submittedBy: existingRefund.bankInfo?.submittedBy || 'admin',
        submittedAt: existingRefund.bankInfo?.submittedAt || new Date(),
      };
    } else if (!finalBankInfo.accountNumber || !finalBankInfo.bankName) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng có đầy đủ thông tin tài khoản ngân hàng của khách trước khi xác nhận hoàn tiền',
      });
    }

    const refundAmount =
      amount !== undefined && amount !== null && amount !== ''
        ? Number(amount)
        : existingRefund.amount > 0
          ? existingRefund.amount
          : order.totalAmount || 0;

    if (!Number.isFinite(refundAmount) || refundAmount <= 0 || refundAmount > (order.totalAmount || 0)) {
      return res.status(400).json({
        success: false,
        message: 'Số tiền hoàn không hợp lệ (phải lớn hơn 0 và không vượt quá tổng thanh toán đơn hàng)',
      });
    }

    const cleanedNote = String(note || '').trim().slice(0, 500);

    order.paymentStatus = 'refunded';
    order.refundDetails = {
      ...existingRefund,
      amount: refundAmount,
      bankInfo: finalBankInfo,
      transactionRef: cleanedTxnRef,
      note: cleanedNote,
      requestedAt: existingRefund.requestedAt || new Date(),
      refundedAt: new Date(),
      refundedBy: req.user.userId,
    };

    await order.save();

    logActivity({
      req,
      action: 'STATUS_CHANGE',
      module: 'ORDER',
      targetType: 'Order',
      targetId: order._id,
      targetName: order.orderCode,
      description: `Xác nhận đã hoàn tiền thủ công đơn "${order.orderCode}" (${refundAmount.toLocaleString('vi-VN')} ₫) tới ${finalBankInfo.bankName} - ${finalBankInfo.accountNumber} (Mã GD: ${cleanedTxnRef})`,
      changes: [
        {
          field: 'paymentStatus',
          fieldNameVi: 'Trạng thái thanh toán',
          oldValue: 'refund_pending',
          newValue: 'refunded',
        },
        {
          field: 'refundDetails.transactionRef',
          fieldNameVi: 'Mã giao dịch hoàn tiền',
          oldValue: '',
          newValue: cleanedTxnRef,
        },
      ],
    });

    res.json({
      success: true,
      message: 'Đã xác nhận hoàn tiền cho khách hàng thành công',
      data: { order },
    });

    // Gửi email thông báo đã hoàn tiền (không block response)
    try {
      const customerUser = order.customer?.customerId
        ? await User.findById(order.customer.customerId).select('email fullName')
        : null;
      if (customerUser?.email) {
        await sendRefundCompletedEmail({
          toEmail: customerUser.email,
          fullName: order.customer?.fullName || customerUser.fullName,
          orderCode: order.orderCode,
          refundAmount,
          bankInfo: finalBankInfo,
          transactionRef: cleanedTxnRef,
          note: cleanedNote,
        });
      }
    } catch (emailErr) {
      console.error('Lỗi gửi email xác nhận hoàn tiền:', emailErr.message);
    }
  } catch (error) {
    console.error('Lỗi xác nhận hoàn tiền thủ công:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Mã ID đơn hàng không hợp lệ',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi xác nhận hoàn tiền',
    });
  }
};

module.exports = {
  submitRefundBankInfo,
  confirmManualRefund,
  notifyCustomerRefundPending,
};
