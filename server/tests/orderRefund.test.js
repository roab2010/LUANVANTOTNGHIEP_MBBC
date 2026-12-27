const test = require('node:test');
const assert = require('node:assert/strict');

const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const PromotionUsage = require('../models/PromotionUsage');
const activityLogService = require('../services/activityLogService');
const emailService = require('../services/emailService');

// Stub non-DB side effects before requiring controllers
activityLogService.logActivity = () => {};
emailService.sendOrderCancelledRefundPendingEmail = async () => ({ success: true });
emailService.sendRefundCompletedEmail = async () => ({ success: true });

const {
  submitRefundBankInfo,
  confirmManualRefund,
} = require('../controllers/orderRefundController');
const {
  updateOrderStatus,
  deleteOrder,
} = require('../controllers/orderController');

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

const createMockOrder = (overrides = {}) => ({
  _id: 'ord_1',
  orderCode: 'DH-47316237',
  status: 'cancelled',
  paymentMethod: 'vnpay',
  paymentStatus: 'refund_pending',
  totalAmount: 975900,
  customer: {
    customerId: 'user_1',
    fullName: 'Nguyen Kim Chi',
    phone: '0868052189',
  },
  items: [],
  refundDetails: {
    amount: 975900,
    reason: 'Hết hàng',
    bankInfo: {},
  },
  saved: false,
  async save() {
    this.saved = true;
    return this;
  },
  ...overrides,
});

const stubOrderFindById = (order) => {
  Order.findById = () => ({
    populate: async () => order,
    then: (resolve) => resolve(order),
  });
};

User.findById = () => ({ select: async () => null });
Product.findById = async () => null;
PromotionUsage.findOne = async () => null;

test('updateOrderStatus transitions paid order to refund_pending when cancelled', async () => {
  const mockOrder = createMockOrder({
    status: 'pending',
    paymentStatus: 'paid',
    refundDetails: {},
  });
  stubOrderFindById(mockOrder);

  const req = {
    params: { id: 'ord_1' },
    user: { userId: 'admin_1', role: 'admin' },
    body: { status: 'cancelled', cancelReason: 'Hết size M' },
  };
  const res = createMockRes();

  await updateOrderStatus(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(mockOrder.status, 'cancelled');
  assert.equal(mockOrder.paymentStatus, 'refund_pending');
  assert.equal(mockOrder.refundDetails.amount, 975900);
  assert.equal(mockOrder.refundDetails.reason, 'Hết size M');
});

test('updateOrderStatus blocks restoring an already refunded order', async () => {
  const mockOrder = createMockOrder({
    status: 'cancelled',
    paymentStatus: 'refunded',
  });
  stubOrderFindById(mockOrder);

  const req = {
    params: { id: 'ord_1' },
    user: { userId: 'admin_1', role: 'admin' },
    body: { status: 'processing' },
  };
  const res = createMockRes();

  await updateOrderStatus(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

test('deleteOrder blocks deleting a refund_pending order', async () => {
  const mockOrder = createMockOrder({
    status: 'cancelled',
    paymentStatus: 'refund_pending',
  });
  Order.findById = async () => mockOrder;

  const req = {
    params: { id: 'ord_1' },
    user: { userId: 'admin_1', role: 'admin' },
  };
  const res = createMockRes();

  await deleteOrder(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

test('submitRefundBankInfo blocks another customer from editing bank info', async () => {
  const mockOrder = createMockOrder();
  stubOrderFindById(mockOrder);

  const req = {
    params: { id: 'ord_1' },
    user: { userId: 'other_user', role: 'customer' },
    body: { bankCode: 'VCB', bankName: 'Vietcombank', accountNumber: '0123456789', accountHolder: 'NGUYEN KIM CHI' },
  };
  const res = createMockRes();

  await submitRefundBankInfo(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.success, false);
});

test('submitRefundBankInfo saves customer bank info and rejects invalid account number', async () => {
  const mockOrder = createMockOrder();
  stubOrderFindById(mockOrder);

  const badReq = {
    params: { id: 'ord_1' },
    user: { userId: 'user_1', role: 'customer' },
    body: { bankCode: 'VCB', bankName: 'Vietcombank', accountNumber: '12', accountHolder: 'NGUYEN KIM CHI' },
  };
  const badRes = createMockRes();
  await submitRefundBankInfo(badReq, badRes);
  assert.equal(badRes.statusCode, 400);

  const goodReq = {
    params: { id: 'ord_1' },
    user: { userId: 'user_1', role: 'customer' },
    body: { bankCode: 'VCB', bankName: 'Vietcombank', accountNumber: '0123 456 789', accountHolder: 'nguyen kim chi' },
  };
  const goodRes = createMockRes();
  await submitRefundBankInfo(goodReq, goodRes);

  assert.equal(goodRes.statusCode, 200);
  assert.equal(mockOrder.refundDetails.bankInfo.accountNumber, '0123456789');
  assert.equal(mockOrder.refundDetails.bankInfo.accountHolder, 'NGUYEN KIM CHI');
  assert.equal(mockOrder.refundDetails.bankInfo.submittedBy, 'customer');
});

test('confirmManualRefund requires bankInfo and transactionRef, then marks refunded', async () => {
  const noBankOrder = createMockOrder();
  stubOrderFindById(noBankOrder);

  const resNoBank = createMockRes();
  await confirmManualRefund(
    {
      params: { id: 'ord_1' },
      user: { userId: 'admin_1', role: 'admin' },
      body: { transactionRef: 'FT263520001' },
    },
    resNoBank
  );
  assert.equal(resNoBank.statusCode, 400);

  const readyOrder = createMockOrder({
    refundDetails: {
      amount: 975900,
      bankInfo: {
        bankCode: 'VCB',
        bankName: 'Vietcombank',
        accountNumber: '0123456789',
        accountHolder: 'NGUYEN KIM CHI',
      },
    },
  });
  stubOrderFindById(readyOrder);

  const resOk = createMockRes();
  await confirmManualRefund(
    {
      params: { id: 'ord_1' },
      user: { userId: 'admin_1', role: 'admin' },
      body: { transactionRef: 'FT263520001', note: 'Đã CK VCB' },
    },
    resOk
  );

  assert.equal(resOk.statusCode, 200);
  assert.equal(readyOrder.paymentStatus, 'refunded');
  assert.equal(readyOrder.refundDetails.transactionRef, 'FT263520001');
  assert.equal(readyOrder.refundDetails.refundedBy, 'admin_1');
  assert.ok(readyOrder.refundDetails.refundedAt instanceof Date);
});
