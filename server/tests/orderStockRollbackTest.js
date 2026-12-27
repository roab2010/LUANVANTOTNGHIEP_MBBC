const assert = require('assert');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const ghnService = require('../services/ghnService');
const promotionEngine = require('../services/promotionEngine');

// Lưu hàm gốc và mock evaluateBestPromotion trước khi require orderController
const origEvalPromo = promotionEngine.evaluateBestPromotion;
let promoMockImpl = async () => ({ discountAmount: 0, appliedPromotion: null });
promotionEngine.evaluateBestPromotion = (...args) => promoMockImpl(...args);

const orderController = require('../controllers/orderController');

/**
 * Tạo kho giả lập trong bộ nhớ hỗ trợ Product.findById & Product.updateOne ($elemMatch, $gte, $inc)
 */
function createMockStore(initialProducts = []) {
  const store = new Map();
  for (const prod of initialProducts) {
    store.set(String(prod._id).toLowerCase(), {
      unit: 'cái',
      category: 'ÁO',
      status: 'active',
      image: '',
      images: [],
      variants: [],
      ...prod,
      variants: (prod.variants || []).map((v) => ({ ...v })),
    });
  }

  let updateOneCalls = 0;

  const findById = async (id) => {
    const key = String(id || '').trim().toLowerCase();
    const doc = store.get(key);
    if (!doc) return null;
    // Trả về bản sao độc lập giống Mongoose query để kiểm tra chống stale-write
    return {
      ...doc,
      variants: doc.variants.map((v) => ({ ...v })),
    };
  };

  const updateOne = async (filter, update) => {
    updateOneCalls += 1;
    const key = String(filter._id || '').trim().toLowerCase();
    const doc = store.get(key);
    if (!doc) return { matchedCount: 0, modifiedCount: 0 };

    if (filter.status && doc.status !== filter.status) {
      return { matchedCount: 0, modifiedCount: 0 };
    }

    if (filter.variants?.$elemMatch) {
      const { size, color, stock: stockCond } = filter.variants.$elemMatch;
      const variant = doc.variants.find((v) => v.size === size && v.color === color);
      if (!variant) return { matchedCount: 0, modifiedCount: 0 };
      if (stockCond?.$gte !== undefined && (variant.stock || 0) < stockCond.$gte) {
        return { matchedCount: 0, modifiedCount: 0 };
      }

      if (update.$inc?.['variants.$.stock'] !== undefined) {
        variant.stock += update.$inc['variants.$.stock'];
      }
      if (update.$inc?.stock !== undefined) {
        doc.stock += update.$inc.stock;
      }
      return { matchedCount: 1, modifiedCount: 1 };
    }

    if (filter.stock?.$gte !== undefined && (doc.stock || 0) < filter.stock.$gte) {
      return { matchedCount: 0, modifiedCount: 0 };
    }

    if (update.$inc?.stock !== undefined) {
      doc.stock += update.$inc.stock;
    }
    return { matchedCount: 1, modifiedCount: 1 };
  };

  return {
    store,
    findById,
    updateOne,
    getUpdateOneCalls: () => updateOneCalls,
    getDoc: (id) => store.get(String(id).toLowerCase()),
  };
}

function createMockRes() {
  return {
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
}

async function runTests() {
  let passed = 0;
  let failed = 0;

  const origFindProductById = Product.findById;
  const origUpdateOneProduct = Product.updateOne;
  const origCreateOrder = Order.create;
  const origFindUserById = User.findById;
  const origCalcShipping = ghnService.calculateShippingFee;

  const resetStubs = () => {
    User.findById = async () => null;
    ghnService.calculateShippingFee = async () => ({ total: 30000 });
    promoMockImpl = async () => ({ discountAmount: 0, appliedPromotion: null });
    Order.create = async (payload) => ({ _id: 'ord-mock', ...payload });
  };

  const test = async (name, fn) => {
    resetStubs();
    try {
      await fn();
      console.log(`  [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  [FAIL] ${name}: ${err.message}`);
      failed++;
    }
  };

  console.log('Bắt đầu kiểm thử hồi quy trừ tồn kho nguyên tử & rollback trong createOrder...');

  try {
    // CASE 1: Món 1 còn hàng, Món 2 hết hàng -> 0 lần updateOne, giữ nguyên Món 1
    await test('1. Món 1 còn hàng, Món 2 hết hàng -> giữ nguyên tồn kho Món 1 (0 updateOne)', async () => {
      const db = createMockStore([
        { _id: 'prod-1', name: 'Áo Thun A', price: 200000, stock: 5, variants: [{ size: 'M', color: 'Đen', stock: 5 }] },
        { _id: 'prod-2', name: 'Quần Jean B', price: 300000, stock: 0, variants: [{ size: 'L', color: 'Xanh', stock: 0 }] },
      ]);
      Product.findById = db.findById;
      Product.updateOne = db.updateOne;

      const res = createMockRes();
      await orderController.createOrder(
        {
          user: { userId: 'user-1', role: 'customer' },
          body: {
            customer: { fullName: 'Nguyễn Văn A', phone: '0901234567' },
            items: [
              { product: 'prod-1', size: 'M', color: 'Đen', quantity: 2 },
              { product: 'prod-2', size: 'L', color: 'Xanh', quantity: 1 },
            ],
            paymentMethod: 'cod',
          },
        },
        res
      );

      assert.strictEqual(res.statusCode, 400);
      assert.strictEqual(db.getDoc('prod-1').variants[0].stock, 5);
      assert.strictEqual(db.getUpdateOneCalls(), 0);
    });

    // CASE 2: Tổng tiền hàng dưới 100.000đ -> 0 lần updateOne
    await test('2. Tổng tiền hàng dưới 100.000đ -> giữ nguyên tồn kho (0 updateOne)', async () => {
      const db = createMockStore([
        { _id: 'prod-cheap', name: 'Tất Cổ Cao', price: 45000, stock: 10, variants: [{ size: 'F', color: 'Trắng', stock: 10 }] },
      ]);
      Product.findById = db.findById;
      Product.updateOne = db.updateOne;

      const res = createMockRes();
      await orderController.createOrder(
        {
          user: { userId: 'user-1', role: 'customer' },
          body: {
            customer: { fullName: 'Nguyễn Văn A', phone: '0901234567' },
            items: [{ product: 'prod-cheap', size: 'F', color: 'Trắng', quantity: 1 }],
            paymentMethod: 'cod',
          },
        },
        res
      );

      assert.strictEqual(res.statusCode, 400);
      assert.strictEqual(db.getDoc('prod-cheap').variants[0].stock, 10);
      assert.strictEqual(db.getUpdateOneCalls(), 0);
    });

    // CASE 3: Lỗi API GHN -> 0 lần updateOne
    await test('3. Lỗi tính phí GHN -> giữ nguyên tồn kho (0 updateOne)', async () => {
      const db = createMockStore([
        { _id: 'prod-ghn', name: 'Áo Khoác', price: 350000, stock: 4, variants: [{ size: 'L', color: 'Đen', stock: 4 }] },
      ]);
      Product.findById = db.findById;
      Product.updateOne = db.updateOne;
      ghnService.calculateShippingFee = async () => {
        throw new Error('GHN timeout');
      };

      const res = createMockRes();
      await orderController.createOrder(
        {
          user: { userId: 'user-1', role: 'customer' },
          body: {
            customer: { fullName: 'Nguyễn Văn A', phone: '0901234567', districtId: 1454, wardCode: '21211' },
            items: [{ product: 'prod-ghn', size: 'L', color: 'Đen', quantity: 1 }],
            paymentMethod: 'cod',
          },
        },
        res
      );

      assert.strictEqual(res.statusCode, 400);
      assert.strictEqual(db.getDoc('prod-ghn').variants[0].stock, 4);
      assert.strictEqual(db.getUpdateOneCalls(), 0);
    });

    // CASE 4: Voucher hoặc promotionId không hợp lệ -> 0 lần updateOne
    await test('4. Mã voucher hoặc promotionId không hợp lệ -> giữ nguyên tồn kho (0 updateOne)', async () => {
      const db = createMockStore([
        { _id: 'prod-vch', name: 'Áo Len', price: 300000, stock: 7, variants: [{ size: 'M', color: 'Nâu', stock: 7 }] },
      ]);
      Product.findById = db.findById;
      Product.updateOne = db.updateOne;
      promoMockImpl = async () => ({
        discountAmount: 0,
        appliedPromotion: null,
        specificResult: { valid: false, message: 'Khuyến mãi đã hết hạn' },
      });

      const res = createMockRes();
      await orderController.createOrder(
        {
          user: { userId: 'user-1', role: 'customer' },
          body: {
            customer: { fullName: 'Nguyễn Văn A', phone: '0901234567' },
            items: [{ product: 'prod-vch', size: 'M', color: 'Nâu', quantity: 1 }],
            promotionId: 'promo-expired',
            paymentMethod: 'cod',
          },
        },
        res
      );

      assert.strictEqual(res.statusCode, 400);
      assert.strictEqual(res.body.message, 'Khuyến mãi đã hết hạn');
      assert.strictEqual(db.getDoc('prod-vch').variants[0].stock, 7);
      assert.strictEqual(db.getUpdateOneCalls(), 0);
    });

    // CASE 5: Cùng 1 biến thể gửi 2 dòng (khác hoa/thường ID) vượt tổng tồn kho & số lượng không nguyên
    await test('5. Trùng biến thể (kể cả khác hoa/thường ID) vượt tồn & số lượng sai -> chặn 400', async () => {
      const db = createMockStore([
        { _id: '65a1b2c3d4e5f6a7b8c9d0e1', name: 'Áo Polo', price: 200000, stock: 2, variants: [{ size: 'M', color: 'Trắng', stock: 2 }] },
      ]);
      Product.findById = db.findById;
      Product.updateOne = db.updateOne;

      const resDup = createMockRes();
      await orderController.createOrder(
        {
          user: { userId: 'user-1', role: 'customer' },
          body: {
            customer: { fullName: 'Nguyễn Văn A', phone: '0901234567' },
            items: [
              { product: '65a1b2c3d4e5f6a7b8c9d0e1', size: 'M', color: 'Trắng', quantity: 2 },
              { product: '65A1B2C3D4E5F6A7B8C9D0E1', size: 'M', color: 'Trắng', quantity: 1 },
            ],
            paymentMethod: 'cod',
          },
        },
        resDup
      );
      assert.strictEqual(resDup.statusCode, 400);
      assert.strictEqual(db.getUpdateOneCalls(), 0);

      for (const badQty of [0, -1, 1.5, '2abc']) {
        const resBad = createMockRes();
        await orderController.createOrder(
          {
            user: { userId: 'user-1', role: 'customer' },
            body: {
              customer: { fullName: 'Nguyễn Văn A', phone: '0901234567' },
              items: [{ product: '65a1b2c3d4e5f6a7b8c9d0e1', size: 'M', color: 'Trắng', quantity: badQty }],
              paymentMethod: 'cod',
            },
          },
          resBad
        );
        assert.strictEqual(resBad.statusCode, 400, `Phải chặn quantity=${badQty}`);
      }
      assert.strictEqual(db.getUpdateOneCalls(), 0);
    });

    // CASE 6: Sản phẩm không có biến thể (hasVariants = false) đặt thành công + thiếu hàng
    await test('6. Sản phẩm không có biến thể -> trừ kho chính xác & chặn khi vượt tồn', async () => {
      const db = createMockStore([
        { _id: 'prod-plain', name: 'Nón Lưỡi Trai', price: 150000, stock: 3, variants: [] },
      ]);
      Product.findById = db.findById;
      Product.updateOne = db.updateOne;

      const resFail = createMockRes();
      await orderController.createOrder(
        {
          user: { userId: 'user-1', role: 'customer' },
          body: {
            customer: { fullName: 'Nguyễn Văn A', phone: '0901234567' },
            items: [{ product: 'prod-plain', quantity: 4 }],
            paymentMethod: 'cod',
          },
        },
        resFail
      );
      assert.strictEqual(resFail.statusCode, 400);
      assert.strictEqual(db.getDoc('prod-plain').stock, 3);

      const resOk = createMockRes();
      await orderController.createOrder(
        {
          user: { userId: 'user-1', role: 'customer' },
          body: {
            customer: { fullName: 'Nguyễn Văn A', phone: '0901234567' },
            items: [{ product: 'prod-plain', quantity: 2 }],
            paymentMethod: 'cod',
          },
        },
        resOk
      );
      assert.strictEqual(resOk.statusCode, 201);
      assert.strictEqual(db.getDoc('prod-plain').stock, 1);
    });

    // CASE 7: Hai biến thể khác nhau của cùng 1 sản phẩm -> trừ chính xác cả 2 biến thể và tổng tồn
    await test('7. Hai biến thể khác nhau của cùng 1 sản phẩm -> trừ đúng cả 2 biến thể & tổng tồn', async () => {
      const db = createMockStore([
        {
          _id: 'prod-multi',
          name: 'Áo Hoodie',
          price: 250000,
          stock: 8,
          variants: [
            { size: 'M', color: 'Đen', stock: 3 },
            { size: 'L', color: 'Đen', stock: 5 },
          ],
        },
      ]);
      Product.findById = db.findById;
      Product.updateOne = db.updateOne;

      const res = createMockRes();
      await orderController.createOrder(
        {
          user: { userId: 'user-1', role: 'customer' },
          body: {
            customer: { fullName: 'Nguyễn Văn A', phone: '0901234567' },
            items: [
              { product: 'prod-multi', size: 'M', color: 'Đen', quantity: 1 },
              { product: 'prod-multi', size: 'L', color: 'Đen', quantity: 2 },
            ],
            paymentMethod: 'cod',
          },
        },
        res
      );

      assert.strictEqual(res.statusCode, 201);
      const updated = db.getDoc('prod-multi');
      assert.strictEqual(updated.variants[0].stock, 2);
      assert.strictEqual(updated.variants[1].stock, 3);
      assert.strictEqual(updated.stock, 5);
    });

    // CASE 8: Tranh chấp đồng thời (khách khác vừa mua mất Món 2 lúc đang tính phí GHN) -> rollback Món 1 & báo 400
    await test('8. Tranh chấp đồng thời khi Món 2 hết hàng giữa chừng -> rollback nguyên tử Món 1 & báo 400', async () => {
      const db = createMockStore([
        { _id: 'prod-a', name: 'Áo A', price: 200000, stock: 5, variants: [{ size: 'M', color: 'Đen', stock: 5 }] },
        { _id: 'prod-b', name: 'Quần B', price: 250000, stock: 1, variants: [{ size: 'L', color: 'Xám', stock: 1 }] },
      ]);
      Product.findById = db.findById;
      Product.updateOne = db.updateOne;

      // Mô phỏng trong lúc gọi GHN, 1 khách khác đã mua mất chiếc Quần B cuối cùng
      ghnService.calculateShippingFee = async () => {
        db.getDoc('prod-b').variants[0].stock = 0;
        db.getDoc('prod-b').stock = 0;
        return { total: 30000 };
      };

      const res = createMockRes();
      await orderController.createOrder(
        {
          user: { userId: 'user-1', role: 'customer' },
          body: {
            customer: { fullName: 'Nguyễn Văn A', phone: '0901234567', districtId: 1454, wardCode: '21211' },
            items: [
              { product: 'prod-a', size: 'M', color: 'Đen', quantity: 2 },
              { product: 'prod-b', size: 'L', color: 'Xám', quantity: 1 },
            ],
            paymentMethod: 'cod',
          },
        },
        res
      );

      assert.strictEqual(res.statusCode, 400);
      assert.strictEqual(db.getDoc('prod-a').variants[0].stock, 5, 'Món 1 phải được rollback về đúng 5');
      assert.strictEqual(db.getDoc('prod-a').stock, 5);
      assert.strictEqual(db.getDoc('prod-b').variants[0].stock, 0, 'Món 2 giữ nguyên 0 (không âm)');
      assert.strictEqual(db.getUpdateOneCalls(), 3, '1 trừ Món 1 + 1 thất bại Món 2 + 1 rollback Món 1');
    });

    // CASE 9: Lỗi lúc Order.create -> rollback đầy đủ cả sản phẩm biến thể và không biến thể
    await test('9. Lỗi lúc Order.create -> rollback đầy đủ cả sản phẩm biến thể và không biến thể', async () => {
      const db = createMockStore([
        {
          _id: 'prod-rb1',
          name: 'Áo Sơ Mi',
          price: 280000,
          stock: 9,
          variants: [
            { size: 'M', color: 'Trắng', stock: 6 },
            { size: 'L', color: 'Trắng', stock: 3 },
          ],
        },
        { _id: 'prod-rb2', name: 'Thắt Lưng', price: 150000, stock: 4, variants: [] },
      ]);
      Product.findById = db.findById;
      Product.updateOne = db.updateOne;
      Order.create = async () => {
        throw new Error('MongoDB write failure');
      };

      const res = createMockRes();
      await orderController.createOrder(
        {
          user: { userId: 'user-1', role: 'customer' },
          body: {
            customer: { fullName: 'Nguyễn Văn A', phone: '0901234567' },
            items: [
              { product: 'prod-rb1', size: 'M', color: 'Trắng', quantity: 2 },
              { product: 'prod-rb1', size: 'L', color: 'Trắng', quantity: 1 },
              { product: 'prod-rb2', quantity: 2 },
            ],
            paymentMethod: 'cod',
          },
        },
        res
      );

      assert.strictEqual(res.statusCode, 500);
      assert.strictEqual(db.getDoc('prod-rb1').variants[0].stock, 6);
      assert.strictEqual(db.getDoc('prod-rb1').variants[1].stock, 3);
      assert.strictEqual(db.getDoc('prod-rb1').stock, 9);
      assert.strictEqual(db.getDoc('prod-rb2').stock, 4);
      assert.strictEqual(db.getUpdateOneCalls(), 6, '3 lần trừ + 3 lần rollback');
    });
  } finally {
    Product.findById = origFindProductById;
    Product.updateOne = origUpdateOneProduct;
    Order.create = origCreateOrder;
    User.findById = origFindUserById;
    ghnService.calculateShippingFee = origCalcShipping;
    promotionEngine.evaluateBestPromotion = origEvalPromo;
  }

  console.log(`\nKết quả: ${passed} PASS / ${failed} FAIL`);
  if (failed > 0) process.exit(1);
}

runTests();
