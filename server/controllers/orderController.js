const Order = require('../models/Order');
const Product = require('../models/Product');
const Review = require('../models/Review');
const User = require('../models/User');
const Promotion = require('../models/Promotion');
const PromotionUsage = require('../models/PromotionUsage');
const ghnService = require('../services/ghnService');
const { logActivity } = require('../services/activityLogService');
const { buildDateMatchFilter } = require('../utils/dateRangeHelper');
const { sendOrderConfirmationEmail } = require('../services/emailService');
const { notifyCustomerRefundPending } = require('./orderRefundController');
const { generateOrderPDF } = require('../services/pdfService');
const { evaluateBestPromotion } = require('../services/promotionEngine');

// ============================================
// LẤY DANH SÁCH ĐƠN HÀNG (ADMIN) - GET /api/orders
// ============================================
const getOrders = async (req, res) => {
  try {
    const { search, status, paymentStatus, page = 1, limit = 10 } = req.query;

    const filter = {};

    if (search) {
      filter.$or = [
        { orderCode: { $regex: search, $options: 'i' } },
        { 'customer.fullName': { $regex: search, $options: 'i' } },
        { 'customer.phone': { $regex: search, $options: 'i' } },
      ];
    }

    if (status && ['pending', 'processing', 'shipping', 'delivered', 'cancelled'].includes(status)) {
      filter.status = status;
    }

    if (paymentStatus && ['unpaid', 'paid', 'refund_pending', 'refunded'].includes(paymentStatus)) {
      filter.paymentStatus = paymentStatus;
    }

    const dateFilter = buildDateMatchFilter(req.query, 'createdAt');
    if (dateFilter.createdAt) {
      filter.createdAt = dateFilter.createdAt;
    }

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const skip = (pageNum - 1) * limitNum;

    const [orders, total, refundPendingCount] = await Promise.all([
      Order.find(filter)
        .populate('items.product', 'name image images variants stock')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Order.countDocuments(filter),
      Order.countDocuments({ paymentStatus: 'refund_pending' }),
    ]);

    res.json({
      success: true,
      data: {
        orders,
        refundPendingCount,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Lỗi lấy danh sách đơn hàng:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server, vui lòng thử lại sau',
    });
  }
};

// ============================================
// LẤY ĐƠN HÀNG CỦA KHÁCH HÀNG - GET /api/orders/my-orders
// ============================================
const getMyOrders = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status, page = 1, limit = 10 } = req.query;

    const filter = { 'customer.customerId': userId };

    if (status && ['pending', 'processing', 'shipping', 'delivered', 'cancelled'].includes(status)) {
      filter.status = status;
    }

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .select('-adminNote -adminNoteUpdatedAt -adminNoteUpdatedBy')
        .populate('items.product', 'name image images variants stock')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Order.countDocuments(filter),
    ]);

    // Lấy danh sách ID các đơn hàng có trạng thái 'delivered'
    const deliveredOrderIds = orders
      .filter((o) => o.status === 'delivered')
      .map((o) => o._id);

    const reviewMap = new Map();
    if (deliveredOrderIds.length > 0) {
      const existingReviews = await Review.find({
        userId,
        orderId: { $in: deliveredOrderIds },
        status: { $ne: 'DELETED' },
      })
        .select('orderId productId status rating')
        .lean();

      existingReviews.forEach((r) => {
        const key = `${r.orderId.toString()}_${r.productId.toString()}`;
        reviewMap.set(key, r);
      });
    }

    // Đính kèm trạng thái isReviewed vào từng sản phẩm trong đơn hàng
    const formattedOrders = orders.map((ord) => {
      const items = (ord.items || []).map((it) => {
        const prodId = it.product?._id ? it.product._id.toString() : (it.product ? it.product.toString() : '');
        const key = `${ord._id.toString()}_${prodId}`;
        const matchedReview = reviewMap.get(key);

        return {
          ...it,
          isReviewed: !!matchedReview,
          reviewStatus: matchedReview?.status || null,
          reviewRating: matchedReview?.rating || null,
        };
      });

      return {
        ...ord,
        items,
      };
    });

    res.json({
      success: true,
      data: {
        orders: formattedOrders,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Lỗi lấy đơn hàng khách hàng:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server, vui lòng thử lại sau',
    });
  }
};

// ============================================
// LẤY CHI TIẾT ĐƠN HÀNG - GET /api/orders/:id
// ============================================
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product', 'name image images variants stock');
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng',
      });
    }

    // Nếu là customer, chỉ xem được đơn của chính mình và ẩn ghi chú xử lý nội bộ của Admin
    if (req.user.role === 'customer') {
      if (!order.customer.customerId || order.customer.customerId.toString() !== req.user.userId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Bạn không có quyền xem đơn hàng này',
        });
      }
      const safeOrder = order.toObject();
      delete safeOrder.adminNote;
      delete safeOrder.adminNoteUpdatedAt;
      delete safeOrder.adminNoteUpdatedBy;
      return res.json({
        success: true,
        data: { order: safeOrder },
      });
    }

    res.json({
      success: true,
      data: { order },
    });
  } catch (error) {
    console.error('Lỗi lấy chi tiết đơn hàng:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Mã ID đơn hàng không hợp lệ',
      });
    }
    res.status(500).json({
      success: false,
      message: 'Lỗi server, vui lòng thử lại sau',
    });
  }
};

// ============================================
// HELPER TRỪ & HOÀN TRẢ TỒN KHO NGUYÊN TỬ ($inc + $gte)
// ============================================
const deductStockAtomically = async (change) => {
  if (change.hasVariants) {
    return Product.updateOne(
      {
        _id: change.productId,
        status: 'active',
        variants: {
          $elemMatch: {
            size: change.itemSize,
            color: change.itemColor,
            stock: { $gte: change.qty },
          },
        },
      },
      {
        $inc: {
          'variants.$.stock': -change.qty,
          stock: -change.qty,
        },
      }
    );
  }

  return Product.updateOne(
    {
      _id: change.productId,
      status: 'active',
      stock: { $gte: change.qty },
    },
    {
      $inc: { stock: -change.qty },
    }
  );
};

const rollbackAppliedStock = async (appliedStockChanges) => {
  if (!appliedStockChanges || appliedStockChanges.length === 0) return;

  for (const change of appliedStockChanges) {
    try {
      if (change.hasVariants) {
        await Product.updateOne(
          {
            _id: change.productId,
            variants: {
              $elemMatch: {
                size: change.itemSize,
                color: change.itemColor,
              },
            },
          },
          {
            $inc: {
              'variants.$.stock': change.qty,
              stock: change.qty,
            },
          }
        );
      } else {
        await Product.updateOne(
          { _id: change.productId },
          { $inc: { stock: change.qty } }
        );
      }
    } catch (rbErr) {
      console.error(`Lỗi rollback tồn kho sản phẩm ${change.productId}:`, rbErr);
    }
  }
};

// ============================================
// TẠO ĐƠN HÀNG MỚI (CUSTOMER CHECKOUT) - POST /api/orders
// ============================================
const createOrder = async (req, res) => {
  try {
    if (!req.user?.userId) {
      return res.status(401).json({
        success: false,
        message: 'Vui lòng đăng nhập tài khoản để đặt hàng',
      });
    }

    const { customer, items, paymentMethod, notes, voucherCode, promotionId } = req.body;

    if (!customer || !customer.fullName || !customer.phone) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp họ tên và số điện thoại khách hàng',
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng phải có ít nhất một sản phẩm',
      });
    }

    // Bước 1: Kiểm tra toàn bộ sản phẩm & tồn kho trước (CHƯA trừ kho trong DB)
    let totalAmount = 0;
    const validatedItems = [];
    const consolidatedChangesMap = new Map();
    const productCache = new Map();
    const reservedStockMap = new Map();

    for (const item of items) {
      const prodKey = String(item.product || '').trim().toLowerCase();
      let product = productCache.get(prodKey);
      if (!product) {
        product = await Product.findById(item.product);
        if (product) {
          productCache.set(prodKey, product);
          productCache.set(String(product._id).toLowerCase(), product);
        }
      }

      if (!product) {
        return res.status(400).json({
          success: false,
          message: `Không tìm thấy sản phẩm mã ${item.product}`,
        });
      }

      if (product.status !== 'active') {
        return res.status(400).json({
          success: false,
          message: `Sản phẩm "${product.name}" hiện đang ngừng bán`,
        });
      }

      const qty =
        item.quantity === undefined || item.quantity === null
          ? 1
          : typeof item.quantity === 'boolean'
            ? NaN
            : Number(item.quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        return res.status(400).json({
          success: false,
          message: `Số lượng sản phẩm "${product.name}" phải là số nguyên lớn hơn 0`,
        });
      }

      const canonicalProdId = String(product._id);
      const hasVariants = product.variants && product.variants.length > 0;
      const itemSize = item.size ? item.size.trim() : '';
      const itemColor = item.color ? item.color.trim() : '';

      if (hasVariants) {
        // Sản phẩm có biến thể → bắt buộc chọn size + color
        if (!itemSize || !itemColor) {
          return res.status(400).json({
            success: false,
            message: `Vui lòng chọn size và màu sắc cho sản phẩm "${product.name}"`,
          });
        }

        const variant = product.variants.find(
          (v) => v.size === itemSize && v.color === itemColor
        );
        if (!variant) {
          return res.status(400).json({
            success: false,
            message: `Biến thể size "${itemSize}" - màu "${itemColor}" không tồn tại cho sản phẩm "${product.name}"`,
          });
        }

        const reserveKey = JSON.stringify([canonicalProdId, itemSize, itemColor]);
        const alreadyReserved = reservedStockMap.get(reserveKey) || 0;
        const remainingStock = (variant.stock || 0) - alreadyReserved;

        if (remainingStock < qty) {
          return res.status(400).json({
            success: false,
            message: `Sản phẩm "${product.name}" (size ${itemSize}, màu ${itemColor}) chỉ còn ${variant.stock} ${product.unit || 'cái'} trong kho`,
          });
        }

        reservedStockMap.set(reserveKey, alreadyReserved + qty);
        const existingChange = consolidatedChangesMap.get(reserveKey);
        if (existingChange) {
          existingChange.qty += qty;
        } else {
          consolidatedChangesMap.set(reserveKey, {
            productId: product._id,
            productName: product.name,
            unit: product.unit || 'cái',
            qty,
            itemSize,
            itemColor,
            hasVariants: true,
          });
        }
      } else {
        // Sản phẩm không có biến thể → kiểm tra stock chung
        const reserveKey = JSON.stringify([canonicalProdId, '__base__']);
        const alreadyReserved = reservedStockMap.get(reserveKey) || 0;
        const remainingStock = (product.stock || 0) - alreadyReserved;

        if (remainingStock < qty) {
          return res.status(400).json({
            success: false,
            message: `Sản phẩm "${product.name}" chỉ còn ${product.stock} ${product.unit || 'cái'} trong kho, không đủ đáp ứng`,
          });
        }

        reservedStockMap.set(reserveKey, alreadyReserved + qty);
        const existingChange = consolidatedChangesMap.get(reserveKey);
        if (existingChange) {
          existingChange.qty += qty;
        } else {
          consolidatedChangesMap.set(reserveKey, {
            productId: product._id,
            productName: product.name,
            unit: product.unit || 'cái',
            qty,
            itemSize: '',
            itemColor: '',
            hasVariants: false,
          });
        }
      }

      const itemTotal = product.price * qty;
      totalAmount += itemTotal;

      const itemImg = product.image || (Array.isArray(product.images) && product.images[0]) || '';

      validatedItems.push({
        product: product._id,
        name: product.name,
        image: itemImg,
        size: itemSize,
        color: itemColor,
        category: product.category || '',
        price: product.price,
        quantity: qty,
        total: itemTotal,
      });
    }

    // Bước 2: Kiểm tra giá trị đơn tối thiểu (chưa trừ kho nên return an toàn)
    if (totalAmount < 100000) {
      return res.status(400).json({
        success: false,
        message: 'Chính sách cửa hàng: Đơn hàng phải có tổng tiền từ 100.000 ₫ trở lên',
      });
    }

    // Bước 3: Xác thực phí vận chuyển GHN tại backend nếu có thông tin quận/huyện và phường/xã
    let shippingFee = 0;
    if (customer.districtId && customer.wardCode) {
      try {
        const feeResult = await ghnService.calculateShippingFee({
          toDistrictId: customer.districtId,
          toWardCode: customer.wardCode,
          items: validatedItems,
          insuranceValue: totalAmount,
        });
        shippingFee = feeResult.total || 0;
      } catch (ghnErr) {
        return res.status(400).json({
          success: false,
          message: `Lỗi tính phí vận chuyển từ GHN: ${ghnErr.message}`,
        });
      }
    }

    // Luôn gắn customerId từ tài khoản đã đăng nhập (JWT)
    const customerId = req.user.userId;

    const subtotal = totalAmount; // Tổng tiền hàng trước khi giảm

    // Bước 4: Tính toán và kiểm tra khuyến mãi tối ưu trên backend (chưa trừ kho nên return an toàn)
    const promoEvaluation = await evaluateBestPromotion({
      items: validatedItems,
      voucherCode: voucherCode ? voucherCode.trim() : '',
      promotionId: promotionId ? promotionId.trim() : '',
      userId: customerId,
      now: new Date(),
    });

    // Nếu khách hàng nhập mã voucher hoặc chọn khuyến mãi cụ thể nhưng không hợp lệ -> báo lỗi chi tiết
    const isVoucherInvalid =
      voucherCode && voucherCode.trim() && promoEvaluation.voucherResult && !promoEvaluation.voucherResult.valid;
    const isSpecificPromoInvalid =
      promotionId && promoEvaluation.specificResult && !promoEvaluation.specificResult.valid;

    if (isVoucherInvalid || isSpecificPromoInvalid) {
      const errMsg =
        (isVoucherInvalid ? promoEvaluation.voucherResult?.message : null) ||
        (isSpecificPromoInvalid ? promoEvaluation.specificResult?.message : null) ||
        'Khuyến mãi đã chọn không hợp lệ';

      return res.status(400).json({
        success: false,
        message: errMsg,
      });
    }

    const discountAmount = promoEvaluation.discountAmount || 0;
    const appliedPromo = promoEvaluation.appliedPromotion || null;
    const grandTotal = Math.max(0, subtotal - discountAmount) + shippingFee;

    // Sinh mã đơn hàng tự động DH-xxxx
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderCode = `DH-${Date.now().toString().slice(-4)}${randomSuffix}`;

    // Bước 5: Mọi kiểm tra đều hợp lệ -> trừ tồn kho nguyên tử ($gte + $inc) & tạo đơn (rollback nguyên tử nếu lỗi)
    const appliedStockChanges = [];
    let order;
    try {
      for (const change of consolidatedChangesMap.values()) {
        const result = await deductStockAtomically(change);
        if (!result || result.modifiedCount !== 1) {
          await rollbackAppliedStock(appliedStockChanges);
          const variantLabel = change.hasVariants
            ? ` (size ${change.itemSize}, màu ${change.itemColor})`
            : '';
          return res.status(400).json({
            success: false,
            message: `Sản phẩm "${change.productName}"${variantLabel} hiện không đủ tồn kho hoặc đã ngừng bán, vui lòng kiểm tra lại giỏ hàng`,
          });
        }
        appliedStockChanges.push(change);
      }

      order = await Order.create({
        orderCode,
        customer: {
          customerId,
          fullName: customer.fullName.trim(),
          phone: customer.phone.trim(),
          address:
            customer.address?.trim() ||
            [customer.streetAddress, customer.ward, customer.district, customer.province]
              .filter(Boolean)
              .join(', '),
          streetAddress: customer.streetAddress?.trim() || '',
          province: customer.province?.trim() || '',
          provinceId: customer.provinceId ? Number(customer.provinceId) : undefined,
          district: customer.district?.trim() || '',
          districtId: customer.districtId ? Number(customer.districtId) : undefined,
          ward: customer.ward?.trim() || '',
          wardCode: customer.wardCode ? String(customer.wardCode) : '',
        },
        items: validatedItems,
        subtotal,
        discountAmount,
        promotion: appliedPromo
          ? {
              promotionId: appliedPromo._id,
              name: appliedPromo.name,
              code: appliedPromo.code || '',
              type: appliedPromo.type,
              scope: appliedPromo.scope,
              discountType: appliedPromo.discountType,
              discountValue: appliedPromo.discountValue,
              discountAmount,
            }
          : undefined,
        shippingFee,
        totalAmount: grandTotal,
        paymentMethod: paymentMethod || 'cod',
        paymentStatus: 'unpaid',
        status: 'pending',
        notes: notes?.trim() || '',
      });
    } catch (commitErr) {
      await rollbackAppliedStock(appliedStockChanges);
      throw commitErr;
    }

    // Ghi nhận lượt sử dụng khuyến mãi nếu có
    if (appliedPromo && discountAmount > 0) {
      try {
        await Promotion.findByIdAndUpdate(appliedPromo._id, {
          $inc: { usedCount: 1 },
        });

        await PromotionUsage.create({
          promotionId: appliedPromo._id,
          userId: customerId,
          orderId: order._id,
          discountAmount,
          usedAt: new Date(),
          status: 'Used',
        });
      } catch (usageErr) {
        console.error('Lỗi ghi nhận PromotionUsage:', usageErr);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Đặt hàng thành công',
      data: { order },
    });

    // Gửi email xác nhận đơn hàng kèm PDF (không block response)
    try {
      const loggedInUser = req.user?.userId ? await User.findById(req.user.userId) : null;
      const recipientEmail = loggedInUser?.email;
      if (recipientEmail) {
        const pdfBuffer = await generateOrderPDF(order);
        await sendOrderConfirmationEmail(
          recipientEmail,
          customer.fullName,
          order.orderCode,
          pdfBuffer
        );
        console.log(`Email xác nhận đơn hàng ${order.orderCode} đã gửi tới ${recipientEmail}`);
      }
    } catch (emailErr) {
      // Lỗi gửi email không ảnh hưởng đến đơn hàng đã tạo thành công
      console.error('Lỗi gửi email xác nhận đơn hàng:', emailErr.message);
    }
  } catch (error) {
    console.error('Lỗi tạo đơn hàng:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server, vui lòng thử lại sau',
    });
  }
};

// ============================================
// CẬP NHẬT TRẠNG THÁI ĐƠN HÀNG - PUT /api/orders/:id/status
// ============================================
const updateOrderStatus = async (req, res) => {
  try {
    const { status, paymentStatus, cancelReason } = req.body;

    const order = await Order.findById(req.params.id).populate('items.product', 'name image images variants stock');
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng',
      });
    }

    const oldStatus = order.status;
    const oldPaymentStatus = order.paymentStatus;

    const ORDER_STATUS_LABELS = {
      pending: 'Chờ xác nhận',
      processing: 'Đang xử lý',
      shipping: 'Đang giao hàng',
      delivered: 'Giao thành công',
      cancelled: 'Đã hủy',
    };

    const ALLOWED_ORDER_TRANSITIONS = {
      pending: ['processing', 'cancelled'],
      processing: ['shipping', 'cancelled'],
      shipping: ['delivered', 'cancelled'],
      delivered: [],
      cancelled: [],
    };

    if (status && !ORDER_STATUS_LABELS[status]) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái đơn hàng không hợp lệ',
      });
    }

    // Chặn chuyển trạng thái đi ngược hoặc khôi phục sau khi Đã giao / Đã hủy
    if (status && status !== oldStatus) {
      const allowedNext = ALLOWED_ORDER_TRANSITIONS[oldStatus] || [];
      if (!allowedNext.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Không thể chuyển trạng thái đơn hàng từ "${ORDER_STATUS_LABELS[oldStatus] || oldStatus}" sang "${ORDER_STATUS_LABELS[status] || status}"`,
        });
      }
    }

    if (
      paymentStatus &&
      paymentStatus !== oldPaymentStatus &&
      ['delivered', 'cancelled'].includes(oldStatus) &&
      oldPaymentStatus === 'paid' &&
      paymentStatus === 'unpaid'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Không thể chuyển lại trạng thái chưa thanh toán cho đơn đã giao hoặc đã hủy',
      });
    }

    // Ràng buộc nghiệp vụ hoàn tiền
    if (oldStatus === 'cancelled' && status && status !== 'cancelled' && oldPaymentStatus === 'refunded') {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng đã hoàn tiền cho khách, không thể khôi phục trạng thái',
      });
    }

    if (oldPaymentStatus === 'refunded' && paymentStatus && paymentStatus !== 'refunded') {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng đã hoàn tiền, không thể thay đổi trạng thái thanh toán',
      });
    }

    if (paymentStatus === 'refunded' && oldPaymentStatus !== 'refunded') {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng dùng chức năng "Xác nhận đã hoàn tiền" kèm mã giao dịch chuyển khoản',
      });
    }

    let shouldSendRefundPendingEmail = false;
    const trimmedCancelReason = String(cancelReason || '').trim().slice(0, 500);

    if (status === 'cancelled' && oldStatus !== 'cancelled' && trimmedCancelReason.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập lý do hủy đơn (tối thiểu 3 ký tự) để thông báo cho khách hàng',
      });
    }

    // Nếu đơn hàng bị hủy -> hoàn lại số lượng tồn kho và lượt voucher
    if (status === 'cancelled' && oldStatus !== 'cancelled') {
      await restoreOrderInventoryAndVoucher(order);

      order.cancelReason = trimmedCancelReason;
      order.cancelledBy = 'admin';
      order.cancelledAt = new Date();

      // Nếu đơn đã thanh toán trước -> tự động chuyển sang "Chờ hoàn tiền"
      if (oldPaymentStatus === 'paid') {
        const existingRefund = order.refundDetails?.toObject?.() || order.refundDetails || {};
        order.paymentStatus = 'refund_pending';
        order.refundDetails = {
          ...existingRefund,
          amount: order.totalAmount || 0,
          reason: trimmedCancelReason || existingRefund.reason || 'Đơn hàng đã hủy sau khi thanh toán',
          requestedAt: existingRefund.requestedAt || new Date(),
        };
        shouldSendRefundPendingEmail = true;
      }
    }

    // Hỗ trợ chuyển các đơn đã hủy trước đó nhưng vẫn còn paymentStatus='paid' sang 'refund_pending'
    if (
      oldStatus === 'cancelled' &&
      (!status || status === 'cancelled') &&
      oldPaymentStatus === 'paid' &&
      paymentStatus === 'refund_pending'
    ) {
      const existingRefund = order.refundDetails?.toObject?.() || order.refundDetails || {};
      order.paymentStatus = 'refund_pending';
      order.refundDetails = {
        ...existingRefund,
        amount: order.totalAmount || 0,
        reason: trimmedCancelReason || existingRefund.reason || 'Đơn hàng đã hủy sau khi thanh toán',
        requestedAt: existingRefund.requestedAt || new Date(),
      };
      shouldSendRefundPendingEmail = true;
    }

    // Nếu đơn hàng từ cancelled được phục hồi sang trạng thái khác -> trừ lại stock
    if (oldStatus === 'cancelled' && status && status !== 'cancelled') {
      for (const item of order.items) {
        if (item.product) {
          const prodId = item.product._id || item.product;
          const product = await Product.findById(prodId);
          if (product) {
            const hasVariants = product.variants && product.variants.length > 0;
            if (hasVariants && item.size && item.color) {
              const variant = product.variants.find(
                (v) => v.size === item.size && v.color === item.color
              );
              if (variant) {
                variant.stock -= item.quantity;
              }
            } else {
              product.stock -= item.quantity;
            }
            await product.save();
          }
        }
      }

      // Phục hồi lại lượt sử dụng voucher
      try {
        const restoredUsage = await PromotionUsage.findOne({ orderId: order._id, status: 'Restored' });
        if (restoredUsage) {
          await Promotion.findByIdAndUpdate(restoredUsage.promotionId, {
            $inc: { usedCount: 1 },
          });
          restoredUsage.status = 'Used';
          restoredUsage.restoredAt = null;
          await restoredUsage.save();
        }
      } catch (usageErr) {
        console.error('Lỗi trừ lại lượt voucher khi phục hồi đơn:', usageErr);
      }

      // Nếu đơn đang chờ hoàn tiền nhưng được phục hồi (chưa hoàn) -> trả về đã thanh toán
      if (oldPaymentStatus === 'refund_pending') {
        order.paymentStatus = 'paid';
      }
    }

    if (status) {
      order.status = status;
      // Nếu đã giao hàng thành công -> thanh toán cũng coi như đã xong
      if (status === 'delivered') {
        order.paymentStatus = 'paid';
        if (!order.deliveredAt) {
          order.deliveredAt = new Date();
        }
      }
    }

    // Chỉ áp dụng paymentStatus từ request nếu không xung đột với chuyển đổi tự động paid -> refund_pending
    if (
      paymentStatus &&
      ['unpaid', 'paid'].includes(paymentStatus) &&
      !(status === 'cancelled' && oldPaymentStatus === 'paid') &&
      oldPaymentStatus !== 'refund_pending'
    ) {
      order.paymentStatus = paymentStatus;
    }

    await order.save();

    const orderChanges = [];
    if (status && status !== oldStatus) {
      orderChanges.push({
        field: 'status',
        fieldNameVi: 'Trạng thái đơn hàng',
        oldValue: oldStatus,
        newValue: order.status,
      });
    }
    if (order.paymentStatus !== oldPaymentStatus) {
      orderChanges.push({
        field: 'paymentStatus',
        fieldNameVi: 'Trạng thái thanh toán',
        oldValue: oldPaymentStatus,
        newValue: order.paymentStatus,
      });
    }

    logActivity({
      req,
      action: 'STATUS_CHANGE',
      module: 'ORDER',
      targetType: 'Order',
      targetId: order._id,
      targetName: order.orderCode,
      description: `Cập nhật đơn hàng "${order.orderCode}": Trạng thái [${oldStatus} → ${order.status}], Thanh toán [${oldPaymentStatus} → ${order.paymentStatus}]${trimmedCancelReason ? ` (Lý do: ${trimmedCancelReason})` : ''}`,
      changes: orderChanges,
    });

    res.json({
      success: true,
      message:
        order.paymentStatus === 'refund_pending' && oldPaymentStatus !== 'refund_pending'
          ? 'Đã hủy đơn hàng và chuyển sang trạng thái Chờ hoàn tiền'
          : 'Cập nhật trạng thái đơn hàng thành công',
      data: { order },
    });

    // Gửi email yêu cầu khách cung cấp STK nhận hoàn tiền (không block response)
    if (shouldSendRefundPendingEmail) {
      await notifyCustomerRefundPending(order);
    }
  } catch (error) {
    console.error('Lỗi cập nhật trạng thái đơn hàng:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server, vui lòng thử lại sau',
    });
  }
};

// ============================================
// HELPER: HOÀN TỒN KHO & HOÀN LƯỢT VOUCHER KHI HỦY ĐƠN
// ============================================
const restoreOrderInventoryAndVoucher = async (order) => {
  for (const item of order.items || []) {
    if (!item.product) continue;
    const prodId = item.product._id || item.product;
    const product = await Product.findById(prodId);
    if (!product) continue;

    const hasVariants = product.variants && product.variants.length > 0;
    if (hasVariants && item.size && item.color) {
      const variant = product.variants.find(
        (v) => v.size === item.size && v.color === item.color
      );
      if (variant) {
        variant.stock += item.quantity;
      } else {
        product.stock += item.quantity;
      }
    } else {
      product.stock += item.quantity;
    }
    await product.save();
  }

  try {
    const usage = await PromotionUsage.findOne({ orderId: order._id, status: 'Used' });
    if (usage) {
      await Promotion.findByIdAndUpdate(usage.promotionId, {
        $inc: { usedCount: -1 },
      });
      usage.status = 'Restored';
      usage.restoredAt = new Date();
      await usage.save();
    }
  } catch (usageErr) {
    console.error('Lỗi hoàn lượt sử dụng voucher khi hủy đơn:', usageErr);
  }
};

// ============================================
// KHÁCH HÀNG TỰ HỦY ĐƠN (CHỈ KHI CHỜ XÁC NHẬN) - PUT /api/orders/:id/cancel
// ============================================
const cancelMyOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product', 'name image images');
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng',
      });
    }

    const ownerId = order.customer?.customerId?.toString();
    if (!ownerId || ownerId !== req.user.userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền hủy đơn hàng này',
      });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ có thể tự hủy khi đơn hàng đang ở trạng thái "Chờ xác nhận"',
      });
    }

    const oldStatus = order.status;
    const oldPaymentStatus = order.paymentStatus;
    const trimmedReason =
      String(req.body?.reason || '').trim().slice(0, 500) ||
      'Khách hàng chủ động hủy đơn trước khi xác nhận';

    await restoreOrderInventoryAndVoucher(order);

    order.status = 'cancelled';
    order.cancelReason = trimmedReason;
    order.cancelledBy = 'customer';
    order.cancelledAt = new Date();
    let shouldSendRefundPendingEmail = false;

    // Nếu khách đã thanh toán qua VNPay -> chuyển sang "Chờ hoàn tiền" để khách điền STK nhận lại tiền
    if (oldPaymentStatus === 'paid') {
      const existingRefund = order.refundDetails?.toObject?.() || order.refundDetails || {};
      order.paymentStatus = 'refund_pending';
      order.refundDetails = {
        ...existingRefund,
        amount: order.totalAmount || 0,
        reason: trimmedReason,
        requestedAt: existingRefund.requestedAt || new Date(),
      };
      shouldSendRefundPendingEmail = true;
    }

    await order.save();

    logActivity({
      req,
      action: 'STATUS_CHANGE',
      module: 'ORDER',
      targetType: 'Order',
      targetId: order._id,
      targetName: order.orderCode,
      description: `Khách hàng hủy đơn "${order.orderCode}": [${oldStatus} → cancelled], Thanh toán [${oldPaymentStatus} → ${order.paymentStatus}] (Lý do: ${trimmedReason})`,
      changes: [
        {
          field: 'status',
          fieldNameVi: 'Trạng thái đơn hàng',
          oldValue: oldStatus,
          newValue: 'cancelled',
        },
      ],
    });

    res.json({
      success: true,
      message:
        order.paymentStatus === 'refund_pending'
          ? 'Đã hủy đơn hàng. Vui lòng cung cấp tài khoản ngân hàng để shop hoàn tiền.'
          : 'Đã hủy đơn hàng thành công',
      data: { order },
    });

    if (shouldSendRefundPendingEmail) {
      await notifyCustomerRefundPending(order);
    }
  } catch (error) {
    console.error('Lỗi khách hàng hủy đơn:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server khi hủy đơn hàng, vui lòng thử lại sau',
    });
  }
};

const VNPAY_UNPAID_TIMEOUT_MINUTES = 15;
const VNPAY_UNPAID_TIMEOUT_MS = VNPAY_UNPAID_TIMEOUT_MINUTES * 60 * 1000;
let isAutoCancelRunning = false;

// ============================================
// TỰ ĐỘNG HỦY ĐƠN VNPAY CHƯA THANH TOÁN SAU 15 PHÚT
// ============================================
const cancelSingleExpiredVnpayOrder = async (orderId) => {
  const cutoffDate = new Date(Date.now() - VNPAY_UNPAID_TIMEOUT_MS);
  const cancelledOrder = await Order.findOneAndUpdate(
    {
      _id: orderId,
      status: 'pending',
      paymentMethod: { $in: ['vnpay', 'banking'] },
      paymentStatus: 'unpaid',
      createdAt: { $lte: cutoffDate },
    },
    {
      $set: {
        status: 'cancelled',
        cancelReason: `Hệ thống tự động hủy do quá thời hạn thanh toán VNPay (${VNPAY_UNPAID_TIMEOUT_MINUTES} phút)`,
        cancelledBy: 'system',
        cancelledAt: new Date(),
      },
    },
    { new: true }
  );

  if (!cancelledOrder) return null;

  await restoreOrderInventoryAndVoucher(cancelledOrder);

  logActivity({
    actor: {
      name: 'Hệ thống (Auto-Expiry)',
      email: 'system@mbbc.local',
      role: 'system',
    },
    action: 'STATUS_CHANGE',
    module: 'ORDER',
    targetType: 'Order',
    targetId: cancelledOrder._id,
    targetName: cancelledOrder.orderCode,
    description: `Hệ thống tự động hủy đơn VNPay chưa thanh toán quá ${VNPAY_UNPAID_TIMEOUT_MINUTES} phút "${cancelledOrder.orderCode}" và hoàn lại tồn kho / voucher`,
    changes: [
      {
        field: 'status',
        fieldNameVi: 'Trạng thái đơn hàng',
        oldValue: 'pending',
        newValue: 'cancelled',
      },
    ],
  });

  return cancelledOrder;
};

const cancelExpiredUnpaidVnpayOrders = async () => {
  if (isAutoCancelRunning) return { cancelledCount: 0 };
  isAutoCancelRunning = true;
  try {
    const cutoffDate = new Date(Date.now() - VNPAY_UNPAID_TIMEOUT_MS);
    const expiredCandidates = await Order.find(
      {
        status: 'pending',
        paymentMethod: { $in: ['vnpay', 'banking'] },
        paymentStatus: 'unpaid',
        createdAt: { $lte: cutoffDate },
      },
      '_id orderCode'
    ).lean();

    let cancelledCount = 0;
    for (const candidate of expiredCandidates) {
      try {
        const res = await cancelSingleExpiredVnpayOrder(candidate._id);
        if (res) {
          cancelledCount++;
          console.log(
            `[AUTO-CANCEL] Đã tự động hủy đơn VNPay quá hạn 15 phút: ${res.orderCode} & hoàn tồn kho`
          );
        }
      } catch (itemErr) {
        console.error(`[AUTO-CANCEL] Lỗi hủy đơn ${candidate.orderCode}:`, itemErr.message);
      }
    }

    return { cancelledCount };
  } catch (err) {
    console.error('[AUTO-CANCEL] Lỗi kiểm tra đơn VNPay quá hạn:', err.message);
    return { cancelledCount: 0 };
  } finally {
    isAutoCancelRunning = false;
  }
};

// ============================================
// CẬP NHẬT GHI CHÚ NỘI BỘ ADMIN - PUT /api/orders/:id/admin-note
// ============================================
const updateOrderAdminNote = async (req, res) => {
  try {
    const rawNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote : '';
    const cleanedNote = rawNote.trim();

    if (cleanedNote.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Ghi chú nội bộ tối đa 1000 ký tự',
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng',
      });
    }

    const oldNote = order.adminNote || '';
    order.adminNote = cleanedNote;
    order.adminNoteUpdatedAt = new Date();
    order.adminNoteUpdatedBy = req.user.fullName || 'Quản trị viên';
    await order.save();

    await order.populate('items.product', 'name image images variants stock');

    logActivity({
      req,
      action: 'UPDATE',
      module: 'ORDER',
      targetType: 'Order',
      targetId: order._id,
      targetName: order.orderCode,
      description: `Cập nhật ghi chú xử lý nội bộ cho đơn hàng "${order.orderCode}"`,
      changes: [
        {
          field: 'adminNote',
          fieldNameVi: 'Ghi chú xử lý nội bộ',
          oldValue: oldNote || '(Trống)',
          newValue: cleanedNote || '(Đã xóa ghi chú)',
        },
      ],
    });

    res.json({
      success: true,
      message: 'Đã lưu ghi chú xử lý nội bộ',
      data: { order },
    });
  } catch (error) {
    console.error('Lỗi cập nhật ghi chú nội bộ đơn hàng:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Mã ID đơn hàng không hợp lệ',
      });
    }
    res.status(500).json({
      success: false,
      message: 'Lỗi server, vui lòng thử lại sau',
    });
  }
};

// ============================================
// XÓA ĐƠN HÀNG - DELETE /api/orders/:id
// ============================================
const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng',
      });
    }

    // Chỉ cho phép xóa đơn hàng đã bị hủy
    if (order.status !== 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ có thể xóa đơn hàng có trạng thái "Đã hủy"',
      });
    }

    // Chặn xóa đơn hàng đang chờ hoàn tiền cho khách
    if (order.paymentStatus === 'refund_pending') {
      return res.status(400).json({
        success: false,
        message: 'Không thể xóa đơn hàng đang chờ hoàn tiền cho khách hàng',
      });
    }

    await Order.findByIdAndDelete(req.params.id);

    logActivity({
      req,
      action: 'DELETE',
      module: 'ORDER',
      targetType: 'Order',
      targetId: order._id,
      targetName: order.orderCode,
      description: `Xóa vĩnh viễn đơn hàng đã hủy "${order.orderCode}" của khách hàng ${order.customer?.fullName || ''}`,
      metadata: {
        orderCode: order.orderCode,
        totalAmount: order.totalAmount,
      },
    });

    res.json({
      success: true,
      message: 'Xóa đơn hàng thành công',
    });
  } catch (error) {
    console.error('Lỗi xóa đơn hàng:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server, vui lòng thử lại sau',
    });
  }
};

module.exports = {
  getOrders,
  getMyOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  updateOrderAdminNote,
  cancelMyOrder,
  deleteOrder,
  VNPAY_UNPAID_TIMEOUT_MINUTES,
  cancelSingleExpiredVnpayOrder,
  cancelExpiredUnpaidVnpayOrders,
};
