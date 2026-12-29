import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { updateAdminReturnStatus } from '../../../services/returnApi';
import { buildVietQrUrl } from '../../../utils/bankHelper';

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
  'MBBC Store đã đồng ý yêu cầu trả hàng & hoàn tiền của bạn. Vui lòng đóng gói sản phẩm còn nguyên tem mác và gửi về kho MBBC (Quận 4, TP.HCM). Sau khi nhận và kiểm tra hàng đạt điều kiện, shop sẽ chuyển khoản hoàn tiền trong 1-2 ngày làm việc.';

const ReturnDetailModal = ({ returnItem, onClose, onUpdated }) => {
  const isDamagedReason = ['DEFECTIVE', 'DAMAGED_SHIPPING'].includes(returnItem?.reason);
  const [adminNote, setAdminNote] = useState(returnItem?.adminNote || '');
  const [rejectReason, setRejectReason] = useState(returnItem?.rejectReason || '');
  const [refundTransactionCode, setRefundTransactionCode] = useState(returnItem?.refundTransactionCode || '');
  const [restockItems, setRestockItems] = useState(!isDamagedReason);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [showQr, setShowQr] = useState(true);
  const [qrFailed, setQrFailed] = useState(false);

  const handleCopy = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text || '');
      setCopiedField(field);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  useEffect(() => {
    if (!returnItem) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [returnItem, submitting, onClose]);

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

    if (
      nextStatus === 'COMPLETED' &&
      returnItem.requestType === 'RETURN' &&
      refundTransactionCode.trim().length < 3
    ) {
      setError('Vui lòng nhập mã giao dịch chuyển khoản hoàn tiền (tối thiểu 3 ký tự) trước khi xác nhận hoàn tất.');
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
        refundTransactionCode: nextStatus === 'COMPLETED' ? refundTransactionCode.trim() : undefined,
        restockItems: nextStatus === 'COMPLETED' ? restockItems : undefined,
      });
      if (res.data?.success) {
        onUpdated(res.data.message || 'Cập nhật trạng thái thành công');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể cập nhật trạng thái phiếu trả hàng');
    } finally {
      setSubmitting(false);
    }
  };

  const isLocked = ['CANCELLED', 'COMPLETED', 'REJECTED'].includes(returnItem.status);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5" role="dialog" aria-modal="true">
      {/* Backdrop mờ + bấm ra ngoài để đóng giống ProductDetailModal */}
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-sm animate-fade-in"
        onClick={() => {
          if (!submitting) onClose();
        }}
      />

      <div className="relative z-10 bg-white rounded-xl shadow-2xl border border-gray-100 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">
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

          {/* Thông tin hoàn tiền nếu là RETURN (hiển thị Copy STK, Nội dung CK & mã VietQR giống Xử lý hoàn tiền) */}
          {returnItem.requestType === 'RETURN' && (() => {
            const bank = returnItem.bankInfo || {};
            const hasBank = Boolean(bank.accountNumber && bank.bankName);
            const transferMemo = `Hoan tien ${returnItem.returnCode || ''}`.trim();
            const vietQrUrl =
              hasBank && !qrFailed && returnItem.status !== 'COMPLETED'
                ? buildVietQrUrl({
                    bankName: bank.bankName,
                    accountNumber: bank.accountNumber,
                    accountHolder: bank.accountHolder,
                    amount: returnItem.refundAmount,
                    orderCode: returnItem.returnCode,
                  })
                : null;

            return (
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-200/80">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xs font-bold text-emerald-950 uppercase tracking-wide">
                        Thông tin tài khoản nhận tiền hoàn
                      </h3>
                      {returnItem.status === 'PROCESSING' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-200 text-emerald-900">
                          Sẵn sàng hoàn tiền
                        </span>
                      )}
                    </div>
                    {returnItem.refundTransactionCode && (
                      <p className="text-xs text-emerald-800 mt-1">
                        Mã GD hoàn tiền:{' '}
                        <b className="font-mono text-emerald-950">{returnItem.refundTransactionCode}</b>
                        {returnItem.refundedAt ? ` • Lúc ${formatDate(returnItem.refundedAt)}` : ''}
                      </p>
                    )}
                    {returnItem.status === 'COMPLETED' && (
                      <p className={`text-[11px] font-semibold mt-0.5 ${returnItem.restocked ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {returnItem.restocked ? '✓ Đã hoàn nhập lại tồn kho' : '• Hàng lỗi/hư — không nhập lại kho bán'}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-emerald-700 font-medium">
                      {returnItem.status === 'COMPLETED' ? 'Số tiền đã hoàn' : 'Số tiền cần hoàn'}
                    </p>
                    <p className="text-base font-bold font-mono text-emerald-900 tabular-nums">
                      {formatPrice(returnItem.refundAmount)}
                    </p>
                  </div>
                </div>

                {hasBank ? (
                  <div className="bg-white border border-emerald-200/80 rounded-lg p-3.5 flex flex-col md:flex-row gap-4 justify-between items-start">
                    <div className="flex-1 w-full space-y-2 text-xs">
                      <div className="flex items-center justify-between py-1 border-b border-gray-100">
                        <span className="text-gray-500">Ngân hàng:</span>
                        <span className="font-semibold text-gray-900">{bank.bankName}</span>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-gray-100">
                        <span className="text-gray-500">Số tài khoản:</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-gray-900 text-sm">{bank.accountNumber}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(bank.accountNumber, 'acc')}
                            className="px-2 py-0.5 text-[11px] font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded cursor-pointer"
                          >
                            {copiedField === 'acc' ? 'Đã copy' : 'Copy'}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-gray-100">
                        <span className="text-gray-500">Chủ tài khoản:</span>
                        <span className="font-semibold text-gray-900">{bank.accountHolder || '—'}</span>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-gray-100">
                        <span className="text-gray-500">Nội dung CK gợi ý:</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-gray-800">{transferMemo}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(transferMemo, 'memo')}
                            className="px-2 py-0.5 text-[11px] font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded cursor-pointer"
                          >
                            {copiedField === 'memo' ? 'Đã copy' : 'Copy'}
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-gray-400 pt-0.5">
                        Khách hàng đã cung cấp khi tạo phiếu {returnItem.returnCode}
                      </p>
                    </div>

                    {/* Mã VietQR quét nhanh chuyển khoản hoàn tiền */}
                    {vietQrUrl && (
                      <div className="shrink-0 flex flex-col items-center bg-gray-50 border border-gray-200 rounded-lg p-2.5 w-full md:w-44">
                        <div className="flex items-center justify-between w-full mb-1.5">
                          <span className="text-[10px] font-bold uppercase text-gray-600">Quét VietQR</span>
                          <button
                            type="button"
                            onClick={() => setShowQr((v) => !v)}
                            className="text-[10px] text-primary-600 underline cursor-pointer"
                          >
                            {showQr ? 'Ẩn' : 'Hiện'}
                          </button>
                        </div>
                        {showQr && (
                          <img
                            src={vietQrUrl}
                            alt={`VietQR hoàn tiền ${returnItem.returnCode}`}
                            onError={() => setQrFailed(true)}
                            className="w-36 h-auto rounded border border-white shadow-2xs bg-white"
                          />
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                    Phiếu chưa có thông tin số tài khoản ngân hàng.
                  </p>
                )}
              </div>
            );
          })()}

          {/* Khu vực Xác nhận & Phản hồi của Admin */}
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-3">
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
              Xác nhận & Phản hồi từ Quản trị viên
            </h3>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-gray-700">
                  Hướng dẫn / Ghi chú gửi khách hàng (hiển thị trên mục Trả hàng của khách)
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
                placeholder="Nhập hướng dẫn địa chỉ gửi hàng về kho hoặc xác nhận đã chuyển khoản hoàn tiền..."
                className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-indigo-500 disabled:bg-gray-100 resize-none"
              />
            </div>

            {returnItem.status === 'PROCESSING' && returnItem.requestType === 'RETURN' && !showRejectBox && (
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg space-y-2.5">
                <div>
                  <label className="block text-xs font-bold text-emerald-900 mb-1">
                    Mã giao dịch chuyển khoản hoàn tiền cho khách <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    disabled={submitting}
                    value={refundTransactionCode}
                    onChange={(e) => setRefundTransactionCode(e.target.value)}
                    placeholder="Ví dụ: FT26122899123 hoặc MB-REFUND-8337"
                    className="w-full px-3 py-2 text-sm bg-white border border-emerald-300 rounded-lg font-mono font-semibold text-gray-900 focus:outline-none focus:border-emerald-600"
                  />
                  <p className="text-[11px] text-emerald-800 mt-1">
                    Nhập mã tham chiếu ngân hàng sau khi đã chuyển khoản đúng {formatPrice(returnItem.refundAmount)} về STK của khách hàng.
                  </p>
                </div>

                <label className="flex items-start gap-2.5 pt-2 border-t border-emerald-200/80 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={restockItems}
                    disabled={submitting}
                    onChange={(e) => setRestockItems(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-gray-900 block">
                      Hoàn trả số lượng sản phẩm vào tồn kho bán lại
                    </span>
                    <span className={`text-[11px] ${isDamagedReason ? 'text-amber-700' : 'text-emerald-800'}`}>
                      {isDamagedReason
                        ? 'Mặc định bỏ chọn với lý do hàng lỗi / hư hỏng vận chuyển để tránh bán lại hàng lỗi (chọn lại nếu hàng thực tế vẫn còn nguyên tốt).'
                        : 'Hàng còn nguyên tem mác sẽ tự động cộng lại tồn kho đúng Size/Màu và ghi vào Lịch sử kho. Không hoàn lượt voucher vì đơn đã giao.'}
                    </span>
                  </div>
                </label>
              </div>
            )}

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
                  placeholder="Ví dụ: Sản phẩm đã qua sử dụng / quá thời hạn trả hàng 7 ngày..."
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
        <div className="px-6 py-4 border-t border-gray-200 bg-white space-y-2 shrink-0">
          <div className="flex items-center justify-between text-[11px] text-gray-400">
            <span>Quy trình 1 chiều: Chờ duyệt → Đã duyệt → Đã nhận hàng kiểm tra → Hoàn tất (hoặc Từ chối)</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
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
                {(returnItem.status === 'PENDING' || returnItem.status === 'PROCESSING') && showRejectBox ? (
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
                ) : (
                  <>
                    {returnItem.status === 'PENDING' && (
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
                          {submitting ? 'Đang xử lý...' : '✓ Xác nhận đồng ý trả hàng'}
                        </button>
                      </>
                    )}

                    {returnItem.status === 'APPROVED' && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleUpdateStatus('PROCESSING')}
                        title="Bắt buộc xác nhận kho đã nhận bưu phẩm từ khách và đang kiểm tra trước khi hoàn tất"
                        className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                      >
                        {submitting ? 'Đang xử lý...' : 'Đã nhận hàng về kho (Đang kiểm tra)'}
                      </button>
                    )}

                    {returnItem.status === 'PROCESSING' && (
                      <>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => setShowRejectBox(true)}
                          title="Từ chối nếu hàng trả về không đạt điều kiện (đã qua sử dụng, mất tem mác...)"
                          className="px-4 py-2 text-sm font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer"
                        >
                          Từ chối (Không đạt kiểm tra)
                        </button>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleUpdateStatus('COMPLETED')}
                          className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                        >
                          {submitting ? 'Đang xử lý...' : '✓ Xác nhận hoàn tất & hoàn tiền'}
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ReturnDetailModal;
