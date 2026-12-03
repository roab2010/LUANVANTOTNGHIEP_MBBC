import { useState } from 'react';
import { updateAdminReturnStatus } from '../../../services/returnApi';

const CloseIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const formatPrice = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);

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

const REASON_LABELS = {
  DEFECTIVE: 'Hàng lỗi do sản xuất (rách, bung chỉ, bẩn, lỗi in)',
  WRONG_SIZE: 'Mặc không vừa size',
  WRONG_ITEM: 'Shop giao nhầm mẫu hoặc sai màu',
  DAMAGED_SHIPPING: 'Hư hỏng trong quá trình vận chuyển',
  NOT_AS_DESCRIBED: 'Không đúng mô tả / hình ảnh',
  OTHER: 'Lý do khác',
};

const STATUS_BADGE = {
  PENDING: { label: 'Chờ duyệt', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  APPROVED: { label: 'Đã duyệt (Đồng ý)', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  PROCESSING: { label: 'Đang kiểm tra kho', cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  COMPLETED: { label: 'Đã hoàn tất', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  REJECTED: { label: 'Đã từ chối', cls: 'bg-red-100 text-red-800 border-red-200' },
  CANCELLED: { label: 'Khách đã hủy', cls: 'bg-gray-100 text-gray-600 border-gray-200' },
};

const DEFAULT_APPROVE_NOTE =
  'MBBC Store đã đồng ý yêu cầu đổi/trả của bạn. Vui lòng đóng gói sản phẩm còn nguyên tem mác và gửi về kho MBBC (Quận 4, TP.HCM). Sau khi nhận hàng, shop sẽ tiến hành gửi hàng mới / hoàn tiền trong 1-2 ngày làm việc.';

const ReturnDetailModal = ({ returnItem, onClose, onUpdated }) => {
  const [adminNote, setAdminNote] = useState(returnItem?.adminNote || '');
  const [rejectReason, setRejectReason] = useState(returnItem?.rejectReason || '');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!returnItem) return null;

  const badge = STATUS_BADGE[returnItem.status] || {
    label: returnItem.status,
    cls: 'bg-gray-100 text-gray-700 border-gray-200',
  };

  const handleUpdateStatus = async (nextStatus) => {
    setError('');
    if (nextStatus === 'REJECTED' && rejectReason.trim().length < 3) {
      setError('Vui lòng nhập lý do từ chối (tối thiểu 3 ký tự) để khách hàng nắm thông tin.');
      return;
    }

    const noteToSend =
      nextStatus === 'APPROVED' && !adminNote.trim() ? DEFAULT_APPROVE_NOTE : adminNote.trim();

    setSubmitting(true);
    try {
      const res = await updateAdminReturnStatus(returnItem._id, {
        status: nextStatus,
        adminNote: noteToSend,
        rejectReason: nextStatus === 'REJECTED' ? rejectReason.trim() : returnItem.rejectReason || '',
      });
      if (res.data?.success) {
        onUpdated(res.data.message || 'Cập nhật trạng thái thành công');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể cập nhật trạng thái phiếu đổi trả');
    } finally {
      setSubmitting(false);
    }
  };

  const isLocked = returnItem.status === 'CANCELLED' || returnItem.status === 'COMPLETED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50 shrink-0">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-base font-bold text-gray-900 font-mono">{returnItem.returnCode}</h2>
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                {returnItem.requestType === 'EXCHANGE' ? 'Đổi hàng / Size' : 'Trả hàng & Hoàn tiền'}
              </span>
              <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${badge.cls}`}>
                {badge.label}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Đơn gốc: <span className="font-mono font-semibold text-gray-800">#{returnItem.orderId?.orderCode || '—'}</span>
              {' • '}Ngày gửi: {formatDate(returnItem.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
            aria-label="Đóng"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 font-medium">
              {error}
            </div>
          )}

          {/* Thông tin khách hàng */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200 text-sm">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Khách hàng</p>
              <p className="font-semibold text-gray-900">
                {returnItem.customerContact?.fullName || returnItem.userId?.fullName || '—'}
              </p>
              <p className="text-gray-600 text-xs mt-0.5">
                SĐT: {returnItem.customerContact?.phone || returnItem.userId?.phone || '—'}
              </p>
              {returnItem.userId?.email && (
                <p className="text-gray-500 text-xs">Email: {returnItem.userId.email}</p>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Địa chỉ nhận / thu hồi</p>
              <p className="text-gray-700 text-xs leading-relaxed">
                {returnItem.customerContact?.address || '—'}
              </p>
            </div>
          </div>

          {/* Danh sách sản phẩm đổi trả */}
          <div>
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2.5">
              Sản phẩm yêu cầu {returnItem.requestType === 'EXCHANGE' ? 'đổi' : 'trả'} ({returnItem.items?.length || 0})
            </h3>
            <div className="border border-gray-200 rounded-lg divide-y divide-gray-100">
              {(returnItem.items || []).map((it, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded border border-gray-200 bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {it.image ? (
                        <img src={it.image} alt={it.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-[10px] font-bold text-gray-400">MBBC</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{it.name}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mt-0.5">
                        {it.size && <span>Size cũ: <b className="text-gray-800">{it.size}</b></span>}
                        {it.color && <span>Màu: <b className="text-gray-800">{it.color}</b></span>}
                        <span>SL: x{it.quantity}</span>
                      </div>
                      {returnItem.requestType === 'EXCHANGE' && it.exchangeSize && (
                        <span className="inline-block mt-1 px-2 py-0.5 text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded">
                          Đổi sang size: {it.exchangeSize}
                          {it.exchangeColor ? ` (${it.exchangeColor})` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold text-gray-900">
                      {formatPrice((it.price || 0) * (it.quantity || 1))}
                    </p>
                    <p className="text-[11px] text-gray-400">{formatPrice(it.price)}/sp</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Lý do & Ảnh minh chứng */}
          <div className="p-4 bg-white rounded-lg border border-gray-200 space-y-2.5 text-sm">
            <p>
              <span className="font-semibold text-gray-700">Lý do: </span>
              <span className="text-gray-900">{REASON_LABELS[returnItem.reason] || returnItem.reason}</span>
            </p>
            <p className="text-gray-700 whitespace-pre-line">
              <span className="font-semibold">Mô tả chi tiết: </span>
              {returnItem.reasonDetail}
            </p>

            {returnItem.images && returnItem.images.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                  Ảnh minh chứng ({returnItem.images.length} ảnh — bấm vào ảnh để xem lớn)
                </p>
                <div className="flex flex-wrap gap-2">
                  {returnItem.images.map((url, i) => (
                    <a
                      key={i}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="w-16 h-16 rounded border border-gray-200 overflow-hidden hover:opacity-80 transition-opacity"
                    >
                      <img src={url} alt={`minh-chung-${i + 1}`} className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Thông tin hoàn tiền nếu là RETURN */}
          {returnItem.requestType === 'RETURN' && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-emerald-800 uppercase mb-0.5">
                  Thông tin tài khoản nhận tiền hoàn
                </p>
                <p className="text-emerald-900">
                  {returnItem.bankInfo?.bankName || '—'} — <b className="font-mono">{returnItem.bankInfo?.accountNumber || '—'}</b> ({returnItem.bankInfo?.accountHolder || '—'})
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-emerald-700 font-medium">Số tiền dự kiến hoàn</p>
                <p className="text-base font-bold font-mono text-emerald-900">
                  {formatPrice(returnItem.refundAmount)}
                </p>
              </div>
            </div>
          )}

          {/* Khu vực Xác nhận & Phản hồi của Admin */}
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-3">
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
              Xác nhận & Phản hồi từ Quản trị viên
            </h3>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-gray-700">
                  Hướng dẫn / Ghi chú gửi khách hàng (hiển thị trên mục Đổi/Trả của khách)
                </label>
                {!isLocked && !adminNote && (
                  <button
                    type="button"
                    onClick={() => setAdminNote(DEFAULT_APPROVE_NOTE)}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    Điền mẫu hướng dẫn gửi hàng
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                disabled={isLocked || submitting}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Nhập hướng dẫn địa chỉ gửi hàng về kho hoặc xác nhận đã hoàn tiền / gửi hàng mới..."
                className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500 disabled:bg-gray-100 resize-none"
              />
            </div>

            {(showRejectBox || returnItem.status === 'REJECTED') && (
              <div>
                <label className="block text-xs font-semibold text-red-700 mb-1">
                  Lý do từ chối <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={2}
                  disabled={isLocked || submitting}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Ví dụ: Sản phẩm đã qua sử dụng / quá thời hạn đổi trả 7 ngày..."
                  className="w-full px-3 py-2 text-sm bg-white border border-red-300 rounded-lg focus:outline-none focus:border-red-500 disabled:bg-gray-100 resize-none"
                />
              </div>
            )}

            {returnItem.processedBy && (
              <p className="text-xs text-gray-500">
                Cập nhật lần cuối bởi <b className="text-gray-700">{returnItem.processedBy.fullName}</b> lúc{' '}
                {formatDate(returnItem.processedAt)}
              </p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-gray-200 bg-white flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Đóng
          </button>

          {!isLocked && (
            <div className="flex flex-wrap items-center gap-2">
              {returnItem.status === 'PENDING' && !showRejectBox && (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setShowRejectBox(true)}
                    className="px-4 py-2 text-sm font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors"
                  >
                    Từ chối
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleUpdateStatus('APPROVED')}
                    className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors"
                  >
                    {submitting ? 'Đang xử lý...' : '✓ Xác nhận đồng ý đổi/trả'}
                  </button>
                </>
              )}

              {returnItem.status === 'PENDING' && showRejectBox && (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setShowRejectBox(false);
                      setError('');
                    }}
                    className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900"
                  >
                    Quay lại
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleUpdateStatus('REJECTED')}
                    className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg transition-colors"
                  >
                    {submitting ? 'Đang xử lý...' : 'Xác nhận từ chối'}
                  </button>
                </>
              )}

              {returnItem.status === 'APPROVED' && (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleUpdateStatus('PROCESSING')}
                    className="px-4 py-2 text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors"
                  >
                    Đã nhận hàng về kho
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleUpdateStatus('COMPLETED')}
                    className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg transition-colors"
                  >
                    ✓ Hoàn tất đổi/trả
                  </button>
                </>
              )}

              {returnItem.status === 'PROCESSING' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleUpdateStatus('COMPLETED')}
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg transition-colors"
                >
                  {submitting ? 'Đang xử lý...' : '✓ Xác nhận hoàn tất đổi/trả'}
                </button>
              )}

              {returnItem.status === 'REJECTED' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleUpdateStatus('APPROVED')}
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors"
                >
                  Duyệt lại (Đồng ý đổi/trả)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReturnDetailModal;
