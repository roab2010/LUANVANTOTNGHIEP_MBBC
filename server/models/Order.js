const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  image: {
    type: String,
    default: '',
    trim: true,
  },
  // Size và màu tại thời điểm mua (có thể rỗng cho đơn hàng cũ / sản phẩm chưa có biến thể)
  size: {
    type: String,
    default: '',
    trim: true,
  },
  color: {
    type: String,
    default: '',
    trim: true,
  },
  category: {
    type: String,
    default: '',
    trim: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  total: {
    type: Number,
    required: true,
    min: 0,
  },
});

const orderSchema = new mongoose.Schema(
  {
    orderCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      fullName: {
        type: String,
        required: [true, 'Vui lòng cung cấp tên khách hàng'],
        trim: true,
      },
      phone: {
        type: String,
        required: [true, 'Vui lòng cung cấp số điện thoại'],
        trim: true,
      },
      address: {
        type: String,
        default: '',
        trim: true,
      },
      streetAddress: {
        type: String,
        default: '',
        trim: true,
      },
      province: {
        type: String,
        default: '',
        trim: true,
      },
      provinceId: {
        type: Number,
      },
      district: {
        type: String,
        default: '',
        trim: true,
      },
      districtId: {
        type: Number,
      },
      ward: {
        type: String,
        default: '',
        trim: true,
      },
      wardCode: {
        type: String,
        default: '',
        trim: true,
      },
    },
    items: [orderItemSchema],
    subtotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    promotion: {
      promotionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Promotion',
        default: null,
      },
      name: {
        type: String,
        default: '',
        trim: true,
      },
      code: {
        type: String,
        default: '',
        trim: true,
      },
      type: {
        type: String,
        default: '',
      },
      scope: {
        type: String,
        default: '',
      },
      discountType: {
        type: String,
        default: '',
      },
      discountValue: {
        type: Number,
        default: 0,
      },
      discountAmount: {
        type: Number,
        default: 0,
      },
    },
    shippingFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['cod', 'banking', 'vnpay'],
      default: 'cod',
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'refund_pending', 'refunded'],
      default: 'unpaid',
    },
    paymentDetails: {
      provider: { type: String, default: '', trim: true },
      txnRef: { type: String, default: '', trim: true },
      transactionNo: { type: String, default: '', trim: true },
      bankCode: { type: String, default: '', trim: true },
      cardType: { type: String, default: '', trim: true },
      payDate: { type: String, default: '', trim: true },
      responseCode: { type: String, default: '', trim: true },
      paidAt: { type: Date, default: null },
    },
    refundDetails: {
      amount: { type: Number, default: 0, min: 0 },
      reason: { type: String, default: '', trim: true },
      bankInfo: {
        bankCode: { type: String, default: '', trim: true },
        bankName: { type: String, default: '', trim: true },
        accountNumber: { type: String, default: '', trim: true },
        accountHolder: { type: String, default: '', trim: true },
        submittedBy: { type: String, enum: ['', 'customer', 'admin'], default: '' },
        submittedAt: { type: Date, default: null },
      },
      transactionRef: { type: String, default: '', trim: true },
      note: { type: String, default: '', trim: true },
      requestedAt: { type: Date, default: null },
      refundedAt: { type: Date, default: null },
      refundedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'shipping', 'delivered', 'cancelled'],
      default: 'pending',
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    cancelReason: {
      type: String,
      default: '',
      trim: true,
    },
    cancelledBy: {
      type: String,
      enum: ['', 'customer', 'admin', 'system'],
      default: '',
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    adminNote: {
      type: String,
      default: '',
      trim: true,
    },
    adminNoteUpdatedAt: {
      type: Date,
      default: null,
    },
    adminNoteUpdatedBy: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index tìm kiếm theo mã đơn và thông tin khách hàng
orderSchema.index({ orderCode: 'text', 'customer.fullName': 'text', 'customer.phone': 'text' });

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
