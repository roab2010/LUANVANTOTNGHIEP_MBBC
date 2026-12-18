import { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { verifyVnpayReturn, createVnpayPaymentUrl } from '../../services/orderApi';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import StoreHeader from '../../components/common/StoreHeader';
import StoreModals from '../../components/common/StoreModals';

const formatPrice = (val) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
};

const formatVnpayDateDisplay = (payDateStr) => {
  if (!payDateStr || String(payDateStr).length !== 14) return payDateStr || '—';
  const s = String(payDateStr);
  return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)} ${s.slice(8, 10)}:${s.slice(10, 12)}:${s.slice(12, 14)}`;
};

const VnpayReturnPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setIsMyOrdersOpen, showToast } = useCart();
  const { isAuthenticated } = useAuth();

  const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'failed'
  const [message, setMessage] = useState('Đang xác thực kết quả giao dịch VNPay...');
  const [resultData, setResultData] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const verifiedRef = useRef(false);

  useEffect(() => {
    if (verifiedRef.current) return;
    verifiedRef.current = true;

    const queryObj = Object.fromEntries(searchParams.entries());
    if (!queryObj.vnp_TxnRef || !queryObj.vnp_SecureHash) {
      setStatus('failed');
      setMessage('Không tìm thấy thông tin giao dịch VNPay hợp lệ.');
      return;
    }

    const verify = async () => {
      try {
        const res = await verifyVnpayReturn(queryObj);
        setResultData(res.data?.data || null);
        if (res.data?.isPaid) {
          setStatus('success');
          setMessage(res.data?.message || 'Thanh toán VNPay thành công!');
        } else {
          setStatus('failed');
          setMessage(res.data?.message || 'Giao dịch thanh toán chưa hoàn tất.');
        }
      } catch (err) {
        setStatus('failed');
        setMessage(
          err.response?.data?.message || 'Không thể xác thực giao dịch VNPay. Vui lòng kiểm tra trong Đơn hàng của tôi.'
        );
      }
    };

    verify();
  }, [searchParams]);

  const handleRetryPayment = async () => {
    const order = resultData?.order;
    if (!order?._id) return;
    setRetrying(true);
    try {
      const res = await createVnpayPaymentUrl({
        orderId: order._id,
        orderCode: order.orderCode,
        returnUrl: `${window.location.origin}/payment/vnpay-return`,
      });
      const paymentUrl = res.data?.data?.paymentUrl;
      if (paymentUrl) {
        window.location.href = paymentUrl;
      } else {
        showToast('Không thể tạo liên kết thanh toán VNPay');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể khởi tạo lại giao dịch VNPay');
    } finally {
      setRetrying(false);
    }
  };

  const order = resultData?.order;
  const vnpay = resultData?.vnpay;

  return (
    <div className="min-h-screen bg-[#fafafa] text-black font-['Montserrat',sans-serif] flex flex-col">
      <StoreHeader />

      <main className="flex-1 flex items-center justify-center px-4 py-28 sm:py-32">
        <div className="w-full max-w-lg bg-white border border-neutral-200 shadow-lg p-6 sm:p-8 space-y-6">
          {status === 'loading' && (
            <div className="text-center py-8 space-y-4">
              <div className="w-10 h-10 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto" />
              <div>
                <h1 className="text-sm font-black uppercase tracking-[0.2em]">ĐANG XÁC THỰC VNPAY</h1>
                <p className="text-xs text-neutral-500 mt-1.5">{message}</p>
              </div>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-5">
              <div className="text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-600 text-white mx-auto flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-700">
                    VNPAY PAYMENT CONFIRMED
                  </span>
                  <h1 className="text-base sm:text-lg font-black uppercase tracking-[0.14em] mt-1">
                    THANH TOÁN THÀNH CÔNG
                  </h1>
                  <p className="text-xs text-neutral-500 mt-1">{message}</p>
                </div>
              </div>

              {order && (
                <div className="p-4 bg-neutral-50 border border-neutral-200 text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Mã đơn hàng:</span>
                    <span className="font-mono font-bold text-black">{order.orderCode}</span>
                  </div>
                  {vnpay?.transactionNo && (
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Mã giao dịch VNPay:</span>
                      <span className="font-mono font-bold text-black">{vnpay.transactionNo}</span>
                    </div>
                  )}
                  {vnpay?.bankCode && (
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Ngân hàng / Ví:</span>
                      <span className="font-semibold text-black">{vnpay.bankCode}</span>
                    </div>
                  )}
                  {vnpay?.payDate && (
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Thời gian thanh toán:</span>
                      <span className="font-medium text-black">{formatVnpayDateDisplay(vnpay.payDate)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-neutral-200">
                    <span className="text-neutral-600 font-bold">Số tiền đã thanh toán:</span>
                    <span className="font-mono font-black text-emerald-700 text-sm">
                      {formatPrice(order.totalAmount)}
                    </span>
                  </div>
                </div>
              )}

              {!isAuthenticated && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2">
                  Lưu ý: Bạn đặt đơn này khi chưa đăng nhập nên đơn không nằm trong mục <strong>Đơn hàng của tôi</strong>. Hãy giữ lại mã đơn <strong>{order?.orderCode}</strong> để đối chiếu khi nhận hàng.
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => setIsMyOrdersOpen(true)}
                    className="flex-1 py-3 border border-black text-black hover:bg-neutral-100 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
                  >
                    ĐƠN HÀNG CỦA TÔI
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="flex-1 py-3 border border-black text-black hover:bg-neutral-100 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
                  >
                    ĐĂNG NHẬP TÀI KHOẢN
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="flex-1 py-3 bg-black hover:bg-neutral-800 text-white text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
                >
                  TIẾP TỤC MUA SẮM
                </button>
              </div>
            </div>
          )}

          {status === 'failed' && (
            <div className="space-y-5">
              <div className="text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-red-600 text-white mx-auto flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-red-600">
                    VNPAY PAYMENT INCOMPLETE
                  </span>
                  <h1 className="text-base sm:text-lg font-black uppercase tracking-[0.14em] mt-1">
                    THANH TOÁN CHƯA HOÀN TẤT
                  </h1>
                  <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">{message}</p>
                </div>
              </div>

              {order && (
                <div className="p-4 bg-amber-50/70 border border-amber-200 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Mã đơn hàng:</span>
                    <span className="font-mono font-bold text-black">{order.orderCode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Tổng thanh toán:</span>
                    <span className="font-mono font-bold text-black">{formatPrice(order.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Trạng thái:</span>
                    <span className="font-bold text-amber-800">Chưa thanh toán</span>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                {order && order.paymentStatus === 'unpaid' && order.status !== 'cancelled' && (
                  <button
                    type="button"
                    disabled={retrying}
                    onClick={handleRetryPayment}
                    className="w-full py-3 bg-[#005baa] hover:bg-[#004687] disabled:opacity-60 text-white text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
                  >
                    {retrying ? 'ĐANG CHUYỂN HƯỚNG VNPAY...' : 'THỬ THANH TOÁN LẠI QUA VNPAY'}
                  </button>
                )}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  {isAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => setIsMyOrdersOpen(true)}
                      className="flex-1 py-3 border border-black text-black hover:bg-neutral-100 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
                    >
                      ĐƠN HÀNG CỦA TÔI
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate('/login')}
                      className="flex-1 py-3 border border-black text-black hover:bg-neutral-100 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
                    >
                      ĐĂNG NHẬP TÀI KHOẢN
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="flex-1 py-3 bg-black hover:bg-neutral-800 text-white text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
                  >
                    VỀ TRANG CHỦ
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <StoreModals />
    </div>
  );
};

export default VnpayReturnPage;

