import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyOrders, createVnpayPaymentUrl } from '../../services/orderApi';
import { getMyReviews } from '../../services/reviewApi';
import { getMyReturns } from '../../services/returnApi';
import { useCart } from '../../context/CartContext';
import { getVariantColorHex } from '../../components/VariantSelect';
import { getPaymentStatusMeta } from '../../utils/bankHelper';
import OrderRefundBankBox from '../../components/customer/OrderRefundBankBox';

// ============================================
// ICONS
// ============================================
const CloseIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const PackageIcon = () => (
  <svg className="w-10 h-10 text-neutral-300" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
  </svg>
);

const RefreshIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
  </svg>
);

// Format VND currency
const formatPrice = (val) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
};

// Format Date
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
    pending: { label: 'Chờ xác nhận', cls: 'bg-amber-100 text-amber-800 border-amber-300' },
    processing: { label: 'Đang xử lý', cls: 'bg-blue-100 text-blue-800 border-blue-300' },
    shipping: { label: 'Đang giao hàng', cls: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
    delivered: { label: 'Giao thành công', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    cancelled: { label: 'Đã hủy', cls: 'bg-red-100 text-red-800 border-red-300' },
  };
  const item = map[status] || { label: status, cls: 'bg-neutral-100 text-neutral-800 border-neutral-300' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase border ${item.cls}`}>
      {item.label}
    </span>
  );
};

const MyOrdersModal = ({ isOpen, onClose, onExploreClick }) => {
  const navigate = useNavigate();
  const { showToast, openReturnRequestModal, setIsMyReturnsOpen } = useCart();
  const [payingOrderId, setPayingOrderId] = useState(null);

  const handlePayWithVnpay = async (ord) => {
    setPayingOrderId(ord._id);
    try {
      const res = await createVnpayPaymentUrl({
        orderId: ord._id,
        orderCode: ord.orderCode,
        returnUrl: `${window.location.origin}/payment/vnpay-return`,
      });
      const paymentUrl = res.data?.data?.paymentUrl;
      if (paymentUrl) {
        window.location.href = paymentUrl;
      } else {
        showToast('Không nhận được đường dẫn thanh toán VNPay');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể khởi tạo thanh toán VNPay');
    } finally {
      setPayingOrderId(null);
    }
  };
  const [orders, setOrders] = useState([]);
  const [reviewedKeys, setReviewedKeys] = useState(new Set());
  const [returnsMap, setReturnsMap] = useState({});
  const [totalReturnsCount, setTotalReturnsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const [orderRes, reviewRes, returnRes] = await Promise.allSettled([
        getMyOrders({ limit: 50 }),
        getMyReviews({ limit: 100 }),
        getMyReturns({ limit: 50 }),
      ]);

      if (orderRes.status === 'fulfilled' && orderRes.value.data?.success) {
        setOrders(orderRes.value.data.data?.orders || []);
      }

      if (reviewRes.status === 'fulfilled' && reviewRes.value.data?.success) {
        const revs = reviewRes.value.data.data?.reviews || [];
        const set = new Set();
        revs.forEach((r) => {
          const ordId = r.orderId?._id ? r.orderId._id.toString() : (r.orderId ? r.orderId.toString() : '');
          const prodId = r.productId?._id ? r.productId._id.toString() : (r.productId ? r.productId.toString() : '');
          if (ordId && prodId) {
            set.add(`${ordId}_${prodId}`);
          }
        });
        setReviewedKeys(set);
      }

      if (returnRes.status === 'fulfilled' && returnRes.value.data?.success) {
        const rets = returnRes.value.data.data?.returns || [];
        setTotalReturnsCount(rets.length);
        const ACTIVE_RETURN_STATUSES = ['PENDING', 'APPROVED', 'PROCESSING', 'COMPLETED'];
        const map = {};
        rets.forEach((r) => {
          const oId = r.orderId?._id ? r.orderId._id.toString() : (r.orderId ? r.orderId.toString() : '');
          if (!oId) return;
          if (!map[oId]) {
            map[oId] = r;
          } else if (ACTIVE_RETURN_STATUSES.includes(r.status) && !ACTIVE_RETURN_STATUSES.includes(map[oId].status)) {
            // Ưu tiên hiển thị phiếu đang hoạt động thay vì phiếu đã hủy/từ chối
            map[oId] = r;
          }
        });
        setReturnsMap(map);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách đơn hàng:', err);
      setError(err.response?.data?.message || 'Không thể tải lịch sử đơn hàng. Vui lòng đăng nhập lại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchOrders();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 md:p-6">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative bg-white w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl border border-neutral-200 z-10 animate-scale-in">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-neutral-900 text-white">
          <div>
            <h3 className="text-sm sm:text-base font-black tracking-[0.16em] uppercase">
              ĐƠN HÀNG CỦA TÔI
            </h3>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              Theo dõi tình trạng đơn hàng & thông tin size, màu sắc đã đặt
            </p>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => {
                onClose();
                setIsMyReturnsOpen(true);
              }}
              className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 bg-white/10 hover:bg-white/20 text-neutral-200 hover:text-white rounded transition-colors flex items-center gap-1.5 border border-white/10"
              title="Xem danh sách yêu cầu đổi trả"
            >
              <span>🔄</span>
              <span className="hidden sm:inline">Đổi / Trả</span>
              {totalReturnsCount > 0 && (
                <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                  {totalReturnsCount}
                </span>
              )}
            </button>
            <button
              onClick={fetchOrders}
              disabled={loading}
              title="Tải lại"
              className="p-1.5 text-neutral-400 hover:text-white transition-colors focus:outline-none"
            >
              <RefreshIcon className={`w-4 h-4 ${loading ? 'animate-spin text-white' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-white transition-colors focus:outline-none"
              aria-label="Đóng modal"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-neutral-50/50">
          {loading ? (
            <div className="py-16 text-center">
              <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                Đang tải đơn hàng...
              </p>
            </div>
          ) : error ? (
            <div className="py-12 text-center">
              <p className="text-sm text-red-600 font-semibold mb-3">{error}</p>
              <button
                onClick={fetchOrders}
                className="px-5 py-2 bg-black text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
              >
                Thử lại
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-16 text-center">
              <div className="flex justify-center mb-4">
                <PackageIcon />
              </div>
              <h4 className="text-sm font-black uppercase tracking-wider text-neutral-900 mb-2">
                BẠN CHƯA CÓ ĐƠN HÀNG NÀO
              </h4>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto mb-6">
                Các sản phẩm bạn đặt mua sẽ hiển thị chi tiết tại đây kèm tình trạng vận chuyển, size và màu sắc.
              </p>
              <button
                onClick={() => {
                  onClose();
                  if (onExploreClick) onExploreClick();
                }}
                className="px-6 py-2.5 bg-black text-white text-xs font-bold tracking-[0.14em] uppercase hover:bg-neutral-800 transition-colors shadow-sm"
              >
                KHÁM PHÁ BỘ SƯU TẬP
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <div
                  key={ord._id}
                  className="bg-white border border-neutral-200 p-4 sm:p-5 shadow-sm hover:border-black transition-colors"
                >
                  {/* Dòng đầu: Mã đơn + Badge trạng thái */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-black text-neutral-900 tracking-wider">
                        {ord.orderCode}
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        • {formatDate(ord.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-neutral-500">
                        {ord.paymentMethod === 'vnpay'
                          ? 'VNPay'
                          : ord.paymentMethod === 'banking'
                            ? 'Chuyển khoản'
                            : 'COD'}:
                      </span>
                      {(() => {
                        const payMeta = getPaymentStatusMeta(ord.paymentStatus);
                        return (
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 border ${payMeta.customerBadge}`}>
                            {payMeta.upperLabel}
                          </span>
                        );
                      })()}
                      {getStatusBadge(ord.status)}
                    </div>
                  </div>

                  {/* Danh sách sản phẩm của đơn */}
                  <div className="py-3 divide-y divide-neutral-100">
                    {ord.items?.map((it, idx) => {
                      const itemImg =
                        it.image ||
                        it.product?.image ||
                        (Array.isArray(it.product?.images) && it.product.images[0]) ||
                        '';

                      return (
                        <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          {/* Hình ảnh mặt hàng */}
                          <div className="w-13 h-13 sm:w-14 sm:h-14 bg-neutral-100 border border-neutral-200 rounded shrink-0 overflow-hidden flex items-center justify-center">
                            {itemImg ? (
                              <img
                                src={itemImg}
                                alt={it.name || 'Sản phẩm'}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            ) : (
                              <div className="text-[10px] text-neutral-400 font-bold uppercase">MBBC</div>
                            )}
                          </div>

                          {/* Thông tin sản phẩm & Biến thể */}
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-neutral-900 truncate uppercase tracking-tight">
                              {it.name || it.product?.name || 'Sản phẩm'}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1.5">
                              {it.size && (
                                <span className="inline-block px-2 py-0.5 bg-neutral-100 text-neutral-800 text-[10px] font-bold tracking-wider rounded border border-neutral-200">
                                  Size: {it.size}
                                </span>
                              )}
                              {it.color && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-neutral-100 text-neutral-800 text-[10px] font-bold tracking-wider rounded border border-neutral-200">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-neutral-300 shadow-2xs shrink-0"
                                    style={{ backgroundColor: getVariantColorHex(it.color) }}
                                  />
                                  <span>Màu: {it.color}</span>
                                </span>
                              )}
                              <span className="text-[11px] font-semibold text-neutral-500">
                                SL: x{it.quantity}
                              </span>
                            </div>
                          </div>

                          {/* Giá tiền & Nút đánh giá */}
                          <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                            <div>
                              <p className="font-mono font-bold text-neutral-900 text-sm">
                                {formatPrice(it.total || it.price * it.quantity)}
                              </p>
                              <p className="text-[10px] text-neutral-400">
                                {formatPrice(it.price)}/cái
                              </p>
                            </div>

                            {ord.status === 'delivered' && it.product && (() => {
                              const prodId = it.product?._id ? it.product._id.toString() : (it.product ? it.product.toString() : '');
                              const isItemReviewed = it.isReviewed || reviewedKeys.has(`${ord._id}_${prodId}`);

                              return isItemReviewed ? (
                                <div
                                  className="px-2.5 py-1 bg-neutral-100 border border-neutral-300 text-neutral-600 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 select-none"
                                  title="Bạn đã gửi đánh giá cho sản phẩm này"
                                >
                                  <span className="text-emerald-600 font-bold">✓</span>
                                  <span>ĐÃ ĐÁNH GIÁ</span>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    navigate(`/product/${prodId}`);
                                    setTimeout(() => {
                                      document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' });
                                    }, 200);
                                  }}
                                  className="px-2.5 py-1 bg-black hover:bg-neutral-800 text-white text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center gap-1 shadow-2xs"
                                >
                                  <span className="text-amber-400">★</span>
                                  <span>Đánh giá</span>
                                </button>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Thông tin nhận hàng & Tổng thanh toán */}
                  <div className="pt-3 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3 bg-neutral-50/70 -mx-4 -mb-4 sm:-mx-5 sm:-mb-5 p-3 sm:px-5">
                    <div className="text-[11px] text-neutral-600 space-y-0.5">
                      <p>
                        <span className="font-semibold text-neutral-800">Người nhận:</span>{' '}
                        {ord.customer?.fullName} ({ord.customer?.phone})
                      </p>
                      <p className="text-neutral-500 truncate max-w-md">
                        <span className="font-semibold text-neutral-800">Địa chỉ:</span>{' '}
                        {ord.customer?.address || '—'}
                      </p>
                      {ord.notes && (
                        <p className="text-neutral-500 italic">
                          <span className="font-semibold text-neutral-800">Ghi chú:</span> {ord.notes}
                        </p>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-[10px] text-neutral-500 uppercase font-bold tracking-wider">
                        Tổng tiền thanh toán
                      </p>
                      <p className="font-mono text-base font-black text-black">
                        {formatPrice(ord.totalAmount)}
                      </p>
                      {ord.shippingFee > 0 && (
                        <p className="text-[10px] text-neutral-400">
                          (Đã gồm phí ship GHN: {formatPrice(ord.shippingFee)})
                        </p>
                      )}
                    </div>

                    {/* Nút thanh toán lại VNPay nếu đơn chưa thanh toán */}
                    {ord.paymentStatus === 'unpaid' &&
                      (ord.paymentMethod === 'vnpay' || ord.paymentMethod === 'banking') &&
                      ord.status !== 'cancelled' && (
                        <div className="w-full pt-2.5 mt-2 border-t border-neutral-200/80 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-amber-700 font-medium">
                            Đơn hàng đang chờ thanh toán trực tuyến qua VNPay
                          </span>
                          <button
                            type="button"
                            disabled={payingOrderId === ord._id}
                            onClick={() => handlePayWithVnpay(ord)}
                            className="px-3.5 py-1.5 bg-[#005baa] hover:bg-[#004687] disabled:opacity-60 text-white text-[10px] font-bold uppercase tracking-wider transition-colors shadow-2xs cursor-pointer"
                          >
                            {payingOrderId === ord._id ? 'Đang chuyển hướng...' : 'Thanh toán VNPay ngay'}
                          </button>
                        </div>
                      )}

                    {/* Khung cung cấp STK & theo dõi hoàn tiền cho đơn đã hủy có thanh toán trước */}
                    <OrderRefundBankBox
                      order={ord}
                      showToast={showToast}
                      onOrderUpdated={(updatedOrder) => {
                        setOrders((prev) =>
                          prev.map((item) => (item._id === updatedOrder._id ? { ...item, ...updatedOrder } : item))
                        );
                      }}
                    />

                    {/* Thanh thao tác Đổi / Trả dành cho đơn đã giao thành công */}
                    {ord.status === 'delivered' && (
                      <div className="w-full pt-2.5 mt-2 border-t border-neutral-200/80 flex flex-wrap items-center justify-between gap-2">
                        {returnsMap[ord._id] ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Đổi / Trả:</span>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                setIsMyReturnsOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-neutral-100 border border-neutral-300 text-[10px] font-bold uppercase tracking-wider text-neutral-800 transition-colors shadow-2xs"
                            >
                              <span>Phiếu {returnsMap[ord._id].returnCode}</span>
                              <span className="text-neutral-400">•</span>
                              <span className="text-blue-600 font-bold">
                                {returnsMap[ord._id].status === 'PENDING'
                                  ? 'CHỜ DUYỆT'
                                  : returnsMap[ord._id].status === 'APPROVED'
                                  ? 'ĐÃ DUYỆT'
                                  : returnsMap[ord._id].status === 'PROCESSING'
                                  ? 'ĐANG XỬ LÝ'
                                  : returnsMap[ord._id].status === 'COMPLETED'
                                  ? 'HOÀN TẤT'
                                  : returnsMap[ord._id].status === 'REJECTED'
                                  ? 'TỪ CHỐI'
                                  : 'ĐÃ HỦY'}
                              </span>
                              <span>➔</span>
                            </button>
                          </div>
                        ) : (
                          <div className="text-[11px] text-neutral-400 italic">
                            * Hỗ trợ đổi size / trả hàng hoàn tiền
                          </div>
                        )}

                        {(!returnsMap[ord._id] ||
                          returnsMap[ord._id].status === 'CANCELLED' ||
                          returnsMap[ord._id].status === 'REJECTED') && (
                          <button
                            type="button"
                            onClick={() => openReturnRequestModal(ord)}
                            className="px-3.5 py-1.5 bg-neutral-900 hover:bg-black text-white text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                          >
                            <span>🔄</span>
                            <span>{returnsMap[ord._id] ? 'Tạo yêu cầu Đổi / Trả mới' : 'Yêu cầu Đổi / Trả'}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-neutral-200 bg-white flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-neutral-900 text-white text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors"
          >
            ĐÓNG
          </button>
        </div>

      </div>
    </div>
  );
};

export default MyOrdersModal;
