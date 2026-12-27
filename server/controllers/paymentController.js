const Order = require('../models/Order');
const {
  VNPAY_UNPAID_TIMEOUT_MINUTES,
  cancelSingleExpiredVnpayOrder,
} = require('./orderController');
const { logActivity } = require('../services/activityLogService');
const {
  DEFAULT_VNP_URL,
  normalizeClientIp,
  createVnpayPaymentUrl,
  verifyVnpaySignature,
  getVnpayResponseMessage,
} = require('../utils/vnpay');

const getVnpayConfig = () => ({
  tmnCode: (process.env.VNP_TMN_CODE || '').trim(),
  hashSecret: (process.env.VNP_HASH_SECRET || '').trim(),
  vnpUrl: (process.env.VNP_URL || DEFAULT_VNP_URL).trim(),
  defaultReturnUrl: (process.env.VNP_RETURN_URL || 'http://localhost:5173/payment/vnpay-return').trim(),
});

/**
 * Chỉ cho phép returnUrl trỏ về localhost hoặc CLIENT_URL được cấu hình để tránh open redirect.
 */
const resolveSafeReturnUrl = (requestedReturnUrl, defaultReturnUrl) => {
  if (!requestedReturnUrl || typeof requestedReturnUrl !== 'string') {
    return defaultReturnUrl;
  }
  try {
    const parsed = new URL(requestedReturnUrl);
    const allowedOrigins = [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ];
    if (process.env.CLIENT_URL) {
      allowedOrigins.push(new URL(process.env.CLIENT_URL).origin);
    }
    const isLocalhostPort =
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
      (parsed.protocol === 'http:' || parsed.protocol === 'https:');

    if (isLocalhostPort || allowedOrigins.includes(parsed.origin)) {
      return `${parsed.origin}/payment/vnpay-return`;
    }
  } catch (err) {
    // Fallback dùng defaultReturnUrl nếu URL gửi lên không hợp lệ
  }
  return defaultReturnUrl;
};

/**
 * Tìm đơn hàng theo vnp_TxnRef (hỗ trợ dạng ORD-XXX hoặc ORD-XXX-<timestampSuffix>).
 */
const findOrderByTxnRef = async (txnRef) => {
  if (!txnRef) return null;
  let order = await Order.findOne({ 'paymentDetails.txnRef': txnRef });
  if (!order) {
    const baseCode = String(txnRef).split('_')[0];
    order = await Order.findOne({ orderCode: baseCode });
  }
  return order;
};

// ============================================
// 1. TẠO URL THANH TOÁN VNPAY SANDBOX
// POST /api/payments/vnpay/create-url
// ============================================
const createVnpayUrl = async (req, res) => {
  try {
    const { tmnCode, hashSecret, vnpUrl, defaultReturnUrl } = getVnpayConfig();

    if (!tmnCode || !hashSecret) {
      return res.status(503).json({
        success: false,
        message: 'Hệ thống chưa cấu hình VNP_TMN_CODE và VNP_HASH_SECRET trong server/.env',
      });
    }

    const { orderId, orderCode, returnUrl, bankCode } = req.body;
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu mã đơn hàng để tạo thanh toán VNPay',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng',
      });
    }

    // Kiểm tra quyền truy cập đơn hàng
    const ownerId = order.customer?.customerId ? order.customer.customerId.toString() : null;
    if (ownerId) {
      const requesterId = req.user?.userId ? req.user.userId.toString() : null;
      const isAdmin = req.user?.role === 'admin';
      const matchesGuestOrderCode = orderCode && orderCode === order.orderCode;
      if (!isAdmin && requesterId !== ownerId && !matchesGuestOrderCode) {
        return res.status(403).json({
          success: false,
          message: 'Bạn không có quyền thanh toán đơn hàng này',
        });
      }
    } else if (orderCode && orderCode !== order.orderCode) {
      return res.status(403).json({
        success: false,
        message: 'Mã đơn hàng đối chiếu không khớp',
      });
    }

    if (order.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng đã bị hủy, không thể thanh toán',
      });
    }

    if (order.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng này đã được thanh toán trước đó',
      });
    }

    if (order.status === 'pending' && order.paymentStatus === 'unpaid') {
      const expiredCancelled = await cancelSingleExpiredVnpayOrder(order._id);
      if (expiredCancelled) {
        return res.status(400).json({
          success: false,
          message: `Đơn hàng đã quá thời hạn thanh toán ${VNPAY_UNPAID_TIMEOUT_MINUTES} phút nên hệ thống đã tự động hủy để hoàn tồn kho. Vui lòng đặt lại đơn mới.`,
        });
      }
    }

    if (!['vnpay', 'banking'].includes(order.paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng này không sử dụng hình thức thanh toán trực tuyến',
      });
    }

    if (!order.totalAmount || order.totalAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Số tiền thanh toán phải lớn hơn 0đ',
      });
    }

    // Gắn hậu tố ngắn để tránh trùng vnp_TxnRef nếu khách thanh toán lại nhiều lần
    const txnRef = `${order.orderCode}_${Date.now().toString().slice(-6)}`;
    const safeReturnUrl = resolveSafeReturnUrl(returnUrl, defaultReturnUrl);
    const ipAddr = normalizeClientIp(req);

    order.paymentDetails = {
      ...(order.paymentDetails ? order.paymentDetails.toObject?.() || order.paymentDetails : {}),
      provider: 'vnpay',
      txnRef,
    };
    await order.save();

    const paymentUrl = createVnpayPaymentUrl({
      tmnCode,
      hashSecret,
      vnpUrl,
      returnUrl: safeReturnUrl,
      txnRef,
      amount: order.totalAmount,
      orderInfo: `Thanh toan don hang ${order.orderCode}`,
      ipAddr,
      bankCode,
    });

    return res.json({
      success: true,
      data: {
        paymentUrl,
        txnRef,
        orderCode: order.orderCode,
      },
    });
  } catch (error) {
    console.error('Lỗi tạo URL thanh toán VNPay:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi khởi tạo giao dịch VNPay',
    });
  }
};

// ============================================
// 2. XÁC THỰC KẾT QUẢ TỪ VNPAY RETURN URL
// GET /api/payments/vnpay/return
// ============================================
const handleVnpayReturn = async (req, res) => {
  try {
    const { hashSecret } = getVnpayConfig();
    if (!hashSecret) {
      return res.status(503).json({
        success: false,
        message: 'Chưa cấu hình VNP_HASH_SECRET trên server',
      });
    }

    const vnpParams = req.query;
    const isValidSig = verifyVnpaySignature(vnpParams, hashSecret);

    if (!isValidSig) {
      return res.status(400).json({
        success: false,
        isPaid: false,
        message: 'Chữ ký bảo mật VNPay không hợp lệ (nghi ngờ giả mạo tham số)',
      });
    }

    const txnRef = vnpParams.vnp_TxnRef;
    const responseCode = String(vnpParams.vnp_ResponseCode || '');
    const transactionStatus = String(vnpParams.vnp_TransactionStatus || responseCode);
    const vnpAmount = Number(vnpParams.vnp_Amount || 0);

    const order = await findOrderByTxnRef(txnRef);
    if (!order) {
      return res.status(404).json({
        success: false,
        isPaid: false,
        message: 'Không tìm thấy đơn hàng tương ứng với giao dịch VNPay',
      });
    }

    const expectedAmount = Math.round(Number(order.totalAmount || 0) * 100);
    if (vnpAmount !== expectedAmount) {
      return res.status(400).json({
        success: false,
        isPaid: false,
        message: 'Số tiền giao dịch VNPay không khớp với giá trị đơn hàng',
      });
    }

    const isSuccessCode = responseCode === '00' && transactionStatus === '00';

    if (isSuccessCode) {
      const wasAlreadyPaid = order.paymentStatus === 'paid';
      order.paymentStatus = 'paid';
      order.paymentDetails = {
        provider: 'vnpay',
        txnRef: txnRef || order.paymentDetails?.txnRef || '',
        transactionNo: String(vnpParams.vnp_TransactionNo || ''),
        bankCode: String(vnpParams.vnp_BankCode || ''),
        cardType: String(vnpParams.vnp_CardType || ''),
        payDate: String(vnpParams.vnp_PayDate || ''),
        responseCode,
        paidAt: order.paymentDetails?.paidAt || new Date(),
      };
      await order.save();

      if (!wasAlreadyPaid) {
        logActivity({
          req,
          action: 'STATUS_CHANGE',
          module: 'ORDER',
          targetType: 'Order',
          targetId: order._id,
          targetName: order.orderCode,
          description: `Khách thanh toán VNPay thành công đơn "${order.orderCode}" (Mã GD: ${order.paymentDetails.transactionNo || 'N/A'}, Ngân hàng: ${order.paymentDetails.bankCode || 'N/A'})`,
          changes: [
            {
              field: 'paymentStatus',
              fieldNameVi: 'Trạng thái thanh toán',
              oldValue: 'unpaid',
              newValue: 'paid',
            },
          ],
        });
      }

      return res.json({
        success: true,
        isPaid: true,
        message: 'Thanh toán VNPay thành công!',
        data: {
          order,
          vnpay: {
            txnRef,
            transactionNo: order.paymentDetails.transactionNo,
            bankCode: order.paymentDetails.bankCode,
            cardType: order.paymentDetails.cardType,
            payDate: order.paymentDetails.payDate,
            responseCode,
          },
        },
      });
    }

    // Giao dịch thất bại hoặc khách hàng hủy
    order.paymentDetails = {
      ...(order.paymentDetails ? order.paymentDetails.toObject?.() || order.paymentDetails : {}),
      provider: 'vnpay',
      txnRef: txnRef || order.paymentDetails?.txnRef || '',
      transactionNo: String(vnpParams.vnp_TransactionNo || order.paymentDetails?.transactionNo || ''),
      bankCode: String(vnpParams.vnp_BankCode || order.paymentDetails?.bankCode || ''),
      responseCode,
    };
    await order.save();

    return res.json({
      success: true,
      isPaid: false,
      message: getVnpayResponseMessage(responseCode),
      data: {
        order,
        vnpay: {
          txnRef,
          responseCode,
          bankCode: String(vnpParams.vnp_BankCode || ''),
        },
      },
    });
  } catch (error) {
    console.error('Lỗi xác thực kết quả VNPay Return:', error);
    return res.status(500).json({
      success: false,
      isPaid: false,
      message: 'Lỗi server khi xác thực giao dịch VNPay',
    });
  }
};

// ============================================
// 3. VNPAY IPN (SERVER-TO-SERVER WEBHOOK CHUẨN SPEC VNPAY)
// GET /api/payments/vnpay/ipn
// ============================================
const handleVnpayIpn = async (req, res) => {
  try {
    const { hashSecret } = getVnpayConfig();
    const vnpParams = req.query;

    if (!hashSecret || !verifyVnpaySignature(vnpParams, hashSecret)) {
      return res.status(200).json({ RspCode: '97', Message: 'Checksum failed' });
    }

    const txnRef = vnpParams.vnp_TxnRef;
    const responseCode = String(vnpParams.vnp_ResponseCode || '');
    const transactionStatus = String(vnpParams.vnp_TransactionStatus || responseCode);
    const vnpAmount = Number(vnpParams.vnp_Amount || 0);

    const order = await findOrderByTxnRef(txnRef);
    if (!order) {
      return res.status(200).json({ RspCode: '01', Message: 'Order not found' });
    }

    const expectedAmount = Math.round(Number(order.totalAmount || 0) * 100);
    if (vnpAmount !== expectedAmount) {
      return res.status(200).json({ RspCode: '04', Message: 'Amount invalid' });
    }

    if (order.paymentStatus === 'paid') {
      return res.status(200).json({ RspCode: '02', Message: 'Order already confirmed' });
    }

    if (responseCode === '00' && transactionStatus === '00') {
      order.paymentStatus = 'paid';
      order.paymentDetails = {
        provider: 'vnpay',
        txnRef: txnRef || order.paymentDetails?.txnRef || '',
        transactionNo: String(vnpParams.vnp_TransactionNo || ''),
        bankCode: String(vnpParams.vnp_BankCode || ''),
        cardType: String(vnpParams.vnp_CardType || ''),
        payDate: String(vnpParams.vnp_PayDate || ''),
        responseCode,
        paidAt: new Date(),
      };
      await order.save();
    }

    return res.status(200).json({ RspCode: '00', Message: 'Confirm Success' });
  } catch (error) {
    console.error('Lỗi xử lý VNPay IPN:', error);
    return res.status(200).json({ RspCode: '99', Message: 'Unknown error' });
  }
};

module.exports = {
  createVnpayUrl,
  handleVnpayReturn,
  handleVnpayIpn,
};

