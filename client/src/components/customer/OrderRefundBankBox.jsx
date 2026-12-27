import { useState } from 'react';
import { submitRefundBankInfo } from '../../services/orderApi';
import { VIETNAM_BANKS } from '../../utils/bankHelper';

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

const getInitialForm = (bankInfo = {}) => {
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

const OrderRefundBankBox = ({ order, onOrderUpdated, showToast }) => {
  const refundDetails = order.refundDetails || {};
  const bankInfo = refundDetails.bankInfo || {};
  const hasBankInfo = Boolean(bankInfo.accountNumber && bankInfo.bankName);
  const refundAmount = refundDetails.amount > 0 ? refundDetails.amount : order.totalAmount || 0;

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(() => getInitialForm(bankInfo));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (
    order.status !== 'cancelled' ||
    (order.paymentStatus !== 'refund_pending' && order.paymentStatus !== 'refunded')
  ) {
    return null;
  }

  // Trường hợp đã hoàn tiền thành công
  if (order.paymentStatus === 'refunded') {
    return (
      <div className="w-full mt-2.5 p-3 bg-sky-50 border border-sky-200 text-xs space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-sky-900 uppercase tracking-wider text-[11px]">
            ✓ ĐÃ HOÀN TIỀN THÀNH CÔNG ({formatPrice(refundAmount)})
          </span>
          <span className="text-[11px] text-sky-700">
            {formatDate(refundDetails.refundedAt)}
          </span>
        </div>
        <div className="text-[11px] text-sky-900/90 flex flex-wrap gap-x-4 gap-y-1">
          <span>
            Ngân hàng: <strong>{bankInfo.bankName || '—'}</strong>
          </span>
          <span>
            STK: <strong className="font-mono">{bankInfo.accountNumber || '—'}</strong>
          </span>
          <span>
            Chủ TK: <strong>{bankInfo.accountHolder || '—'}</strong>
          </span>
          {refundDetails.transactionRef && (
            <span>
              Mã GD: <strong className="font-mono text-sky-950">{refundDetails.transactionRef}</strong>
            </span>
          )}
        </div>
        {refundDetails.note && (
          <p className="text-[11px] text-sky-800 italic">Ghi chú từ shop: {refundDetails.note}</p>
        )}
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const chosen = VIETNAM_BANKS.find((b) => b.code === form.selectedBank);
    const bankName =
      form.selectedBank === 'OTHER' ? form.customBankName.trim() : chosen?.name || '';
    const bankCode = form.selectedBank === 'OTHER' ? '' : form.selectedBank;

    if (!bankName) {
      setError('Vui lòng nhập tên ngân hàng');
      return;
    }
    if (!form.accountNumber.trim()) {
      setError('Vui lòng nhập số tài khoản ngân hàng');
      return;
    }
    if (!form.accountHolder.trim()) {
      setError('Vui lòng nhập tên chủ tài khoản');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await submitRefundBankInfo(order._id, {
        bankCode,
        bankName,
        accountNumber: form.accountNumber.trim(),
        accountHolder: form.accountHolder.trim(),
      });
      const updated = res.data?.data?.order;
      setIsEditing(false);
      if (updated && onOrderUpdated) {
        onOrderUpdated(updated);
      }
      if (showToast) {
        showToast('Đã gửi thông tin tài khoản nhận hoàn tiền!');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể lưu thông tin tài khoản, vui lòng thử lại');
    } finally {
      setSubmitting(false);
    }
  };

  // Trường hợp đang chờ hoàn tiền (refund_pending)
  return (
    <div className="w-full mt-2.5 p-3.5 bg-orange-50 border border-orange-200 text-xs space-y-2.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="font-bold text-orange-950 uppercase tracking-wider text-[11px]">
            Đơn hàng đã hủy — Chờ hoàn tiền {formatPrice(refundAmount)}
          </p>
          {refundDetails.reason && (
            <p className="text-[11px] text-orange-800">
              Lý do hủy: <span className="font-medium">{refundDetails.reason}</span>
            </p>
          )}
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={() => {
              setForm(getInitialForm(bankInfo));
              setError('');
              setIsEditing(true);
            }}
            className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-bold uppercase tracking-wider transition-colors shrink-0 cursor-pointer"
          >
            {hasBankInfo ? 'Cập nhật STK' : 'Nhập tài khoản nhận hoàn tiền'}
          </button>
        )}
      </div>

      {!isEditing && !hasBankInfo && (
        <p className="text-[11px] text-orange-900">
          Vui lòng cung cấp thông tin tài khoản ngân hàng của bạn để M.B.B.C tiến hành chuyển khoản hoàn tiền trong thời gian sớm nhất.
        </p>
      )}

      {!isEditing && hasBankInfo && (
        <div className="p-2.5 bg-white border border-orange-200/80 space-y-1 text-[11px]">
          <p className="font-semibold text-emerald-700">
            ✓ Đã gửi thông tin tài khoản — Shop đang xử lý hoàn tiền cho bạn
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-neutral-700">
            <span>
              Ngân hàng: <strong className="text-neutral-900">{bankInfo.bankName}</strong>
            </span>
            <span>
              STK: <strong className="font-mono text-neutral-900">{bankInfo.accountNumber}</strong>
            </span>
            <span>
              Chủ TK: <strong className="text-neutral-900">{bankInfo.accountHolder}</strong>
            </span>
          </div>
        </div>
      )}

      {isEditing && (
        <form onSubmit={handleSubmit} className="p-3 bg-white border border-orange-200 space-y-2.5">
          {error && (
            <p className="text-[11px] text-red-600 font-semibold bg-red-50 border border-red-200 px-2.5 py-1.5">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                Ngân hàng *
              </label>
              <select
                value={form.selectedBank}
                onChange={(e) => setForm((prev) => ({ ...prev, selectedBank: e.target.value }))}
                className="w-full h-9 px-2.5 bg-white border border-neutral-300 text-xs text-neutral-900 focus:outline-none focus:border-black"
              >
                {VIETNAM_BANKS.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {form.selectedBank === 'OTHER' && (
              <div>
                <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                  Tên ngân hàng khác *
                </label>
                <input
                  type="text"
                  value={form.customBankName}
                  onChange={(e) => setForm((prev) => ({ ...prev, customBankName: e.target.value }))}
                  placeholder="VD: Eximbank, Nam A Bank..."
                  className="w-full h-9 px-2.5 border border-neutral-300 text-xs focus:outline-none focus:border-black"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                Số tài khoản *
              </label>
              <input
                type="text"
                value={form.accountNumber}
                onChange={(e) => setForm((prev) => ({ ...prev, accountNumber: e.target.value }))}
                placeholder="Nhập chính xác số tài khoản..."
                className="w-full h-9 px-2.5 border border-neutral-300 text-xs font-mono focus:outline-none focus:border-black"
              />
            </div>

            <div className={form.selectedBank === 'OTHER' ? '' : 'sm:col-span-2'}>
              <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                Tên chủ tài khoản (viết in hoa không dấu) *
              </label>
              <input
                type="text"
                value={form.accountHolder}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, accountHolder: e.target.value.toUpperCase() }))
                }
                placeholder="VD: NGUYEN KIM CHI"
                className="w-full h-9 px-2.5 border border-neutral-300 text-xs uppercase focus:outline-none focus:border-black"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setIsEditing(false)}
              className="px-3.5 py-1.5 bg-white border border-neutral-300 text-neutral-700 text-[11px] font-bold uppercase tracking-wider hover:bg-neutral-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 bg-black hover:bg-neutral-800 disabled:opacity-60 text-white text-[11px] font-bold uppercase tracking-wider cursor-pointer"
            >
              {submitting ? 'Đang gửi...' : 'Gửi tài khoản hoàn tiền'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default OrderRefundBankBox;
