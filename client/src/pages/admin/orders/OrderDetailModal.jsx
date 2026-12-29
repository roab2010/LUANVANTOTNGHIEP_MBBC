import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { updateOrderStatus, updateOrderAdminNote } from '../../../services/orderApi';
import { getVariantColorHex } from '../../../components/VariantSelect';
import { getPaymentStatusMeta } from '../../../utils/bankHelper';
import OrderRefundSection from './OrderRefundSection';

// ============================================
// ICONS
// ============================================
const CloseIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const formatPrice = (val) => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(val || 0);
};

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

const getStatusBadge = (status) => {
  const map = {
    pending: { label: 'Chờ xác nhận', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    processing: { label: 'Đang xử lý', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
    shipping: { label: 'Đang giao hàng', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    delivered: { label: 'Giao thành công', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    cancelled: { label: 'Đã hủy', cls: 'bg-red-50 text-red-700 border-red-200' },
  };
  const item = map[status] || { label: status, cls: 'bg-gray-100 text-gray-700 border-gray-200' };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${item.cls}`}>
      {item.label}
    </span>
  );
};

const ALLOWED_ORDER_TRANSITIONS = {
  pending: ['processing', 'cancelled'],
  processing: ['shipping', 'cancelled'],
  shipping: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

const ADMIN_CANCEL_PRESETS = [
  'Hết hàng / thiếu số lượng tồn kho thực tế',
  'Không liên hệ được khách hàng để xác nhận / giao hàng',
  'Khách hàng liên hệ yêu cầu hủy đơn',
  'Thông tin người nhận / địa chỉ giao hàng không hợp lệ',
];

const ADMIN_NOTE_PRESETS = [
  'Đã gọi xác nhận đơn với khách',
  'Khách hẹn giao giờ hành chính',
  'Ưu tiên đóng gói & gửi hàng sớm',
  'Kiểm tra kỹ size/màu trước khi xuất kho',
];

const OrderDetailModal = ({ order, onClose, onStatusUpdated, zIndexClass = 'z-[70]' }) => {
  const [orderData, setOrderData] = useState(order);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showCancelPrompt, setShowCancelPrompt] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [adminNoteInput, setAdminNoteInput] = useState(order?.adminNote || '');
  const [savingNote, setSavingNote] = useState(false);
  const [noteMessage, setNoteMessage] = useState('');

  useEffect(() => {
    setOrderData(order);
    setShowCancelPrompt(false);
    setCancelReason('');
    setAdminNoteInput(order?.adminNote || '');
    setNoteMessage('');
    setError('');
  }, [order]);

  const currentStatus = orderData.status;
  const paymentStatus = orderData.paymentStatus;
  const payMeta = getPaymentStatusMeta(paymentStatus);
  const isRefunded = paymentStatus === 'refunded';
  const allowedNextStatuses = ALLOWED_ORDER_TRANSITIONS[currentStatus] || [];
  const isTerminalOrderStatus = currentStatus === 'delivered' || currentStatus === 'cancelled';

  const applyOrderUpdate = (updatedOrder) => {
    if (updatedOrder) {
      setOrderData(updatedOrder);
    }
    onStatusUpdated(updatedOrder);
  };

  const handleUpdateStatus = async (newStatus, extraPayload = {}) => {
    // Mọi thao tác Hủy đơn của Admin (cả COD lẫn VNPay) đều bắt buộc xác nhận & nhập lý do hủy
    if (newStatus === 'cancelled' && !extraPayload.confirmedCancel) {
      setShowCancelPrompt(true);
      setError('');
      return;
    }

    if (newStatus === 'cancelled' && (!extraPayload.cancelReason || extraPayload.cancelReason.trim().length < 3)) {
      setError('Vui lòng nhập lý do hủy đơn (tối thiểu 3 ký tự) để khách hàng nắm rõ thông tin.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const payload = {
        status: newStatus,
      };
      if (newStatus === 'delivered') {
        payload.paymentStatus = 'paid';
      }
      if (extraPayload.cancelReason) {
        payload.cancelReason = extraPayload.cancelReason;
      }

      const res = await updateOrderStatus(orderData._id, payload);
      const updated = res.data?.data?.order;
      setShowCancelPrompt(false);
      setCancelReason('');
      applyOrderUpdate(updated || { ...orderData, status: newStatus });
    } catch (err) {
      const msg = err.response?.data?.message || 'Cập nhật trạng thái thất bại';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAdminNote = async () => {
    const trimmed = adminNoteInput.trim();
    if (trimmed.length > 1000) {
      setError('Ghi chú nội bộ tối đa 1000 ký tự');
      return;
    }

    setSavingNote(true);
    setNoteMessage('');
    setError('');
    try {
      const res = await updateOrderAdminNote(orderData._id, { adminNote: trimmed });
      if (res.data?.success && res.data.data?.order) {
        applyOrderUpdate(res.data.data.order);
        setAdminNoteInput(res.data.data.order.adminNote || '');
        setNoteMessage('✓ Đã lưu ghi chú nội bộ');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể lưu ghi chú nội bộ');
    } finally {
      setSavingNote(false);
    }
  };

  const isNoteChanged = adminNoteInput.trim() !== (orderData.adminNote || '').trim();

  const itemsSubtotal =
    orderData.subtotal ||
    orderData.items?.reduce((s, it) => s + (it.total || it.price * it.quantity), 0) ||
    0;

  return createPortal(
    <div className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-3 sm:p-5`}>
      <div className="fixed inset-0 bg-black/45 backdrop-blur-sm animate-fade-in" onClick={() => !loading && onClose()} />

      <div className="relative bg-white rounded-[var(--radius-md)] shadow-[var(--shadow-modal)] w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden z-10 animate-scale-in">
        {/* Header */}
        <div className="bg-white shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-lg font-bold text-gray-900 tracking-tight">{orderData.orderCode}</h2>
            {getStatusBadge(currentStatus)}
            {(paymentStatus === 'refund_pending' || paymentStatus === 'refunded') && (
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${payMeta.modalBadge}`}>
                {payMeta.label}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
        {error && (
          <div className="mx-6 mt-4 p-3 bg-danger-50 border border-red-200 rounded-lg text-sm text-danger-700">
            {error}
          </div>
        )}

        <div className="p-6 space-y-6">
          {/* Thông tin đặt hàng & khách hàng */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-xl">
            <div>
              <p className="text-xs text-gray-400 font-medium uppercase mb-1">Khách hàng</p>
              <p className="text-sm font-semibold text-gray-900">{orderData.customer?.fullName}</p>
              <p className="text-sm text-gray-600 mt-0.5">SĐT: {orderData.customer?.phone}</p>
              <p className="text-sm text-gray-600 mt-0.5">Địa chỉ: {orderData.customer?.address || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium uppercase mb-1">Thông tin đơn</p>
              <p className="text-sm text-gray-600">
                Thời gian: <span className="font-medium text-gray-800">{formatDate(orderData.createdAt)}</span>
              </p>
              <p className="text-sm text-gray-600 mt-0.5">
                Phương thức:{' '}
                <span className="font-medium text-gray-800">
                  {orderData.paymentMethod === 'vnpay'
                    ? 'Thanh toán trực tuyến (VNPay)'
                    : orderData.paymentMethod === 'banking'
                      ? 'Chuyển khoản'
                      : 'Thanh toán khi nhận (COD)'}
                </span>
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm text-gray-600">Thanh toán:</span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${payMeta.modalBadge}`}>
                  {payMeta.label}
                </span>
              </div>
              {orderData.paymentDetails?.transactionNo && (
                <p className="text-xs text-gray-500 mt-1">
                  Mã GD VNPay:{' '}
                  <span className="font-mono font-semibold text-gray-800">
                    {orderData.paymentDetails.transactionNo}
                  </span>
                  {orderData.paymentDetails.bankCode ? ` (${orderData.paymentDetails.bankCode})` : ''}
                </p>
              )}
            </div>
          </div>

          {/* Khu vực xử lý hoàn tiền cho đơn đã hủy có thanh toán trước */}
          <OrderRefundSection order={orderData} onOrderUpdated={applyOrderUpdate} />

          {/* Ghi chú của khách hàng (Công khai giữa khách & shop) */}
          {orderData.notes && (
            <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-lg text-sm text-blue-900">
              <span className="font-semibold">Ghi chú của khách hàng:</span> {orderData.notes}
            </div>
          )}

          {/* Ghi chú xử lý nội bộ (Chỉ Admin xem, ẩn khỏi khách hàng) */}
          <div className="p-4 bg-amber-50/50 border border-amber-200/90 rounded-xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                  Ghi chú xử lý nội bộ
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-amber-100 text-amber-800 border border-amber-300">
                  Chỉ Admin xem
                </span>
              </div>
              {orderData.adminNoteUpdatedAt && (
                <span className="text-[11px] text-amber-800/80">
                  Cập nhật lúc {formatDate(orderData.adminNoteUpdatedAt)}
                  {orderData.adminNoteUpdatedBy ? ` bởi ${orderData.adminNoteUpdatedBy}` : ''}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ADMIN_NOTE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={savingNote}
                  onClick={() => {
                    setAdminNoteInput(preset);
                    setNoteMessage('');
                  }}
                  className="px-2 py-0.5 text-[11px] bg-white hover:bg-amber-100/70 text-amber-900 border border-amber-200 rounded-md transition-colors cursor-pointer"
                >
                  + {preset}
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              maxLength={1000}
              disabled={savingNote}
              value={adminNoteInput}
              onChange={(e) => {
                setAdminNoteInput(e.target.value);
                setNoteMessage('');
              }}
              placeholder="Ví dụ: Đã gọi xác nhận với khách, khách hẹn nhận sau 17h..."
              className="w-full px-3 py-2 text-xs bg-white border border-amber-200 rounded-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-amber-500 resize-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="text-[11px] text-gray-500 tabular-nums">
                  {adminNoteInput.length}/1000 ký tự
                </span>
                {noteMessage && (
                  <span className="text-xs font-semibold text-emerald-700">{noteMessage}</span>
                )}
              </div>
              <button
                type="button"
                disabled={savingNote || !isNoteChanged}
                onClick={handleSaveAdminNote}
                className="h-8 px-3.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                {savingNote ? 'Đang lưu...' : 'Lưu ghi chú nội bộ'}
              </button>
            </div>
          </div>

          {/* Danh sách sản phẩm */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-2">Chi tiết sản phẩm</h3>
            <div className="border border-gray-200 rounded-lg overflow-hidden shadow-2xs">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 text-xs">
                    <th className="py-2.5 px-4 text-left font-semibold">Sản phẩm</th>
                    <th className="py-2.5 px-4 text-right font-semibold">Đơn giá</th>
                    <th className="py-2.5 px-4 text-center font-semibold">Số lượng</th>
                    <th className="py-2.5 px-4 text-right font-semibold">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {orderData.items?.map((item, idx) => {
                    const itemImg =
                      item.image ||
                      item.product?.image ||
                      (Array.isArray(item.product?.images) && item.product.images[0]) ||
                      '';

                    return (
                      <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-3 px-4 text-gray-900">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-gray-100 border border-gray-200 shrink-0 overflow-hidden flex items-center justify-center">
                              {itemImg ? (
                                <img
                                  src={itemImg}
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">MBBC</span>
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="font-semibold text-gray-900 text-sm leading-snug">
                                {item.name || item.product?.name || 'Sản phẩm'}
                              </p>
                              {(item.size || item.color) && (
                                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                  {item.size && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-gray-100 text-gray-700 border border-gray-200">
                                      Size: {item.size}
                                    </span>
                                  )}
                                  {item.color && (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold bg-gray-50 text-gray-800 border border-gray-200">
                                      <span
                                        className="w-2.5 h-2.5 rounded-full border border-gray-300 shadow-2xs shrink-0"
                                        style={{ backgroundColor: getVariantColorHex(item.color) }}
                                      />
                                      <span>Màu: {item.color}</span>
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right text-gray-600 tabular-nums">{formatPrice(item.price)}</td>
                        <td className="py-3 px-4 text-center font-semibold text-gray-900 tabular-nums">{item.quantity}</td>
                        <td className="py-3 px-4 text-right font-semibold text-gray-900 tabular-nums">
                          {formatPrice(item.total || item.price * item.quantity)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  {(orderData.shippingFee > 0 || orderData.discountAmount > 0) && (
                    <>
                      <tr className="bg-gray-50/60 text-gray-600 text-xs border-t border-gray-200">
                        <td colSpan={3} className="py-2 px-4 text-right font-medium">Tiền hàng:</td>
                        <td className="py-2 px-4 text-right font-medium text-gray-800 tabular-nums">
                          {formatPrice(itemsSubtotal)}
                        </td>
                      </tr>
                      {orderData.discountAmount > 0 && (
                        <tr className="bg-gray-50/60 text-gray-600 text-xs">
                          <td colSpan={3} className="py-2 px-4 text-right font-medium">
                            Giảm giá{orderData.promotion?.code ? ` (${orderData.promotion.code})` : ''}:
                          </td>
                          <td className="py-2 px-4 text-right font-medium text-emerald-600 tabular-nums">
                            -{formatPrice(orderData.discountAmount)}
                          </td>
                        </tr>
                      )}
                      {orderData.shippingFee > 0 && (
                        <tr className="bg-gray-50/60 text-gray-600 text-xs border-b border-gray-200">
                          <td colSpan={3} className="py-2 px-4 text-right font-medium">Phí vận chuyển (GHN):</td>
                          <td className="py-2 px-4 text-right font-medium text-indigo-600 tabular-nums">
                            +{formatPrice(orderData.shippingFee)}
                          </td>
                        </tr>
                      )}
                    </>
                  )}
                  <tr className="bg-gray-50 font-bold text-gray-900">
                    <td colSpan={3} className="py-3 px-4 text-right">Tổng thanh toán:</td>
                    <td className="py-3 px-4 text-right text-base text-teal-600 tabular-nums">
                      {formatPrice(orderData.totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Hiển thị lý do hủy nếu đơn đã hủy */}
          {currentStatus === 'cancelled' && (orderData.cancelReason || orderData.refundDetails?.reason) && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-red-900 uppercase tracking-wider text-[11px]">
                  Thông tin hủy đơn hàng
                </span>
                <span className="text-[11px] text-red-700">
                  {orderData.cancelledBy === 'customer'
                    ? 'Khách hàng tự hủy'
                    : orderData.cancelledBy === 'system'
                      ? 'Hệ thống tự động hủy (quá hạn)'
                      : 'Quản trị viên hủy'}
                  {orderData.cancelledAt ? ` • ${formatDate(orderData.cancelledAt)}` : ''}
                </span>
              </div>
              <p className="text-red-900">
                <span className="font-semibold">Lý do:</span> {orderData.cancelReason || orderData.refundDetails?.reason}
              </p>
            </div>
          )}

          {/* Hộp xác nhận hủy đơn bắt buộc nhập lý do (áp dụng cho cả COD lẫn VNPay) */}
          {showCancelPrompt && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-3 animate-slide-down">
              <div>
                <p className="text-sm font-bold text-red-900">
                  {paymentStatus === 'paid'
                    ? `Xác nhận hủy đơn hàng đã thanh toán (${formatPrice(orderData.totalAmount)})`
                    : `Xác nhận hủy đơn hàng #${orderData.orderCode}`}
                </p>
                <p className="text-xs text-red-800 mt-1">
                  {paymentStatus === 'paid'
                    ? 'Đơn hàng sẽ chuyển sang trạng thái Đã hủy và Chờ hoàn tiền. Hệ thống sẽ hoàn tồn kho, hoàn lượt voucher và gửi email nhắc khách nhập STK nhận tiền hoàn.'
                    : 'Đơn hàng sẽ chuyển sang trạng thái Đã hủy (không thể khôi phục), tự động hoàn tồn kho và hoàn lượt voucher. Khách hàng sẽ nhìn thấy lý do hủy này.'}
                </p>
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-red-900">
                  Lý do hủy đơn <span className="text-red-600">*</span> (hiển thị cho khách hàng)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ADMIN_CANCEL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCancelReason(preset)}
                      className={`px-2.5 py-1 rounded-md text-[11px] border transition-colors ${
                        cancelReason === preset
                          ? 'bg-red-600 text-white border-red-600 font-semibold'
                          : 'bg-white text-red-900 border-red-200 hover:border-red-400'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Nhập lý do hủy (tối thiểu 3 ký tự)..."
                  className="w-full h-9 px-3 bg-white border border-red-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:border-red-500"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setShowCancelPrompt(false);
                    setCancelReason('');
                  }}
                  className="h-8 px-3.5 text-xs font-medium bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    handleUpdateStatus('cancelled', {
                      confirmedCancel: true,
                      cancelReason: cancelReason.trim(),
                    })
                  }
                  className="h-8 px-4 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-60"
                >
                  {loading
                    ? 'Đang hủy...'
                    : paymentStatus === 'paid'
                      ? 'Xác nhận hủy & Chờ hoàn tiền'
                      : 'Xác nhận hủy đơn'}
                </button>
              </div>
            </div>
          )}

          {/* Thay đổi trạng thái xử lý đơn hàng (1 chiều theo quy trình) */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 className="text-sm font-semibold text-gray-900">Chuyển trạng thái đơn hàng</h3>
              {isRefunded ? (
                <span className="text-xs text-sky-700 font-medium">
                  Đơn hàng đã hoàn tiền, không thể thay đổi trạng thái
                </span>
              ) : currentStatus === 'delivered' ? (
                <span className="text-xs text-emerald-700 font-medium">
                  Đơn đã giao thành công — không thể hoàn tác hay hủy đơn
                </span>
              ) : currentStatus === 'cancelled' ? (
                <span className="text-xs text-red-600 font-medium">
                  Đơn đã hủy — không thể khôi phục lại trạng thái trước đó
                </span>
              ) : (
                <span className="text-[11px] text-gray-400">
                  Quy trình 1 chiều: Chờ xác nhận → Đang xử lý → Đang giao → Giao thành công
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'pending', label: 'Chờ xác nhận', activeCls: 'bg-amber-500 text-white border-amber-500', idleCls: 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50' },
                { key: 'processing', label: 'Đang xử lý', activeCls: 'bg-blue-600 text-white border-blue-600', idleCls: 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50' },
                { key: 'shipping', label: 'Đang giao hàng', activeCls: 'bg-indigo-600 text-white border-indigo-600', idleCls: 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50' },
                { key: 'delivered', label: 'Giao thành công', activeCls: 'bg-emerald-600 text-white border-emerald-600', idleCls: 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50' },
                { key: 'cancelled', label: 'Hủy đơn', activeCls: 'bg-red-600 text-white border-red-600', idleCls: 'bg-white text-red-600 border-red-200 hover:bg-red-50' },
              ].map((st) => {
                const isCurrent = currentStatus === st.key;
                const canTransition = !isRefunded && allowedNextStatuses.includes(st.key);
                const isDisabled = loading || isCurrent || !canTransition;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => handleUpdateStatus(st.key)}
                    disabled={isDisabled}
                    title={
                      isCurrent
                        ? 'Trạng thái hiện tại'
                        : !canTransition
                          ? 'Không thể chuyển sang trạng thái này theo quy trình 1 chiều'
                          : `Chuyển sang ${st.label}`
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      isCurrent
                        ? `${st.activeCls} cursor-default`
                        : canTransition && !loading
                          ? `${st.idleCls} cursor-pointer`
                          : 'bg-gray-50 text-gray-400 border-gray-200 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-4 border-t border-gray-100 shrink-0 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-all"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default OrderDetailModal;
