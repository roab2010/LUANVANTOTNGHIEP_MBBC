import { useState } from 'react';
import {
  submitRefundBankInfo,
  confirmOrderRefund,
  updateOrderStatus,
} from '../../../services/orderApi';
import { VIETNAM_BANKS, buildVietQrUrl } from '../../../utils/bankHelper';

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

const getInitialBankForm = (bankInfo = {}) => {
  const existingName = bankInfo?.bankName || '';
  const matched = VIETNAM_BANKS.find(
    (b) => b.code !== 'OTHER' && (b.code === bankInfo?.bankCode || b.name === existingName)
  );
  if (matched) {
    return {
      selectedBank: matched.code,
      customBankName: '',
      accountNumber: bankInfo?.accountNumber || '',
      accountHolder: bankInfo?.accountHolder || '',
    };
  }
  if (existingName) {
    return {
      selectedBank: 'OTHER',
      customBankName: existingName,
      accountNumber: bankInfo?.accountNumber || '',
      accountHolder: bankInfo?.accountHolder || '',
    };
  }
  return {
    selectedBank: 'VCB',
    customBankName: '',
    accountNumber: '',
    accountHolder: '',
  };
};

const OrderRefundSection = ({ order, onOrderUpdated }) => {
  const refundDetails = order.refundDetails || {};
  const bankInfo = refundDetails.bankInfo || {};
  const hasBankInfo = Boolean(bankInfo.accountNumber && bankInfo.bankName);
  const refundAmount = refundDetails.amount > 0 ? refundDetails.amount : order.totalAmount || 0;

  const [editingBank, setEditingBank] = useState(false);
  const [bankForm, setBankForm] = useState(() => getInitialBankForm(bankInfo));
  const [transactionRef, setTransactionRef] = useState('');
  const [refundNote, setRefundNote] = useState('');
  const [legacyReason, setLegacyReason] = useState('');
  const [showQr, setShowQr] = useState(true);
  const [qrFailed, setQrFailed] = useState(false);
  const [copiedField, setCopiedField] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (order.status !== 'cancelled' || order.paymentStatus === 'unpaid') {
    return null;
  }

  const handleCopy = async (text, fieldKey) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldKey);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      // Fallback không cần báo lỗi nếu trình duyệt chặn clipboard
    }
  };

  // Xử lý đơn cũ đã hủy trước khi có tính năng hoàn tiền (status=cancelled, paymentStatus=paid)
  const handleMoveToRefundPending = async () => {
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await updateOrderStatus(order._id, {
        status: 'cancelled',
        paymentStatus: 'refund_pending',
        cancelReason: legacyReason.trim() || 'Đơn hàng đã hủy sau khi thanh toán',
      });
      const updated = res.data?.data?.order;
      if (updated) onOrderUpdated(updated);
      setSuccessMsg('Đã chuyển đơn sang trạng thái Chờ hoàn tiền và gửi thông báo cho khách.');
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể chuyển trạng thái chờ hoàn tiền');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveBankInfo = async (e) => {
    e.preventDefault();
    const chosen = VIETNAM_BANKS.find((b) => b.code === bankForm.selectedBank);
    const resolvedName =
      bankForm.selectedBank === 'OTHER'
        ? bankForm.customBankName.trim()
        : chosen?.name || '';
    const resolvedCode = bankForm.selectedBank === 'OTHER' ? '' : bankForm.selectedBank;

    if (!resolvedName) {
      setError('Vui lòng nhập tên ngân hàng');
      return;
    }
    if (!bankForm.accountNumber.trim()) {
      setError('Vui lòng nhập số tài khoản');
      return;
    }
    if (!bankForm.accountHolder.trim()) {
      setError('Vui lòng nhập tên chủ tài khoản');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await submitRefundBankInfo(order._id, {
        bankCode: resolvedCode,
        bankName: resolvedName,
        accountNumber: bankForm.accountNumber.trim(),
        accountHolder: bankForm.accountHolder.trim(),
      });
      const updated = res.data?.data?.order;
      if (updated) onOrderUpdated(updated);
      setEditingBank(false);
      setQrFailed(false);
      setSuccessMsg('Đã lưu thông tin tài khoản nhận hoàn tiền.');
    } catch (err) {
      setError(err.response?.data?.message || 'Lưu thông tin tài khoản thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRefund = async (e) => {
    e.preventDefault();
    if (!transactionRef.trim()) {
      setError('Vui lòng nhập mã giao dịch / số tham chiếu chuyển khoản');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await confirmOrderRefund(order._id, {
        transactionRef: transactionRef.trim(),
        note: refundNote.trim(),
      });
      const updated = res.data?.data?.order;
      if (updated) onOrderUpdated(updated);
      setTransactionRef('');
      setRefundNote('');
      setSuccessMsg('Đã xác nhận hoàn tiền thành công và gửi email thông báo cho khách hàng.');
    } catch (err) {
      setError(err.response?.data?.message || 'Xác nhận hoàn tiền thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  // 1. Trường hợp đơn cũ: Đã hủy nhưng vẫn ở trạng thái Đã thanh toán
  if (order.paymentStatus === 'paid') {
    return (
      <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-orange-900">
              Đơn hàng đã hủy nhưng đang ở trạng thái "Đã thanh toán"
            </p>
            <p className="text-xs text-orange-800 mt-0.5">
              Khách hàng đã thanh toán <strong>{formatPrice(order.totalAmount)}</strong>. Chuyển sang quy trình{' '}
              <strong>Chờ hoàn tiền</strong> để khách cung cấp STK và theo dõi hoàn tiền.
            </p>
          </div>
        </div>

        {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={legacyReason}
            onChange={(e) => setLegacyReason(e.target.value)}
            placeholder="Lý do hủy / hoàn tiền (tuỳ chọn)..."
            className="flex-1 h-9 px-3 bg-white border border-orange-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:border-orange-500"
          />
          <button
            type="button"
            disabled={submitting}
            onClick={handleMoveToRefundPending}
            className="h-9 px-4 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors shrink-0"
          >
            {submitting ? 'Đang xử lý...' : 'Chuyển sang Chờ hoàn tiền'}
          </button>
        </div>
      </div>
    );
  }

  // 2. Trường hợp đã hoàn tiền xong
  if (order.paymentStatus === 'refunded') {
    return (
      <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-600 text-white">
              ✓ Đã hoàn tiền
            </span>
            <span className="text-sm font-bold text-sky-950 tabular-nums">
              {formatPrice(refundAmount)}
            </span>
          </div>
          <span className="text-xs text-sky-700">
            Hoàn lúc: <strong>{formatDate(refundDetails.refundedAt)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-white/80 p-3 rounded-lg border border-sky-100">
          <div>
            <span className="text-gray-500">Ngân hàng:</span>{' '}
            <span className="font-semibold text-gray-900">{bankInfo.bankName || '—'}</span>
          </div>
          <div>
            <span className="text-gray-500">Số tài khoản:</span>{' '}
            <span className="font-mono font-semibold text-gray-900">{bankInfo.accountNumber || '—'}</span>
          </div>
          <div>
            <span className="text-gray-500">Chủ tài khoản:</span>{' '}
            <span className="font-semibold text-gray-900">{bankInfo.accountHolder || '—'}</span>
          </div>
          <div>
            <span className="text-gray-500">Mã GD hoàn tiền:</span>{' '}
            <span className="font-mono font-bold text-sky-800">{refundDetails.transactionRef || '—'}</span>
          </div>
          {refundDetails.reason && (
            <div className="sm:col-span-2">
              <span className="text-gray-500">Lý do hủy:</span>{' '}
              <span className="text-gray-800">{refundDetails.reason}</span>
            </div>
          )}
          {refundDetails.note && (
            <div className="sm:col-span-2">
              <span className="text-gray-500">Ghi chú hoàn tiền:</span>{' '}
              <span className="text-gray-800">{refundDetails.note}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. Trường hợp đang chờ hoàn tiền (refund_pending)
  const vietQrUrl =
    hasBankInfo && !qrFailed
      ? buildVietQrUrl({
          bankCode: bankInfo.bankCode,
          bankName: bankInfo.bankName,
          accountNumber: bankInfo.accountNumber,
          accountHolder: bankInfo.accountHolder,
          amount: refundAmount,
          orderCode: order.orderCode,
        })
      : null;

  return (
    <div className="p-4 bg-orange-50/70 border border-orange-200 rounded-xl space-y-4">
      {/* Header khu vực hoàn tiền */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-orange-200/80">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-orange-950">Xử lý hoàn tiền thủ công</h3>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                hasBankInfo
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {hasBankInfo ? 'Sẵn sàng hoàn tiền' : 'Chờ khách cung cấp STK'}
            </span>
          </div>
          {refundDetails.reason && (
            <p className="text-xs text-orange-900/80 mt-1">
              Lý do hủy: <span className="font-medium">{refundDetails.reason}</span>
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="text-[11px] text-orange-700 font-medium">Số tiền cần hoàn</p>
          <p className="text-base font-bold text-orange-700 tabular-nums">{formatPrice(refundAmount)}</p>
        </div>
      </div>

      {error && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-700 font-medium">
          {successMsg}
        </div>
      )}

      {/* Phần A: Thông tin tài khoản nhận tiền của khách */}
      <div className="bg-white border border-orange-200/80 rounded-lg p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-700">
            1. Tài khoản ngân hàng nhận tiền của khách
          </p>
          {!editingBank && (
            <button
              type="button"
              onClick={() => {
                setBankForm(getInitialBankForm(bankInfo));
                setEditingBank(true);
                setError('');
              }}
              className="text-xs font-semibold text-primary-600 hover:text-primary-800 underline"
            >
              {hasBankInfo ? 'Sửa STK' : 'Admin nhập hộ STK'}
            </button>
          )}
        </div>

        {editingBank ? (
          <form onSubmit={handleSaveBankInfo} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Ngân hàng *</label>
                <select
                  value={bankForm.selectedBank}
                  onChange={(e) => setBankForm((prev) => ({ ...prev, selectedBank: e.target.value }))}
                  className="w-full h-9 px-2.5 bg-white border border-gray-300 rounded-lg text-xs text-gray-900 focus:outline-none focus:border-primary-500"
                >
                  {VIETNAM_BANKS.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              {bankForm.selectedBank === 'OTHER' && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Tên ngân hàng khác *</label>
                  <input
                    type="text"
                    value={bankForm.customBankName}
                    onChange={(e) => setBankForm((prev) => ({ ...prev, customBankName: e.target.value }))}
                    placeholder="VD: Eximbank, Nam A Bank..."
                    className="w-full h-9 px-2.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Số tài khoản *</label>
                <input
                  type="text"
                  value={bankForm.accountNumber}
                  onChange={(e) => setBankForm((prev) => ({ ...prev, accountNumber: e.target.value }))}
                  placeholder="Nhập số tài khoản..."
                  className="w-full h-9 px-2.5 border border-gray-300 rounded-lg text-xs font-mono focus:outline-none focus:border-primary-500"
                />
              </div>

              <div className={bankForm.selectedBank === 'OTHER' ? '' : 'sm:col-span-2'}>
                <label className="block text-xs font-medium text-gray-700 mb-1">Tên chủ tài khoản (không dấu) *</label>
                <input
                  type="text"
                  value={bankForm.accountHolder}
                  onChange={(e) =>
                    setBankForm((prev) => ({ ...prev, accountHolder: e.target.value.toUpperCase() }))
                  }
                  placeholder="VD: NGUYEN KIM CHI"
                  className="w-full h-9 px-2.5 border border-gray-300 rounded-lg text-xs uppercase focus:outline-none focus:border-primary-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setEditingBank(false)}
                className="h-8 px-3 text-xs font-medium border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-8 px-3.5 text-xs font-semibold bg-gray-900 hover:bg-black text-white rounded-lg disabled:opacity-60"
              >
                {submitting ? 'Đang lưu...' : 'Lưu tài khoản'}
              </button>
            </div>
          </form>
        ) : hasBankInfo ? (
          <div className="flex flex-col md:flex-row gap-4 items-start">
            <div className="flex-1 space-y-1.5 text-xs w-full">
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-500">Ngân hàng:</span>
                <span className="font-semibold text-gray-900">{bankInfo.bankName}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-500">Số tài khoản:</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-gray-900 text-sm">{bankInfo.accountNumber}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(bankInfo.accountNumber, 'acc')}
                    className="px-2 py-0.5 text-[11px] font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded"
                  >
                    {copiedField === 'acc' ? 'Đã copy' : 'Copy'}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-500">Chủ tài khoản:</span>
                <span className="font-semibold text-gray-900">{bankInfo.accountHolder}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-gray-500">Nội dung CK gợi ý:</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-gray-800">Hoan tien {order.orderCode}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(`Hoan tien ${order.orderCode}`, 'memo')}
                    className="px-2 py-0.5 text-[11px] font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded"
                  >
                    {copiedField === 'memo' ? 'Đã copy' : 'Copy'}
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-gray-400 pt-1">
                Nguồn: {bankInfo.submittedBy === 'admin' ? 'Admin nhập hộ' : 'Khách hàng gửi trên web'} •{' '}
                {formatDate(bankInfo.submittedAt)}
              </p>
            </div>

            {/* Mã VietQR quét nhanh chuyển khoản */}
            {vietQrUrl && (
              <div className="shrink-0 flex flex-col items-center bg-gray-50 border border-gray-200 rounded-lg p-2.5 w-full md:w-44">
                <div className="flex items-center justify-between w-full mb-1.5">
                  <span className="text-[10px] font-bold uppercase text-gray-600">Quét VietQR</span>
                  <button
                    type="button"
                    onClick={() => setShowQr((v) => !v)}
                    className="text-[10px] text-primary-600 underline"
                  >
                    {showQr ? 'Ẩn' : 'Hiện'}
                  </button>
                </div>
                {showQr && (
                  <img
                    src={vietQrUrl}
                    alt={`VietQR hoàn tiền ${order.orderCode}`}
                    onError={() => setQrFailed(true)}
                    className="w-36 h-auto rounded border border-white shadow-2xs bg-white"
                  />
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1">
            <p className="font-semibold">Khách hàng chưa cung cấp số tài khoản nhận hoàn tiền.</p>
            <p className="text-amber-800">
              Khách có thể tự điền trong mục <strong>Đơn hàng của tôi</strong>, hoặc Admin gọi/nhắn Zalo tới{' '}
              <strong className="font-mono">{order.customer?.phone || '—'}</strong> rồi bấm{' '}
              <strong>"Admin nhập hộ STK"</strong> ở trên.
            </p>
          </div>
        )}
      </div>

      {/* Phần B: Form xác nhận đã chuyển khoản hoàn tiền */}
      <form
        onSubmit={handleConfirmRefund}
        className="bg-white border border-orange-200/80 rounded-lg p-3.5 space-y-3"
      >
        <p className="text-xs font-bold uppercase tracking-wide text-gray-700">
          2. Xác nhận sau khi đã chuyển khoản hoàn tiền
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Mã giao dịch / Số tham chiếu ngân hàng *
            </label>
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              disabled={!hasBankInfo || submitting}
              placeholder="VD: FT26352019283..."
              className="w-full h-9 px-3 border border-gray-300 rounded-lg text-xs font-mono disabled:bg-gray-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Ghi chú hoàn tiền (tuỳ chọn)
            </label>
            <input
              type="text"
              value={refundNote}
              onChange={(e) => setRefundNote(e.target.value)}
              disabled={!hasBankInfo || submitting}
              placeholder="VD: Đã CK qua Vietcombank lúc 11:15..."
              className="w-full h-9 px-3 border border-gray-300 rounded-lg text-xs disabled:bg-gray-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-[11px] text-gray-500">
            {hasBankInfo
              ? 'Sau khi xác nhận, trạng thái sẽ chuyển sang "Đã hoàn tiền" và tự gửi email cho khách.'
              : 'Cần có thông tin STK của khách trước khi xác nhận hoàn tiền.'}
          </p>
          <button
            type="submit"
            disabled={!hasBankInfo || submitting || !transactionRef.trim()}
            className="h-9 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg transition-colors"
          >
            {submitting ? 'Đang xác nhận...' : 'Xác nhận đã hoàn tiền'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default OrderRefundSection;
