const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const ReturnRequest = require('../models/ReturnRequest');
const { parseTimeframeRange, buildDateMatchFilter } = require('../utils/dateRangeHelper');

// ============================================
// TỔNG QUAN THỐNG KÊ - GET /api/statistics/overview
// Hỗ trợ query ?timeframe=today|7d|month|year|all & ?startDate=&endDate=
// ============================================
const getOverviewStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { timeframe, start, end, label } = parseTimeframeRange(req.query);
    const orderDateFilter = buildDateMatchFilter(req.query, 'createdAt');
    const customerFilter = { role: 'customer', status: { $ne: 'deleted' } };
    if (start || end) {
      Object.assign(customerFilter, orderDateFilter);
    }

    const [
      filteredOrders,
      totalCustomers,
      totalProducts,
      todayOrders,
      completedReturns,
    ] = await Promise.all([
      Order.find(orderDateFilter, 'totalAmount status paymentStatus createdAt'),
      User.countDocuments(customerFilter),
      Product.countDocuments({}),
      Order.find({ createdAt: { $gte: today } }, 'totalAmount status'),
      ReturnRequest.find({ status: 'COMPLETED', requestType: 'RETURN' }, 'refundAmount refundedAt updatedAt createdAt'),
    ]);

    let totalRevenue = 0;
    let deliveredOrdersCount = 0;
    let pendingOrdersCount = 0;
    let shippingOrdersCount = 0;
    let cancelledOrdersCount = 0;
    let refundPendingCount = 0;
    let refundPendingAmount = 0;

    filteredOrders.forEach((o) => {
      if (o.status === 'delivered') {
        totalRevenue += o.totalAmount || 0;
        deliveredOrdersCount++;
      } else if (o.status === 'pending' || o.status === 'processing') {
        pendingOrdersCount++;
      } else if (o.status === 'shipping') {
        shippingOrdersCount++;
      } else if (o.status === 'cancelled') {
        cancelledOrdersCount++;
      }

      if (o.paymentStatus === 'refund_pending') {
        refundPendingCount++;
        refundPendingAmount += o.totalAmount || 0;
      }
    });

    let todayRevenue = 0;
    todayOrders.forEach((o) => {
      if (o.status === 'delivered') {
        todayRevenue += o.totalAmount || 0;
      }
    });

    let totalReturnedRefund = 0;
    let todayReturnedRefund = 0;
    completedReturns.forEach((ret) => {
      const amount = ret.refundAmount || 0;
      const refundDate = new Date(ret.refundedAt || ret.updatedAt || ret.createdAt);

      const inTimeframe =
        (!start || refundDate >= start) && (!end || refundDate <= end);
      if (inTimeframe) {
        totalReturnedRefund += amount;
      }
      if (refundDate >= today) {
        todayReturnedRefund += amount;
      }
    });

    totalRevenue = Math.max(0, totalRevenue - totalReturnedRefund);
    todayRevenue = Math.max(0, todayRevenue - todayReturnedRefund);

    res.json({
      success: true,
      data: {
        timeframe,
        timeframeLabel: label,
        totalRevenue,
        todayRevenue,
        totalOrders: filteredOrders.length,
        deliveredOrdersCount,
        pendingOrdersCount,
        shippingOrdersCount,
        cancelledOrdersCount,
        refundPendingCount,
        refundPendingAmount,
        totalCustomers,
        totalProducts,
      },
    });
  } catch (error) {
    console.error('Lỗi lấy thống kê tổng quan:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server, vui lòng thử lại sau',
    });
  }
};

// Helper dựng các mốc bucket cho biểu đồ theo timeframe
const buildChartBuckets = (query = {}) => {
  const { timeframe, start, end } = parseTimeframeRange(query);
  const now = new Date();
  const buckets = [];
  let chartTitle = 'Biểu đồ doanh thu 7 ngày gần nhất';

  if (timeframe === 'today') {
    chartTitle = 'Biểu đồ doanh thu hôm nay (theo khung 4 giờ)';
    const base = new Date(now);
    base.setHours(0, 0, 0, 0);
    for (let h = 0; h < 24; h += 4) {
      const bStart = new Date(base);
      bStart.setHours(h, 0, 0, 0);
      const bEnd = new Date(base);
      bEnd.setHours(h + 3, 59, 59, 999);
      buckets.push({
        label: `${String(h).padStart(2, '0')}-${String(h + 4).padStart(2, '0')}h`,
        date: bStart.toISOString(),
        start: bStart,
        end: bEnd,
      });
    }
    return { buckets, chartTitle };
  }

  if (timeframe === 'month') {
    chartTitle = `Biểu đồ doanh thu tháng ${now.getMonth() + 1}/${now.getFullYear()}`;
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Chia thành tối đa 5 tuần trong tháng để cột rõ đẹp trên mọi màn hình
    for (let dayStart = 1; dayStart <= daysInMonth; dayStart += 7) {
      const dayEnd = Math.min(daysInMonth, dayStart + 6);
      const bStart = new Date(year, month, dayStart, 0, 0, 0, 0);
      const bEnd = new Date(year, month, dayEnd, 23, 59, 59, 999);
      buckets.push({
        label: `${dayStart}-${dayEnd}/${month + 1}`,
        date: bStart.toISOString().split('T')[0],
        start: bStart,
        end: bEnd,
      });
    }
    return { buckets, chartTitle };
  }

  if (timeframe === 'year') {
    chartTitle = `Biểu đồ doanh thu 12 tháng năm ${now.getFullYear()}`;
    const year = now.getFullYear();
    for (let m = 0; m < 12; m++) {
      const bStart = new Date(year, m, 1, 0, 0, 0, 0);
      const bEnd = new Date(year, m + 1, 0, 23, 59, 59, 999);
      buckets.push({
        label: `T${m + 1}`,
        date: bStart.toISOString().split('T')[0],
        start: bStart,
        end: bEnd,
      });
    }
    return { buckets, chartTitle };
  }

  if (timeframe === 'all') {
    chartTitle = 'Biểu đồ doanh thu 12 tháng gần nhất (Toàn thời gian)';
    for (let i = 11; i >= 0; i--) {
      const refDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const bStart = new Date(refDate.getFullYear(), refDate.getMonth(), 1, 0, 0, 0, 0);
      const bEnd = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0, 23, 59, 59, 999);
      buckets.push({
        label: `T${refDate.getMonth() + 1}/${String(refDate.getFullYear()).slice(-2)}`,
        date: bStart.toISOString().split('T')[0],
        start: bStart,
        end: bEnd,
      });
    }
    return { buckets, chartTitle };
  }

  if (timeframe === 'custom' && start && end) {
    const diffDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)));
    chartTitle = `Biểu đồ doanh thu từ ${start.toLocaleDateString('vi-VN')} đến ${end.toLocaleDateString('vi-VN')}`;
    if (diffDays <= 14) {
      for (let d = 0; d < diffDays; d++) {
        const bStart = new Date(start);
        bStart.setDate(start.getDate() + d);
        bStart.setHours(0, 0, 0, 0);
        const bEnd = new Date(bStart);
        bEnd.setHours(23, 59, 59, 999);
        if (bStart > end) break;
        buckets.push({
          label: `${bStart.getDate()}/${bStart.getMonth() + 1}`,
          date: bStart.toISOString().split('T')[0],
          start: bStart,
          end: bEnd,
        });
      }
      return { buckets, chartTitle };
    }
    // Khoảng dài > 14 ngày -> chia tối đa 10 khoảng đều
    const stepDays = Math.ceil(diffDays / 10);
    let cursor = new Date(start);
    cursor.setHours(0, 0, 0, 0);
    while (cursor <= end) {
      const bStart = new Date(cursor);
      const bEnd = new Date(cursor);
      bEnd.setDate(bEnd.getDate() + stepDays - 1);
      bEnd.setHours(23, 59, 59, 999);
      if (bEnd > end) bEnd.setTime(end.getTime());
      buckets.push({
        label: `${bStart.getDate()}/${bStart.getMonth() + 1}`,
        date: bStart.toISOString().split('T')[0],
        start: bStart,
        end: bEnd,
      });
      cursor.setDate(cursor.getDate() + stepDays);
    }
    return { buckets, chartTitle };
  }

  // Mặc định '7d'
  for (let i = 6; i >= 0; i--) {
    const bStart = new Date(now);
    bStart.setDate(now.getDate() - i);
    bStart.setHours(0, 0, 0, 0);
    const bEnd = new Date(bStart);
    bEnd.setHours(23, 59, 59, 999);
    buckets.push({
      label: `${bStart.getDate()}/${bStart.getMonth() + 1}`,
      date: bStart.toISOString().split('T')[0],
      start: bStart,
      end: bEnd,
    });
  }
  return { buckets, chartTitle };
};

// ============================================
// BIỂU ĐỒ DOANH THU THEO KHOẢNG THỜI GIAN - GET /api/statistics/revenue-chart
// ============================================
const getRevenueChart = async (req, res) => {
  try {
    // Nếu không truyền timeframe ở Dashboard/Statistics, mặc định '7d' cho chart 7 ngày
    const effectiveQuery = req.query?.timeframe || req.query?.startDate || req.query?.endDate
      ? req.query
      : { ...req.query, timeframe: '7d' };

    const { buckets, chartTitle } = buildChartBuckets(effectiveQuery);
    const rangeStart = buckets[0]?.start;
    const rangeEnd = buckets[buckets.length - 1]?.end;

    const [ordersInRange, returnsInRange] = await Promise.all([
      Order.find(
        {
          createdAt: { $gte: rangeStart, $lte: rangeEnd },
          status: { $ne: 'cancelled' },
        },
        'totalAmount status createdAt'
      ).lean(),
      ReturnRequest.find(
        {
          status: 'COMPLETED',
          requestType: 'RETURN',
          $or: [
            { refundedAt: { $gte: rangeStart, $lte: rangeEnd } },
            { refundedAt: null, updatedAt: { $gte: rangeStart, $lte: rangeEnd } },
          ],
        },
        'refundAmount refundedAt updatedAt'
      ).lean(),
    ]);

    const chartData = buckets.map((b) => {
      let grossDayRevenue = 0;
      let orderCount = 0;
      ordersInRange.forEach((o) => {
        const created = new Date(o.createdAt);
        if (created >= b.start && created <= b.end) {
          orderCount++;
          if (o.status === 'delivered') {
            grossDayRevenue += o.totalAmount || 0;
          }
        }
      });

      let refundTotal = 0;
      returnsInRange.forEach((r) => {
        const refDate = new Date(r.refundedAt || r.updatedAt);
        if (refDate >= b.start && refDate <= b.end) {
          refundTotal += r.refundAmount || 0;
        }
      });

      return {
        label: b.label,
        date: b.date,
        revenue: Math.max(0, grossDayRevenue - refundTotal),
        orderCount,
      };
    });

    res.json({
      success: true,
      data: {
        chartTitle,
        chartData,
      },
    });
  } catch (error) {
    console.error('Lỗi lấy biểu đồ doanh thu:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server, vui lòng thử lại sau',
    });
  }
};

// ============================================
// TOP SẢN PHẨM BÁN CHẠY - GET /api/statistics/top-products
// ============================================
const getTopProducts = async (req, res) => {
  try {
    const dateFilter = buildDateMatchFilter(req.query, 'createdAt');
    const orders = await Order.find(
      { status: { $ne: 'cancelled' }, ...dateFilter },
      'items status'
    );

    const productSalesMap = {};

    orders.forEach((order) => {
      order.items.forEach((item) => {
        const id = item.product?.toString() || item.name;
        if (!productSalesMap[id]) {
          productSalesMap[id] = {
            productId: item.product,
            name: item.name,
            totalQuantity: 0,
            totalRevenue: 0,
          };
        }
        productSalesMap[id].totalQuantity += item.quantity || 0;
        productSalesMap[id].totalRevenue += item.total || 0;
      });
    });

    const topProducts = Object.values(productSalesMap)
      .sort((a, b) => b.totalQuantity - a.totalQuantity)
      .slice(0, 5);

    res.json({
      success: true,
      data: { topProducts },
    });
  } catch (error) {
    console.error('Lỗi lấy top sản phẩm:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server, vui lòng thử lại sau',
    });
  }
};

// ============================================
// PHÂN BỔ TRẠNG THÁI ĐƠN HÀNG - GET /api/statistics/order-status
// ============================================
const getOrderStatusDistribution = async (req, res) => {
  try {
    const dateFilter = buildDateMatchFilter(req.query, 'createdAt');
    const statuses = ['pending', 'processing', 'shipping', 'delivered', 'cancelled'];
    const counts = await Promise.all(
      statuses.map((status) => Order.countDocuments({ status, ...dateFilter }))
    );

    const total = counts.reduce((sum, c) => sum + c, 0);

    const distribution = statuses.map((status, index) => {
      const count = counts[index];
      const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
      return {
        status,
        count,
        percentage,
      };
    });

    res.json({
      success: true,
      data: {
        total,
        distribution,
      },
    });
  } catch (error) {
    console.error('Lỗi phân bổ trạng thái đơn:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi server, vui lòng thử lại sau',
    });
  }
};

module.exports = {
  getOverviewStats,
  getRevenueChart,
  getTopProducts,
  getOrderStatusDistribution,
};
