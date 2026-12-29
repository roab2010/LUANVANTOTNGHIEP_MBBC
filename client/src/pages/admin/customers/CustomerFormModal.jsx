import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { updateCustomer, getCustomerOrders } from '../../../services/customerApi';
import { getOrderById } from '../../../services/orderApi';
import OrderDetailModal from '../orders/OrderDetailModal';

const CloseIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const SpinnerIcon = () => (
  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
  </svg>
);

const EyeIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatCurrency = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);

const ORDER_STATUS_META = {
  pending: { label: 'Chờ xác nhận', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  processing: { label: 'Đang xử lý', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  shipping: { label: 'Đang giao', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  delivered: { label: 'Giao thành công', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'Đã hủy', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

// ============================================
// CUSTOMER DETAIL & ORDER HISTORY MODAL
// ============================================
const CustomerFormModal = ({ customer, initialTab = 'orders', onClose, onSuccess, onOrderUpdated }) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    status: 'active',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // State lịch sử đơn hàng & thống kê đơn của khách
  const [orderStats, setOrderStats] = useState(
    customer?.orderStats || {
      totalOrders: 0,
      deliveredOrders: 0,
      cancelledOrders: 0,
      inProgressOrders: 0,
      totalSpent: 0,
    }
  );
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [orderPage, setOrderPage] = useState(1);
  const [orderPagination, setOrderPagination] = useState({ page: 1, limit: 8, total: 0, totalPages: 1 });
  const [openingOrderId, setOpeningOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    setActiveTab(initialTab);
    setOrderStatusFilter('');
    setOrderPage(1);
    if (customer) {
      setFormData({
        fullName: customer.fullName || '',
        phone: customer.phone || '',
        status: customer.status || 'active',
      });
      if (customer.orderStats) {
        setOrderStats(customer.orderStats);
      }
    }
  }, [customer, initialTab]);

  const fetchCustomerOrders = useCallback(async () => {
    if (!customer?._id) return;
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const params = { page: orderPage, limit: 8 };
      if (orderStatusFilter) params.status = orderStatusFilter;

      const res = await getCustomerOrders(customer._id, params);
      if (res.data?.success && res.data.data) {
        setOrders(res.data.data.orders || []);
        if (res.data.data.orderStats) {
          setOrderStats(res.data.data.orderStats);
        }
        if (res.data.data.pagination) {
          setOrderPagination(res.data.data.pagination);
        }
      }
    } catch (err) {
      console.error('Lỗi tải danh sách đơn hàng của khách:', err);
      setOrdersError(err.response?.data?.message || 'Không thể tải danh sách đơn hàng');
    } finally {
      setOrdersLoading(false);
    }
  }, [customer?._id, orderPage, orderStatusFilter]);

  useEffect(() => {
    fetchCustomerOrders();
  }, [fetchCustomerOrders]);

  const handleOpenOrder = async (ord) => {
    if (!ord?._id || openingOrderId) return;
    setOpeningOrderId(ord._id);
    try {
      const res = await getOrderById(ord._id);
      if (res.data?.success && res.data.data?.order) {
        setSelectedOrder(res.data.data.order);
      }
    } catch (err) {
      setOrdersError(err.response?.data?.message || 'Không thể mở chi tiết đơn hàng');
    } finally {
      setOpeningOrderId(null);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.fullName.trim()) {
      setError('Vui lòng nhập họ tên khách hàng');
      return;
    }

    setLoading(true);
    try {
      await updateCustomer(customer._id, {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        status: formData.status,
      });

      onSuccess();
    } catch (err) {
      const message = err.response?.data?.message || 'Cập nhật thông tin thất bại';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5">
      {/* Overlay */}
      <div className="fixed inset-0 bg-black/45 backdrop-blur-xs animate-fade-in" onClick={() => !loading && onClose()} />

      {/* Modal */}
      <div
        className={`relative bg-white rounded-[var(--radius-md)] shadow-[var(--shadow-modal)] w-full ${
          activeTab === 'orders' ? 'max-w-4xl' : 'max-w-lg'
        } max-h-[90vh] flex flex-col overflow-hidden z-10 animate-scale-in transition-all`}
      >
        {/* Header */}
        <div className="px-6 pt-4 pb-0 border-b border-gray-100 shrink-0 bg-gray-50/70">
          <div className="flex items-start justify-between gap-3 pb-3">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg font-bold text-gray-900">{customer?.fullName || 'Khách hàng'}</h2>
                <span className={`badge ${customer?.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                  {customer?.status === 'active' ? 'Hoạt động' : 'Đã bị khóa'}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                {customer?.email} {customer?.phone ? `· ${customer.phone}` : ''} · Đăng ký: {formatDate(customer?.createdAt)}
              </p>
            </div>
            <button
              onClick={onClose}
              disabled={loading}
              className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
              aria-label="Đóng"
            >
              <CloseIcon />
            </button>
          </div>

          <div className="flex items-center gap-6 -mb-px">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`pb-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'orders'
                  ? 'border-primary-600 text-primary-700'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <span>Lịch sử đơn hàng</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                  activeTab === 'orders' ? 'bg-primary-100 text-primary-700' : 'bg-gray-200 text-gray-600'
                }`}
              >
                {orderStats.totalOrders || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('info')}
              className={`pb-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
                activeTab === 'info'
                  ? 'border-primary-600 text-primary-700'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              Thông tin &amp; Khóa tài khoản
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {activeTab === 'orders' ? (
            <div className="p-6 space-y-5">
              {/* 4 Thẻ thống kê đơn hàng của khách */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-xl">
                  <span className="text-[11px] font-semibold text-gray-500 uppercase block">Tổng đơn đặt</span>
                  <span className="text-xl font-bold text-gray-900 mt-1 block tabular-nums">
                    {orderStats.totalOrders || 0}
                  </span>
                </div>

                <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl">
                  <span className="text-[11px] font-semibold text-emerald-700 uppercase block">Giao thành công</span>
                  <span className="text-xl font-bold text-emerald-700 mt-1 block tabular-nums">
                    {orderStats.deliveredOrders || 0}
                  </span>
                </div>

                <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-xl">
                  <span className="text-[11px] font-semibold text-rose-700 uppercase block">Đơn đã hủy</span>
                  <span className="text-xl font-bold text-rose-600 mt-1 block tabular-nums">
                    {orderStats.cancelledOrders || 0}
                  </span>
                </div>

                <div className="p-3.5 bg-teal-50/70 border border-teal-200 rounded-xl">
                  <span className="text-[11px] font-semibold text-teal-800 uppercase block">Tổng chi tiêu</span>
                  <span className="text-base sm:text-lg font-bold text-teal-700 mt-1 block tabular-nums truncate">
                    {formatCurrency(orderStats.totalSpent || 0)}
                  </span>
                </div>
              </div>

              {/* Bộ lọc trạng thái đơn */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-gray-500">
                  Nhấn vào bất kỳ đơn hàng nào bên dưới để xem chi tiết sản phẩm, thanh toán hoặc lý do hủy.
                </p>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => {
                    setOrderStatusFilter(e.target.value);
                    setOrderPage(1);
                  }}
                  className="h-9 px-3 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-700 focus:outline-none focus:border-primary-500"
                >
                  <option value="">Tất cả trạng thái đơn</option>
                  <option value="pending">Chờ xác nhận</option>
                  <option value="processing">Đang xử lý</option>
                  <option value="shipping">Đang giao</option>
                  <option value="delivered">Giao thành công</option>
                  <option value="cancelled">Đã hủy</option>
                </select>
              </div>

              {ordersError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs font-medium text-red-700">
                  {ordersError}
                </div>
              )}

              {ordersLoading ? (
                <div className="space-y-2.5 py-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="skeleton h-12 w-full" />
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="py-12 text-center bg-gray-50 border border-gray-200 rounded-xl">
                  <p className="text-sm font-semibold text-gray-700">
                    {orderStatusFilter ? 'Không có đơn hàng nào ở trạng thái này' : 'Khách hàng này chưa phát sinh đơn hàng nào'}
                  </p>
                </div>
              ) : (
                <div className="table-container shadow-xs">
                  <table>
                    <thead>
                      <tr>
                        <th className="whitespace-nowrap">Mã đơn</th>
                        <th>Sản phẩm</th>
                        <th className="text-right whitespace-nowrap">Tổng tiền</th>
                        <th className="text-center whitespace-nowrap">Thanh toán</th>
                        <th className="text-center whitespace-nowrap">Trạng thái</th>
                        <th className="whitespace-nowrap">Ngày đặt</th>
                        <th className="text-right whitespace-nowrap">Chi tiết</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((ord) => {
                        const stMeta = ORDER_STATUS_META[ord.status] || {
                          label: ord.status,
                          cls: 'bg-gray-100 text-gray-700 border-gray-200',
                        };
                        const firstItemName = ord.items?.[0]?.name || ord.items?.[0]?.product?.name || 'Sản phẩm';
                        const itemCount = (ord.items || []).reduce((s, it) => s + (it.quantity || 1), 0);

                        return (
                          <tr
                            key={ord._id}
                            onClick={() => handleOpenOrder(ord)}
                            className="cursor-pointer hover:bg-gray-50/90 transition-colors"
                            title="Nhấn để xem chi tiết đơn hàng"
                          >
                            <td className="font-mono font-bold text-primary-700 text-xs whitespace-nowrap">
                              {ord.orderCode}
                            </td>
                            <td>
                              <p className="text-xs font-semibold text-gray-900 truncate max-w-[200px]" title={firstItemName}>
                                {firstItemName}
                              </p>
                              <p className="text-[11px] text-gray-500">{itemCount} sản phẩm</p>
                            </td>
                            <td className="text-right font-bold text-gray-900 tabular-nums text-xs whitespace-nowrap">
                              {formatCurrency(ord.totalAmount)}
                            </td>
                            <td className="text-center whitespace-nowrap">
                              <span className="text-[11px] font-semibold uppercase text-gray-600">
                                {ord.paymentMethod === 'vnpay' ? 'VNPay' : 'COD'}
                              </span>
                            </td>
                            <td className="text-center whitespace-nowrap">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${stMeta.cls}`}>
                                {stMeta.label}
                              </span>
                            </td>
                            <td className="text-xs text-gray-500 tabular-nums whitespace-nowrap">
                              {formatDate(ord.createdAt)}
                            </td>
                            <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => handleOpenOrder(ord)}
                                disabled={Boolean(openingOrderId)}
                                className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all disabled:opacity-50"
                                title="Xem chi tiết đơn hàng"
                              >
                                <EyeIcon />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {orderPagination.totalPages > 1 && (
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-gray-500">
                    Trang {orderPagination.page} / {orderPagination.totalPages} ({orderPagination.total} đơn)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={orderPage <= 1}
                      onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                      className="h-8 px-3 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40"
                    >
                      Trước
                    </button>
                    <button
                      type="button"
                      disabled={orderPage >= orderPagination.totalPages}
                      onClick={() => setOrderPage((p) => p + 1)}
                      className="h-8 px-3 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Error alert */}
              {error && (
                <div className="mx-6 mt-4 p-3 bg-danger-50 border border-red-200 rounded-lg text-sm text-danger-700">
                  {error}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                    Email đăng nhập (Cố định)
                  </label>
                  <input
                    type="text"
                    value={customer?.email || ''}
                    disabled
                    className="w-full h-10 px-3.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600 cursor-not-allowed"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">Tài khoản được khách hàng đăng ký trực tiếp trên hệ thống</p>
                </div>

                <div>
                  <label htmlFor="cust-name" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Họ tên khách hàng <span className="text-danger-500">*</span>
                  </label>
                  <input
                    id="cust-name"
                    name="fullName"
                    type="text"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Nguyễn Văn An"
                    className="w-full h-10 px-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:border-primary-500 focus:ring-[3px] focus:ring-primary-500/15"
                  />
                </div>

                <div>
                  <label htmlFor="cust-phone" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Số điện thoại
                  </label>
                  <input
                    id="cust-phone"
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="0912345678"
                    className="w-full h-10 px-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:border-primary-500 focus:ring-[3px] focus:ring-primary-500/15"
                  />
                </div>

                <div>
                  <label htmlFor="cust-status" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Trạng thái tài khoản
                  </label>
                  <select
                    id="cust-status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full h-10 px-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:border-primary-500 focus:ring-[3px] focus:ring-primary-500/15"
                  >
                    <option value="active">Đang hoạt động (Bình thường)</option>
                    <option value="blocked">Đã bị khóa (Không thể đăng nhập)</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    className="h-10 px-4 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="h-10 px-5 text-sm font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2"
                  >
                    {loading && <SpinnerIcon />}
                    Lưu thay đổi
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          zIndexClass="z-[80]"
          onClose={() => setSelectedOrder(null)}
          onStatusUpdated={(updatedOrder) => {
            if (updatedOrder) setSelectedOrder(updatedOrder);
            fetchCustomerOrders();
            if (onOrderUpdated) onOrderUpdated();
          }}
        />
      )}
    </div>,
    document.body
  );
};

export default CustomerFormModal;
