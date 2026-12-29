import { useState, useEffect, useCallback } from 'react';
import { getAdminPromotionUsages } from '../../../services/promotionApi';
import { getOrderById } from '../../../services/orderApi';
import OrderDetailModal from '../orders/OrderDetailModal';

const ChevronLeftIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
  </svg>
);

const EyeIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const formatCurrency = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);

const ORDER_STATUS_META = {
  pending: { label: 'Chờ xác nhận', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  processing: { label: 'Đang xử lý', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  shipping: { label: 'Đang giao', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  delivered: { label: 'Giao thành công', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'Đã hủy', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const PromotionUsagesList = ({
  promotionId = null,
  statusFilter = '',
  showPromotionCol = true,
  limit = 10,
  onOrderUpdated,
  onCountLoaded,
}) => {
  const [usages, setUsages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit, total: 0, totalPages: 1 });
  const [openingOrderId, setOpeningOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [promotionId, statusFilter]);

  const fetchUsages = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit };
      if (promotionId) params.promotionId = promotionId;
      if (statusFilter) params.status = statusFilter;

      const res = await getAdminPromotionUsages(params);
      if (res.data?.success) {
        const pg = res.data.data.pagination || { page: 1, limit, total: 0, totalPages: 1 };
        setUsages(res.data.data.usages || []);
        setPagination(pg);
        if (onCountLoaded) onCountLoaded(pg.total || 0);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách đơn hàng áp dụng khuyến mãi:', err);
      setError(err.response?.data?.message || 'Không thể tải danh sách lịch sử sử dụng');
    } finally {
      setLoading(false);
    }
  }, [page, limit, promotionId, statusFilter, onCountLoaded]);

  useEffect(() => {
    fetchUsages();
  }, [fetchUsages]);

  const handleOpenOrderDetail = async (usage) => {
    const orderId = usage?.orderId?._id || usage?.orderId;
    if (!orderId || openingOrderId) return;

    setOpeningOrderId(orderId);
    setError('');
    try {
      const res = await getOrderById(orderId);
      if (res.data?.success && res.data.data?.order) {
        setSelectedOrder(res.data.data.order);
      }
    } catch (err) {
      console.error('Lỗi mở chi tiết đơn hàng:', err);
      setError(err.response?.data?.message || 'Không thể tải chi tiết đơn hàng');
    } finally {
      setOpeningOrderId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3 py-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="skeleton h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {usages.length === 0 ? (
        <div className="py-14 text-center bg-gray-50/50 border border-gray-200 rounded-xl">
          <svg className="w-11 h-11 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" strokeWidth={1.2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm font-semibold text-gray-700">Chưa có đơn hàng nào áp dụng khuyến mãi này</p>
          <p className="text-xs text-gray-400 mt-1">
            Lịch sử đơn hàng và thông tin khách hàng sẽ xuất hiện tại đây ngay khi có đơn sử dụng ưu đãi.
          </p>
        </div>
      ) : (
        <div className="table-container shadow-xs">
          <table>
            <thead>
              <tr>
                <th className="whitespace-nowrap">Mã đơn hàng</th>
                <th className="whitespace-nowrap">Khách hàng</th>
                {showPromotionCol && <th className="whitespace-nowrap">Khuyến mãi / Mã</th>}
                <th className="text-right whitespace-nowrap">Tổng tiền đơn</th>
                <th className="text-right whitespace-nowrap">Tiền giảm</th>
                <th className="text-center whitespace-nowrap">Trạng thái đơn</th>
                <th className="whitespace-nowrap">Thời gian dùng</th>
                <th className="text-center whitespace-nowrap">Lượt dùng</th>
                <th className="text-right whitespace-nowrap">Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {usages.map((u) => {
                const isRestored = u.status === 'Restored';
                const orderInfo = u.orderId;
                const orderIdStr = orderInfo?._id;
                const customerName = u.userId?.fullName || orderInfo?.customer?.fullName || 'Khách vãng lai';
                const customerContact = u.userId?.phone || orderInfo?.customer?.phone || u.userId?.email || '';
                const orderStatusMeta = ORDER_STATUS_META[orderInfo?.status] || {
                  label: orderInfo?.status || '—',
                  cls: 'bg-gray-100 text-gray-600 border-gray-200',
                };
                const isFetchingThis = openingOrderId === orderIdStr;

                return (
                  <tr
                    key={u._id}
                    onClick={() => orderIdStr && handleOpenOrderDetail(u)}
                    className={orderIdStr ? 'cursor-pointer hover:bg-gray-50/90 transition-colors' : ''}
                    title={orderIdStr ? 'Nhấn vào dòng để xem chi tiết đơn hàng' : 'Đơn hàng không còn tồn tại'}
                  >
                    <td className="whitespace-nowrap">
                      <span className="font-mono font-bold text-primary-700 text-xs hover:underline">
                        {orderInfo?.orderCode || 'N/A'}
                      </span>
                    </td>
                    <td>
                      <p className="font-semibold text-gray-900 text-sm whitespace-nowrap">{customerName}</p>
                      {customerContact && (
                        <p className="text-xs text-gray-500 tabular-nums whitespace-nowrap">{customerContact}</p>
                      )}
                    </td>
                    {showPromotionCol && (
                      <td>
                        <p className="font-medium text-gray-900 truncate max-w-[180px] text-sm" title={u.promotionId?.name}>
                          {u.promotionId?.name || 'Khuyến mãi'}
                        </p>
                        {u.promotionId?.code && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded font-mono text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 mt-0.5 whitespace-nowrap">
                            {u.promotionId.code}
                          </span>
                        )}
                      </td>
                    )}
                    <td className="text-right font-semibold text-gray-900 tabular-nums text-sm whitespace-nowrap">
                      {orderInfo?.totalAmount !== undefined ? formatCurrency(orderInfo.totalAmount) : '—'}
                    </td>
                    <td className="text-right font-bold text-rose-600 tabular-nums text-sm whitespace-nowrap">
                      -{formatCurrency(u.discountAmount)}
                    </td>
                    <td className="text-center whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${orderStatusMeta.cls}`}>
                        {orderStatusMeta.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      <p className="text-xs text-gray-700 tabular-nums">
                        {new Date(u.usedAt || orderInfo?.createdAt).toLocaleDateString('vi-VN')}
                      </p>
                      <p className="text-[11px] text-gray-400 tabular-nums">
                        {new Date(u.usedAt || orderInfo?.createdAt).toLocaleTimeString('vi-VN')}
                      </p>
                    </td>
                    <td className="text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                          isRestored
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {isRestored ? 'Đã hoàn lại' : 'Đã sử dụng'}
                      </span>
                    </td>
                    <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      {orderIdStr ? (
                        <button
                          type="button"
                          onClick={() => handleOpenOrderDetail(u)}
                          disabled={Boolean(openingOrderId)}
                          className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all disabled:opacity-50"
                          title="Xem chi tiết đơn hàng"
                        >
                          {isFetchingThis ? (
                            <span className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin inline-block" />
                          ) : (
                            <EyeIcon />
                          )}
                        </button>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs font-medium">
          <span className="text-gray-500">
            Hiển thị trang <span className="font-semibold text-gray-800">{pagination.page}</span> / {pagination.totalPages} ({pagination.total} lượt dùng)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeftIcon />
              <span>Trước</span>
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <span>Sau</span>
              <ChevronRightIcon />
            </button>
          </div>
        </div>
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          zIndexClass="z-[80]"
          onClose={() => setSelectedOrder(null)}
          onStatusUpdated={(updatedOrder) => {
            if (updatedOrder) setSelectedOrder(updatedOrder);
            fetchUsages();
            if (onOrderUpdated) onOrderUpdated(updatedOrder);
          }}
        />
      )}
    </div>
  );
};

export default PromotionUsagesList;

