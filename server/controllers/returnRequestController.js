const ReturnRequest = require('../models/ReturnRequest');
const Order = require('../models/Order');
const Product = require('../models/Product');
const StockHistory = require('../models/StockHistory');
const { uploadToCloudinary } = require('../config/cloudinary');
const { logActivity } = require('../services/activityLogService');
const { buildDateMatchFilter } = require('../utils/dateRangeHelper');
const { sendReturnStatusEmail } = require('../services/emailService');

const RETURN_WINDOW_DAYS = 7;
const RETURN_WINDOW_MS = RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;

const getOrderDeliveredDate = (order) =>
  new Date(order?.deliveredAt || order?.updatedAt || order?.createdAt || Date.now());

const isWithinReturnWindow = (order) => {
  const deliveredDate = getOrderDeliveredDate(order);
  return Date.now() - deliveredDate.getTime() <= RETURN_WINDOW_MS;
};

// ============================================
// HELPER SINH MÃ PHIẾU ĐỔI TRẢ
// Format: DT-YYMMDD-XXXX (Ví dụ: DT-261126-7842)
// ============================================
const generateReturnCode = () => {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const random = Math.floor(1000 + Math.random() * 9000);
  return `DT-${year}${month}${day}-${random}`;
};

// ============================================
// 1. KIỂM TRA ĐIỀU KIỆN ĐỔI TRẢ CỦA ĐƠN HÀNG
// GET /api/returns/order-eligibility/:orderId
// ============================================
const checkOrderReturnEligibility = async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.userId;

    const order = await Order.findById(orderId).populate('items.product', 'name images image stock variants');
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thông tin đơn hàng',
      });
    }

    // Xác thực quyền sở hữu đơn hàng
    const orderCustomerId = order.customer?.customerId ? order.customer.customerId.toString() : '';
    if (orderCustomerId !== userId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền truy cập đơn hàng này',
      });
    }

    // Đơn hàng phải ở trạng thái Giao thành công (delivered)
    if (order.status !== 'delivered') {
      return res.json({
        success: true,
        data: {
          eligible: false,
          reason: 'Chỉ đơn hàng đã giao thành công mới có thể gửi yêu cầu đổi trả.',
        },
      });
    }

    // Kiểm tra thời hạn 7 ngày kể từ ngày giao hàng thành công
    if (!isWithinReturnWindow(order)) {
      return res.json({
        success: true,
        data: {
          eligible: false,
          reason: `Đơn hàng đã quá thời hạn ${RETURN_WINDOW_DAYS} ngày kể từ ngày giao hàng thành công nên không thể gửi yêu cầu trả hàng.`,
        },
      });
    }

    // Kiểm tra xem đơn hàng đã có yêu cầu đổi trả nào đang hoạt động chưa
    const activeReturn = await ReturnRequest.findOne({
      orderId: order._id,
      status: { $in: ['PENDING', 'APPROVED', 'PROCESSING', 'COMPLETED'] },
    });

    if (activeReturn) {
      return res.json({
        success: true,
        data: {
          eligible: false,
          reason: `Đơn hàng này đã có phiếu yêu cầu đổi/trả (${activeReturn.returnCode}) với trạng thái ${activeReturn.status}.`,
          existingReturn: activeReturn,
        },
      });
    }

    return res.json({
      success: true,
      data: {
        eligible: true,
        order: {
          _id: order._id,
          orderCode: order.orderCode,
          deliveredAt: getOrderDeliveredDate(order),
          items: order.items,
          customer: order.customer,
          totalAmount: order.totalAmount,
        },
      },
    });
  } catch (error) {
    console.error('Lỗi kiểm tra điều kiện đổi trả:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi kiểm tra điều kiện đổi trả',
    });
  }
};

// ============================================
// 2. TẠO YÊU CẦU ĐỔI TRẢ MỚI
// POST /api/returns
// ============================================
const createReturnRequest = async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      orderId,
      requestType: rawRequestType = 'RETURN',
      reason = 'DEFECTIVE',
      reasonDetail,
    } = req.body;

    if (rawRequestType === 'EXCHANGE') {
      return res.status(400).json({
        success: false,
        message: 'Hệ thống chỉ hỗ trợ Trả hàng & Hoàn tiền. Nếu muốn đổi size hoặc màu, quý khách vui lòng trả hàng/hoàn tiền rồi đặt đơn hàng mới.',
      });
    }

    const requestType = 'RETURN';

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp mã đơn hàng',
      });
    }

    if (!reasonDetail || reasonDetail.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập mô tả chi tiết lý do (tối thiểu 5 ký tự)',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng cần đổi trả',
      });
    }

    const orderCustomerId = order.customer?.customerId ? order.customer.customerId.toString() : '';
    if (orderCustomerId !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không thể tạo yêu cầu đổi trả cho đơn hàng của người khác',
      });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ có thể yêu cầu trả hàng cho đơn hàng đã giao thành công',
      });
    }

    if (!isWithinReturnWindow(order)) {
      return res.status(400).json({
        success: false,
        message: `Đơn hàng đã quá thời hạn ${RETURN_WINDOW_DAYS} ngày kể từ ngày giao hàng thành công nên không thể gửi yêu cầu trả hàng.`,
      });
    }

    // Chặn trùng yêu cầu đang xử lý
    const activeReturn = await ReturnRequest.findOne({
      orderId: order._id,
      status: { $in: ['PENDING', 'APPROVED', 'PROCESSING'] },
    });
    if (activeReturn) {
      return res.status(400).json({
        success: false,
        message: `Đơn hàng này đang có yêu cầu đổi trả (${activeReturn.returnCode}) đang chờ xử lý.`,
      });
    }

    // Parse items
    let parsedItems = [];
    try {
      parsedItems = typeof req.body.items === 'string' ? JSON.parse(req.body.items) : req.body.items;
    } catch (e) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu danh sách sản phẩm không hợp lệ',
      });
    }

    if (!Array.isArray(parsedItems) || parsedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn ít nhất 1 sản phẩm cần đổi/trả',
      });
    }

    // Parse bankInfo nếu là Trả hàng hoàn tiền
    let bankInfo = { bankName: '', accountNumber: '', accountHolder: '' };
    if (requestType === 'RETURN') {
      try {
        const b = typeof req.body.bankInfo === 'string' ? JSON.parse(req.body.bankInfo) : req.body.bankInfo;
        if (b) {
          bankInfo = {
            bankName: (b.bankName || '').trim(),
            accountNumber: (b.accountNumber || '').trim(),
            accountHolder: (b.accountHolder || '').trim().toUpperCase(),
          };
        }
      } catch (e) {
        // bỏ qua
      }

      if (!bankInfo.bankName || !bankInfo.accountNumber || !bankInfo.accountHolder) {
        return res.status(400).json({
          success: false,
          message: 'Vui lòng điền đầy đủ thông tin tài khoản ngân hàng để nhận tiền hoàn (Tên ngân hàng, Số tài khoản, Chủ tài khoản)',
        });
      }
    }

    // Parse customerContact
    let customerContact = {
      fullName: order.customer?.fullName || '',
      phone: order.customer?.phone || '',
      address: order.customer?.address || '',
    };
    if (req.body.customerContact) {
      try {
        const c = typeof req.body.customerContact === 'string' ? JSON.parse(req.body.customerContact) : req.body.customerContact;
        if (c) {
          customerContact.fullName = c.fullName?.trim() || customerContact.fullName;
          customerContact.phone = c.phone?.trim() || customerContact.phone;
          customerContact.address = c.address?.trim() || customerContact.address;
        }
      } catch (e) {
        // bỏ qua
      }
    }

    // Tính toán refundAmount chuẩn theo tiền hàng thực trả sau voucher (không hoàn lố tiền giảm giá & không hoàn ship)
    let returnedSubtotal = 0;
    const finalItems = [];

    for (const it of parsedItems) {
      const targetProdId = (it.productId || it.product?._id || it.product)?.toString();
      const originalItem =
        order.items.find(
          (oi) =>
            oi.product?.toString() === targetProdId &&
            (!it.size || oi.size === it.size) &&
            (!it.color || oi.color === it.color)
        ) ||
        order.items.find((oi) => oi.product?.toString() === targetProdId);

      const qty = Number(it.quantity) || 1;
      const unitPrice = originalItem ? originalItem.price : Number(it.price) || 0;
      const itemTotal = unitPrice * qty;
      returnedSubtotal += itemTotal;

      finalItems.push({
        product: originalItem?.product || it.productId || it.product,
        name: originalItem?.name || it.name || 'Sản phẩm',
        image: it.image || originalItem?.image || '',
        size: it.size || originalItem?.size || '',
        color: it.color || originalItem?.color || '',
        price: unitPrice,
        quantity: qty,
        exchangeSize: '',
        exchangeColor: '',
        itemReason: it.itemReason || '',
      });
    }

    const orderSubtotal =
      order.subtotal > 0
        ? order.subtotal
        : order.items.reduce((sum, oi) => sum + (oi.price || 0) * (oi.quantity || 1), 0);
    const orderDiscount = order.discountAmount || order.promotion?.discountAmount || 0;
    const orderShippingFee = order.shippingFee || 0;

    let calculatedRefundAmount = returnedSubtotal;
    if (orderSubtotal > 0) {
      const ratio = Math.min(1, returnedSubtotal / orderSubtotal);
      const allocatedDiscount = Math.round(orderDiscount * ratio);
      const allocatedShipping = ratio >= 1 ? orderShippingFee : Math.round(orderShippingFee * ratio);
      calculatedRefundAmount = Math.max(0, returnedSubtotal - allocatedDiscount + allocatedShipping);
      if (order.totalAmount > 0 && ratio >= 1) {
        calculatedRefundAmount = order.totalAmount;
      }
    }

    // Xử lý hình ảnh minh chứng
    const uploadedImages = [];
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      for (const file of req.files.slice(0, 5)) {
        try {
          const uploadResult = await uploadToCloudinary(file.buffer, 'sellstock/returns');
          if (uploadResult && uploadResult.secure_url) {
            uploadedImages.push(uploadResult.secure_url);
          }
        } catch (uploadErr) {
          console.warn('Lỗi tải ảnh lên Cloudinary (sử dụng base64 fallback):', uploadErr.message);
          const base64Str = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
          uploadedImages.push(base64Str);
        }
      }
    } else if (req.body.images) {
      try {
        const parsed = typeof req.body.images === 'string' ? JSON.parse(req.body.images) : req.body.images;
        if (Array.isArray(parsed)) {
          uploadedImages.push(...parsed.slice(0, 5));
        }
      } catch (e) {
        // bỏ qua
      }
    }

    // Tạo mã phiếu đổi trả duy nhất
    let returnCode = generateReturnCode();
    let isCodeExists = await ReturnRequest.findOne({ returnCode });
    while (isCodeExists) {
      returnCode = generateReturnCode();
      isCodeExists = await ReturnRequest.findOne({ returnCode });
    }

    const returnRequest = new ReturnRequest({
      returnCode,
      orderId: order._id,
      userId,
      requestType,
      items: finalItems,
      reason,
      reasonDetail: reasonDetail.trim(),
      images: uploadedImages,
      bankInfo,
      customerContact,
      refundAmount: calculatedRefundAmount,
      status: 'PENDING',
    });

    await returnRequest.save();

    return res.status(201).json({
      success: true,
      message: 'Gửi yêu cầu đổi trả thành công. MBBC Store sẽ liên hệ kiểm tra và xử lý trong thời gian sớm nhất!',
      data: returnRequest,
    });
  } catch (error) {
    console.error('Lỗi tạo yêu cầu đổi trả:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi gửi yêu cầu đổi trả',
      error: error.message,
    });
  }
};

// ============================================
// 3. LẤY DANH SÁCH YÊU CẦU ĐỔI TRẢ CỦA TÔI
// GET /api/returns/my-returns
// ============================================
const getMyReturnRequests = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10, status } = req.query;

    const filter = { userId };
    if (status && ['PENDING', 'APPROVED', 'PROCESSING', 'COMPLETED', 'REJECTED', 'CANCELLED'].includes(status)) {
      filter.status = status;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const skip = (pageNum - 1) * limitNum;

    const [returns, total] = await Promise.all([
      ReturnRequest.find(filter)
        .populate('orderId', 'orderCode status createdAt totalAmount items')
        .populate('items.product', 'name images image')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      ReturnRequest.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: {
        returns,
        total,
        page: pageNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    console.error('Lỗi lấy danh sách yêu cầu đổi trả của tôi:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể tải danh sách yêu cầu đổi trả',
    });
  }
};

// ============================================
// 4. LẤY CHI TIẾT 1 YÊU CẦU ĐỔI TRẢ
// GET /api/returns/:id
// ============================================
const getReturnRequestById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const returnRequest = await ReturnRequest.findById(id)
      .populate('orderId', 'orderCode status createdAt totalAmount shippingFee items customer')
      .populate('items.product', 'name images image price');

    if (!returnRequest) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy yêu cầu đổi trả',
      });
    }

    // Quyền truy cập: Chỉ khách hàng sở hữu hoặc Admin
    if (returnRequest.userId.toString() !== userId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xem yêu cầu đổi trả này',
      });
    }

    return res.json({
      success: true,
      data: returnRequest,
    });
  } catch (error) {
    console.error('Lỗi lấy chi tiết yêu cầu đổi trả:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể tải chi tiết yêu cầu đổi trả',
    });
  }
};

// ============================================
// 5. KHÁCH HÀNG HỦY YÊU CẦU ĐỔI TRẢ
// PATCH /api/returns/:id/cancel
// ============================================
const cancelMyReturnRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const returnRequest = await ReturnRequest.findById(id);
    if (!returnRequest) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy yêu cầu đổi trả',
      });
    }

    if (returnRequest.userId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền thao tác trên yêu cầu này',
      });
    }

    if (returnRequest.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ có thể hủy yêu cầu khi đang ở trạng thái Chờ duyệt (PENDING)',
      });
    }

    returnRequest.status = 'CANCELLED';
    await returnRequest.save();

    return res.json({
      success: true,
      message: 'Đã hủy yêu cầu đổi trả thành công',
      data: returnRequest,
    });
  } catch (error) {
    console.error('Lỗi hủy yêu cầu đổi trả:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi hủy yêu cầu đổi trả',
    });
  }
};

// ============================================
// 6. ADMIN: LẤY DANH SÁCH TOÀN BỘ YÊU CẦU ĐỔI TRẢ
// GET /api/returns/admin
// ============================================
const getAdminReturnRequests = async (req, res) => {
  try {
    const { search, status, requestType, page = 1, limit = 10 } = req.query;

    const filter = {};
    if (status && ['PENDING', 'APPROVED', 'PROCESSING', 'COMPLETED', 'REJECTED', 'CANCELLED'].includes(status)) {
      filter.status = status;
    }
    if (requestType && ['EXCHANGE', 'RETURN'].includes(requestType)) {
      filter.requestType = requestType;
    }
    if (search && search.trim()) {
      const kw = search.trim();
      filter.$or = [
        { returnCode: { $regex: kw, $options: 'i' } },
        { 'customerContact.fullName': { $regex: kw, $options: 'i' } },
        { 'customerContact.phone': { $regex: kw, $options: 'i' } },
      ];
    }

    const dateFilter = buildDateMatchFilter(req.query, 'createdAt');
    if (dateFilter.createdAt) {
      filter.createdAt = dateFilter.createdAt;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const skip = (pageNum - 1) * limitNum;

    const aggregatePipeline = [];
    if (dateFilter.createdAt) {
      aggregatePipeline.push({ $match: { createdAt: dateFilter.createdAt } });
    }
    aggregatePipeline.push({ $group: { _id: '$status', count: { $sum: 1 } } });

    const [returns, total, statusCounts] = await Promise.all([
      ReturnRequest.find(filter)
        .populate('orderId', 'orderCode status createdAt totalAmount shippingFee')
        .populate('userId', 'fullName email phone')
        .populate('processedBy', 'fullName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      ReturnRequest.countDocuments(filter),
      ReturnRequest.aggregate(aggregatePipeline),
    ]);

    const counts = {
      total: 0,
      PENDING: 0,
      APPROVED: 0,
      PROCESSING: 0,
      COMPLETED: 0,
      REJECTED: 0,
      CANCELLED: 0,
    };
    statusCounts.forEach((sc) => {
      if (sc._id in counts) counts[sc._id] = sc.count;
      counts.total += sc.count;
    });

    return res.json({
      success: true,
      data: {
        returns,
        counts,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  } catch (error) {
    console.error('Lỗi Admin lấy danh sách đổi trả:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi tải danh sách yêu cầu đổi trả',
    });
  }
};

// ============================================
// 7. ADMIN: XÁC NHẬN / CẬP NHẬT TRẠNG THÁI ĐỔI TRẢ
// PATCH /api/returns/admin/:id/status
// ============================================
const STATUS_LABELS_VI = {
  PENDING: 'Chờ tiếp nhận',
  APPROVED: 'Đã duyệt (Đồng ý đổi/trả)',
  PROCESSING: 'Đang kiểm tra tại kho',
  COMPLETED: 'Đã hoàn tất',
  REJECTED: 'Từ chối',
  CANCELLED: 'Khách đã hủy',
};

// Quy trình 1 chiều nghiêm ngặt cho Đổi / Trả hàng:
// PENDING -> APPROVED | REJECTED
// APPROVED -> PROCESSING (bắt buộc nhận hàng về kho kiểm tra trước khi hoàn tất)
// PROCESSING -> COMPLETED | REJECTED
// COMPLETED / REJECTED / CANCELLED -> trạng thái kết thúc, không thể chuyển ngược
const ALLOWED_RETURN_TRANSITIONS = {
  PENDING: ['APPROVED', 'REJECTED'],
  APPROVED: ['PROCESSING'],
  PROCESSING: ['COMPLETED', 'REJECTED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

const updateReturnRequestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNote, rejectReason, refundTransactionCode, restockItems } = req.body;

    const validStatuses = ['PENDING', 'APPROVED', 'PROCESSING', 'COMPLETED', 'REJECTED'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái cập nhật không hợp lệ',
      });
    }

    const returnRequest = await ReturnRequest.findById(id);
    if (!returnRequest) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy yêu cầu đổi trả',
      });
    }

    if (returnRequest.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: 'Yêu cầu này đã được khách hàng hủy trước đó, không thể cập nhật',
      });
    }

    const oldStatus = returnRequest.status;

    if (status === oldStatus) {
      if (['COMPLETED', 'REJECTED', 'CANCELLED'].includes(oldStatus)) {
        return res.status(400).json({
          success: false,
          message: `Phiếu đổi/trả đã ở trạng thái kết thúc "${STATUS_LABELS_VI[oldStatus] || oldStatus}", không thể chỉnh sửa`,
        });
      }
    } else {
      const allowedNext = ALLOWED_RETURN_TRANSITIONS[oldStatus] || [];
      if (!allowedNext.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Không thể chuyển trạng thái phiếu từ "${STATUS_LABELS_VI[oldStatus] || oldStatus}" sang "${STATUS_LABELS_VI[status] || status}" theo quy trình 1 chiều`,
        });
      }
    }

    if (status === 'REJECTED' && (!rejectReason || rejectReason.trim().length < 3)) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập lý do từ chối (tối thiểu 3 ký tự) để thông báo cho khách hàng',
      });
    }

    const trimmedTxCode = String(refundTransactionCode || '').trim();
    if (status === 'COMPLETED' && returnRequest.requestType === 'RETURN' && trimmedTxCode.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập mã giao dịch chuyển khoản hoàn tiền cho khách (tối thiểu 3 ký tự) trước khi hoàn tất',
      });
    }

    returnRequest.status = status;
    if (adminNote !== undefined) {
      returnRequest.adminNote = adminNote.trim();
    }
    if (status === 'REJECTED') {
      returnRequest.rejectReason = rejectReason.trim();
    } else if (rejectReason !== undefined) {
      returnRequest.rejectReason = rejectReason.trim();
    }
    if (status === 'COMPLETED' && returnRequest.requestType === 'RETURN' && trimmedTxCode) {
      returnRequest.refundTransactionCode = trimmedTxCode;
      returnRequest.refundedAt = new Date();
    }

    // Hoàn trả tồn kho khi hoàn tất trả hàng (nếu hàng còn đạt điều kiện bán lại)
    // Ghi chú: Không hoàn lại lượt dùng voucher vì đơn hàng đã giao thành công trước khi trả
    const shouldRestock =
      typeof restockItems === 'boolean'
        ? restockItems
        : !['DEFECTIVE', 'DAMAGED_SHIPPING'].includes(returnRequest.reason);

    let restockApplied = false;
    if (status === 'COMPLETED' && shouldRestock && !returnRequest.restocked) {
      for (const item of returnRequest.items) {
        if (!item.product) continue;
        const product = await Product.findById(item.product);
        if (!product) continue;

        const stockBefore = product.stock || 0;
        const hasVariants = product.variants && product.variants.length > 0;
        let matchedVariant = null;

        if (hasVariants) {
          matchedVariant = product.variants.find(
            (v) =>
              (!item.size || v.size === item.size) &&
              (!item.color || v.color === item.color)
          );
          if (matchedVariant) {
            matchedVariant.stock += item.quantity || 1;
          } else {
            product.stock += item.quantity || 1;
          }
        } else {
          product.stock += item.quantity || 1;
        }

        await product.save();

        await StockHistory.create({
          product: product._id,
          variantSize: matchedVariant?.size || item.size || '',
          variantColor: matchedVariant?.color || item.color || '',
          type: 'import',
          quantity: item.quantity || 1,
          stockBefore,
          stockAfter: product.stock,
          unitPrice: product.costPrice || 0,
          reason: 'Hoàn trả từ khách hàng',
          note: `Hoàn nhập kho từ phiếu trả hàng ${returnRequest.returnCode}`,
          performer: req.user.userId,
        });
      }

      returnRequest.restocked = true;
      returnRequest.restockedAt = new Date();
      restockApplied = true;
    }

    returnRequest.processedBy = req.user.userId;
    returnRequest.processedAt = new Date();

    await returnRequest.save();

    // Ghi nhật ký hoạt động Admin
    logActivity({
      req,
      action: 'STATUS_CHANGE',
      module: 'ORDER',
      targetType: 'ReturnRequest',
      targetId: returnRequest._id,
      targetName: returnRequest.returnCode,
      description: `Cập nhật phiếu trả hàng ${returnRequest.returnCode}: ${STATUS_LABELS_VI[oldStatus] || oldStatus} → ${STATUS_LABELS_VI[status] || status}${status === 'COMPLETED' ? (restockApplied ? ' (Đã hoàn nhập tồn kho)' : ' (Không nhập lại kho bán)') : ''}`,
      changes: [
        {
          field: 'status',
          fieldNameVi: 'Trạng thái đổi/trả',
          oldValue: oldStatus,
          newValue: status,
        },
      ],
    });

    const populated = await ReturnRequest.findById(returnRequest._id)
      .populate('orderId', 'orderCode status createdAt totalAmount shippingFee')
      .populate('userId', 'fullName email phone')
      .populate('processedBy', 'fullName');

    res.json({
      success: true,
      message: `Đã cập nhật trạng thái phiếu ${returnRequest.returnCode} thành "${STATUS_LABELS_VI[status]}"`,
      data: populated,
    });

    // Gửi email thông báo trạng thái Đổi / Trả hàng tới khách (không block response)
    if (status !== oldStatus && ['APPROVED', 'PROCESSING', 'COMPLETED', 'REJECTED'].includes(status)) {
      const customerEmail = populated?.userId?.email;
      if (customerEmail) {
        await sendReturnStatusEmail({
          toEmail: customerEmail,
          fullName: populated.customerContact?.fullName || populated.userId?.fullName,
          returnCode: populated.returnCode,
          orderCode: populated.orderId?.orderCode || '',
          requestType: populated.requestType,
          status,
          adminNote: populated.adminNote,
          rejectReason: populated.rejectReason,
          refundAmount: populated.refundAmount,
          bankInfo: populated.bankInfo,
          refundTransactionCode: populated.refundTransactionCode,
        });
      }
    }
  } catch (error) {
    console.error('Lỗi Admin cập nhật trạng thái đổi trả:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi cập nhật yêu cầu đổi trả',
    });
  }
};

module.exports = {
  checkOrderReturnEligibility,
  createReturnRequest,
  getMyReturnRequests,
  getReturnRequestById,
  cancelMyReturnRequest,
  getAdminReturnRequests,
  updateReturnRequestStatus,
};
