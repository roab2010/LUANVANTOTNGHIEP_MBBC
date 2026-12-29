import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAdminReturns, updateAdminReturnStatus } from '../../../services/returnApi';
import ReturnDetailModal from './ReturnDetailModal';
import TimeframeFilterBar, { buildTimeframeParams } from '../../../components/admin/TimeframeFilterBar';

const SearchIcon = () => (
  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);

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

const formatPrice = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);

const STATUS_BADGE = {
  PENDING: { label: 'Chờ duyệt', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  APPROVED: { label: 'Đã duyệt', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  PROCESSING: { label: 'Đang kiểm tra', cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  COMPLETED: { label: 'Hoàn tất', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  REJECTED: { label: 'Từ chối', cls: 'bg-red-100 text-red-800 border-red-200' },
  CANCELLED: { label: 'Khách đã hủy', cls: 'bg-gray-100 text-gray-600 border-gray-200' },
};

const ReturnsPage = () => {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || '';
  const [returns, setReturns] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    PENDING: 0,
    APPROVED: 0,
    PROCESSING: 0,
    COMPLETED: 0,
    REJECTED: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [typeFilter, setTypeFilter] = useState('');
  const [timeFilter, setTimeFilter] = useState({ timeframe: 'all', startDate: '', endDate: '' });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [selectedReturn, setSelectedReturn] = useState(null);
  const [quickApprovingId, setQuickApprovingId] = useState(null);
  const [confirmApproveItem, setConfirmApproveItem] = useState(null);

  const fetchReturns = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...buildTimeframeParams(timeFilter),
      };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.requestType = typeFilter;

      const res = await getAdminReturns(params);
      const data = res.data?.data;
      setReturns(data?.returns || []);
      if (data?.counts) setCounts(data.counts);
      if (data?.pagination) setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể tải danh sách yêu cầu đổi trả');
    } finally {
      setLoading(false);
    }
  }, [
    pagination.page,
    pagination.limit,
    search,
    statusFilter,
    typeFilter,
    timeFilter.timeframe,
    timeFilter.startDate,
    timeFilter.endDate,
  ]);

  useEffect(() => {
    fetchReturns();
  }, [fetchReturns]);

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg((prev) => (prev === msg ? '' : prev)), 3500);
  };

  const executeQuickApprove = async (item) => {
    setQuickApprovingId(item._id);
    setError('');
    try {
      const res = await updateAdminReturnStatus(item._id, {
        status: 'APPROVED',
        adminNote:
          'MBBC Store đã đồng ý yêu cầu trả hàng & hoàn tiền của bạn. Vui lòng đóng gói sản phẩm còn nguyên tem mác gửi về kho MBBC (Quận 4, TP.HCM).',
      });
      if (res.data?.success) {
        setConfirmApproveItem(null);
        showSuccess(res.data.message || `Đã duyệt phiếu ${item.returnCode}`);
        fetchReturns();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể duyệt nhanh yêu cầu');
    } finally {
      setQuickApprovingId(null);
    }
  };

  const handleModalUpdated = (msg) => {
    setSelectedReturn(null);
    showSuccess(msg);
    fetchReturns();
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Quản lý Trả hàng &amp; Hoàn tiền</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Tiếp nhận, kiểm tra hàng hoàn về kho và xác nhận chuyển khoản hoàn tiền cho khách hàng
          </p>
        </div>
      </div>

      {/* 4 Thẻ KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase">Tổng phiếu trả hàng</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{counts.total}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-xs">
          <p className="text-xs font-semibold text-amber-700 uppercase">Chờ Admin duyệt</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{counts.PENDING}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-xs">
          <p className="text-xs font-semibold text-blue-700 uppercase">Đã duyệt / Đang xử lý</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">
            {(counts.APPROVED || 0) + (counts.PROCESSING || 0)}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-xs">
          <p className="text-xs font-semibold text-emerald-700 uppercase">Đã hoàn tất</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{counts.COMPLETED}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3 mb-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <div className="absolute left-3 top-1/2 -translate-y-1/2">
              <SearchIcon />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              placeholder="Tìm theo mã phiếu, tên khách, SĐT..."
              className="w-full h-10 pl-9 pr-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-primary-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            className="h-10 px-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-700 focus:outline-none focus:border-primary-500"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="PENDING">Chờ duyệt</option>
            <option value="APPROVED">Đã duyệt (Đồng ý)</option>
            <option value="PROCESSING">Đang kiểm tra kho</option>
            <option value="COMPLETED">Đã hoàn tất</option>
            <option value="REJECTED">Đã từ chối</option>
            <option value="CANCELLED">Khách đã hủy</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            className="h-10 px-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-700 focus:outline-none focus:border-primary-500"
          >
            <option value="">Tất cả hình thức</option>
            <option value="RETURN">Trả hàng &amp; Hoàn tiền</option>
            <option value="EXCHANGE">Đổi hàng (phiếu cũ)</option>
          </select>

          {(search || statusFilter || typeFilter || timeFilter.timeframe !== 'all' || timeFilter.startDate || timeFilter.endDate) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setTypeFilter('');
                setTimeFilter({ timeframe: 'all', startDate: '', endDate: '' });
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="h-10 px-3 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-colors"
            >
              Xóa lọc
            </button>
          )}
        </div>

        <TimeframeFilterBar
          timeframe={timeFilter.timeframe}
          startDate={timeFilter.startDate}
          endDate={timeFilter.endDate}
          onChange={(nextTf) => {
            setTimeFilter(nextTf);
            setPagination((prev) => ({ ...prev, page: 1 }));
          }}
        />
      </div>

      {/* Thông báo thành công / lỗi */}
      {successMsg && (
        <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800 font-medium">
          ✓ {successMsg}
        </div>
      )}
      {error && (
        <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 font-medium">
          {error}
        </div>
      )}

      {/* Bảng danh sách */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton h-14 w-full" />
          ))}
        </div>
      ) : returns.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-700 font-medium text-sm">Chưa có yêu cầu trả hàng &amp; hoàn tiền nào</p>
          <p className="text-gray-400 text-xs mt-1">
            Khi khách hàng gửi yêu cầu trả hàng &amp; hoàn tiền, phiếu sẽ hiển thị tại đây.
          </p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Mã phiếu</th>
                <th>Đơn gốc</th>
                <th>Khách hàng</th>
                <th>Hình thức</th>
                <th>Sản phẩm</th>
                <th className="text-center">Trạng thái</th>
                <th>Ngày gửi</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {returns.map((item) => {
                const badge = STATUS_BADGE[item.status] || {
                  label: item.status,
                  cls: 'bg-gray-100 text-gray-700 border-gray-200',
                };
                const firstItem = item.items?.[0];
                const extraCount = (item.items?.length || 0) - 1;

                return (
                  <tr
                    key={item._id}
                    onClick={() => {
                      if (window.getSelection()?.toString()) return;
                      setSelectedReturn(item);
                    }}
                    className="cursor-pointer hover:bg-gray-50/80 transition-colors"
                    title="Bấm vào dòng để xem chi tiết phiếu đổi/trả"
                  >
                    <td>
                      <span className="font-mono text-xs font-bold text-gray-900">{item.returnCode}</span>
                    </td>
                    <td>
                      <span className="font-mono text-xs text-gray-700">
                        #{item.orderId?.orderCode || '—'}
                      </span>
                    </td>
                    <td>
                      <p className="text-sm font-semibold text-gray-900">
                        {item.customerContact?.fullName || item.userId?.fullName || '—'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {item.customerContact?.phone || item.userId?.phone || '—'}
                      </p>
                    </td>
                    <td>
                      <span
                        className={`inline-block px-2 py-0.5 text-xs font-semibold rounded border ${
                          item.requestType === 'EXCHANGE'
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {item.requestType === 'EXCHANGE' ? 'Đổi hàng' : 'Trả & Hoàn tiền'}
                      </span>
                      {item.requestType === 'RETURN' && item.refundAmount > 0 && (
                        <p className="text-[11px] font-mono text-emerald-700 font-semibold mt-0.5">
                          {formatPrice(item.refundAmount)}
                        </p>
                      )}
                    </td>
                    <td>
                      <p className="text-xs font-medium text-gray-800 max-w-[200px] truncate">
                        {firstItem?.name || '—'}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        SL: x{firstItem?.quantity || 1}
                        {extraCount > 0 ? ` (+${extraCount} SP khác)` : ''}
                      </p>
                    </td>
                    <td className="text-center">
                      <span className={`inline-flex px-2.5 py-0.5 text-xs font-semibold rounded-full border ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td>
                      <span className="text-xs text-gray-500">{formatDate(item.createdAt)}</span>
                    </td>
                    <td>
                      <div
                        className="flex items-center justify-end gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {item.status === 'PENDING' && (
                          <button
                            type="button"
                            disabled={quickApprovingId === item._id}
                            onClick={() => setConfirmApproveItem(item)}
                            className="px-2.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                          >
                            {quickApprovingId === item._id ? '...' : '✓ Duyệt'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedReturn(item)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                        >
                          Chi tiết
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Phân trang */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between mt-5">
          <p className="text-sm text-gray-500">
            Trang {pagination.page} / {pagination.totalPages} ({pagination.total} phiếu)
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
              disabled={pagination.page <= 1}
              className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg disabled:opacity-40"
            >
              <ChevronLeftIcon />
            </button>
            <button
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))
              }
              disabled={pagination.page >= pagination.totalPages}
              className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg disabled:opacity-40"
            >
              <ChevronRightIcon />
            </button>
          </div>
        </div>
      )}

      {/* Modal xem chi tiết & xác nhận */}
      {selectedReturn && (
        <ReturnDetailModal
          returnItem={selectedReturn}
          onClose={() => setSelectedReturn(null)}
          onUpdated={handleModalUpdated}
        />
      )}

      {/* Modal xác nhận duyệt nhanh phiếu đổi/trả */}
      {confirmApproveItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => !quickApprovingId && setConfirmApproveItem(null)}
          />
          <div className="relative bg-white rounded-xl border border-gray-200 shadow-2xl max-w-md w-full p-6 z-10 animate-scale-in space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                  XÁC NHẬN DUYỆT PHIẾU
                </p>
                <h3 className="text-base font-bold text-gray-900 mt-0.5">
                  Đồng ý yêu cầu đổi / trả?
                </h3>
              </div>
            </div>

            <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-lg text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-500">Mã phiếu:</span>
                <span className="font-mono font-bold text-gray-900">{confirmApproveItem.returnCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Khách hàng:</span>
                <span className="font-semibold text-gray-900">
                  {confirmApproveItem.customerContact?.fullName || confirmApproveItem.userId?.fullName || '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Hình thức:</span>
                <span className="font-semibold text-indigo-700">
                  {confirmApproveItem.requestType === 'RETURN' ? 'Trả hàng & Hoàn tiền' : 'Đổi hàng'}
                </span>
              </div>
              <p className="pt-1.5 border-t border-gray-200 text-[11px] text-gray-600 leading-relaxed">
                Hệ thống sẽ chuyển phiếu sang <strong>Đã duyệt</strong> và gửi hướng dẫn đóng gói gửi hàng về kho MBBC cho khách hàng.
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={Boolean(quickApprovingId)}
                onClick={() => setConfirmApproveItem(null)}
                className="h-9 px-4 text-xs font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={Boolean(quickApprovingId)}
                onClick={() => executeQuickApprove(confirmApproveItem)}
                className="h-9 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60 shadow-xs"
              >
                {quickApprovingId ? 'Đang duyệt...' : '✓ Xác nhận duyệt'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReturnsPage;
