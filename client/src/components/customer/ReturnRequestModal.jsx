import React, { useState, useEffect, useRef } from 'react';
import { useCart } from '../../context/CartContext';
import { createReturnRequest, checkReturnEligibility } from '../../services/returnApi';

// ============================================
// ICONS
// ============================================
const CloseIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const PhotoIcon = () => (
  <svg className="w-5 h-5 text-neutral-400" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
  </svg>
);

// Format VND currency
const formatPrice = (val) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
};

// Danh sách ngân hàng phổ biến tại Việt Nam
const POPULAR_BANKS = [
  'Vietcombank',
  'MB Bank (Quân Đội)',
  'Techcombank',
  'ACB (Á Châu)',
  'VietinBank',
  'BIDV',
  'TPBank',
  'VPBank',
  'Sacombank',
  'HDBank',
  'VIB',
  'Ngân hàng khác',
];

// Danh sách các lý do trả hàng & hoàn tiền
const RETURN_REASONS = [
  { value: 'DEFECTIVE', label: 'Hàng lỗi do sản xuất (rách, bẩn, bung chỉ, lỗi in)' },
  { value: 'WRONG_SIZE', label: 'Mặc không vừa size (trả hàng & hoàn tiền để đặt lại size khác)' },
  { value: 'WRONG_ITEM', label: 'Shop giao nhầm mẫu hoặc sai màu sắc' },
  { value: 'DAMAGED_SHIPPING', label: 'Hàng bị hư hỏng / móp méo trong khi vận chuyển' },
  { value: 'NOT_AS_DESCRIBED', label: 'Sản phẩm thực tế khác với hình ảnh / mô tả' },
  { value: 'OTHER', label: 'Lý do khác' },
];

const getItemKey = (item, idx) => {
  const pId = item?.product?._id || item?.product || item?._id || 'item';
  return item?._id ? String(item._id) : `${pId}_${idx}`;
};

const ReturnRequestModal = ({ isOpen, onClose, order, onSuccess }) => {
  const { showToast, setIsMyReturnsOpen } = useCart();

  // State (Chỉ hỗ trợ Trả hàng & Hoàn tiền — muốn đổi size/màu khách trả hàng hoàn tiền rồi đặt đơn mới)
  const [selectedItems, setSelectedItems] = useState({}); // { [itemKey]: { productId, selected, quantity, ... } }
  const [reason, setReason] = useState('DEFECTIVE');
  const [reasonDetail, setReasonDetail] = useState('');
  const [images, setImages] = useState([]); // file objects
  const [imagePreviews, setImagePreviews] = useState([]); // data URLs
  const [bankInfo, setBankInfo] = useState({
    bankName: 'Vietcombank',
    accountNumber: '',
    accountHolder: '',
  });

  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [ineligibleMsg, setIneligibleMsg] = useState('');
  const [invalidField, setInvalidField] = useState('');

  const itemsSectionRef = useRef(null);
  const reasonDetailRef = useRef(null);
  const bankSectionRef = useRef(null);

  // Khi modal mở với đơn hàng cụ thể, khởi tạo dữ liệu trả hàng & hoàn tiền
  useEffect(() => {
    if (isOpen && order?._id) {
      setErrorMsg('');
      setIneligibleMsg('');
      setInvalidField('');
      setReason('DEFECTIVE');
      setReasonDetail('');
      setImages([]);
      setImagePreviews([]);
      setBankInfo({
        bankName: 'Vietcombank',
        accountNumber: '',
        accountHolder: '',
      });

      const initialMap = {};
      (order.items || []).forEach((it, idx) => {
        const pId = String(it.product?._id || it.product || it._id || '');
        const itemKey = getItemKey(it, idx);
        initialMap[itemKey] = {
          productId: pId,
          selected: true,
          quantity: it.quantity || 1,
          maxQuantity: it.quantity || 1,
          price: it.price || 0,
          name: it.name || it.product?.name || 'Sản phẩm',
          image: it.image || it.product?.image || '',
          size: it.size || '',
          color: it.color || '',
        };
      });

      setSelectedItems(initialMap);
      checkEligibility(order._id);
    }
  }, [isOpen, order]);

  const checkEligibility = async (orderId) => {
    setChecking(true);
    try {
      const res = await checkReturnEligibility(orderId);
      if (res.data?.success && res.data.data) {
        if (!res.data.data.eligible) {
          setIneligibleMsg(res.data.data.reason || 'Đơn hàng không đủ điều kiện trả hàng.');
        }
      }
    } catch (err) {
      console.error('Lỗi kiểm tra điều kiện trả hàng:', err);
    } finally {
      setChecking(false);
    }
  };

  // Xử lý chọn/bỏ chọn item
  const handleToggleItem = (itemKey) => {
    setSelectedItems((prev) => ({
      ...prev,
      [itemKey]: {
        ...prev[itemKey],
        selected: !prev[itemKey]?.selected,
      },
    }));
  };

  // Cập nhật số lượng trả cho từng item
  const handleItemQtyChange = (itemKey, newQty) => {
    const qty = parseInt(newQty, 10);
    setSelectedItems((prev) => {
      const item = prev[itemKey];
      if (!item) return prev;
      const validQty = Math.max(1, Math.min(item.maxQuantity, isNaN(qty) ? 1 : qty));
      return {
        ...prev,
        [itemKey]: {
          ...item,
          quantity: validQty,
        },
      };
    });
  };

  // Xử lý chọn ảnh minh chứng (tối đa 5 ảnh)
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const remainingSlots = 5 - images.length;
    if (remainingSlots <= 0) {
      setErrorMsg('Bạn chỉ được chọn tối đa 5 hình ảnh minh chứng');
      return;
    }

    const selectedFiles = files.slice(0, remainingSlots);
    const validFiles = [];
    const validPreviews = [];

    for (const f of selectedFiles) {
      if (f.size > 5 * 1024 * 1024) {
        setErrorMsg(`Ảnh ${f.name} vượt quá dung lượng 5MB`);
        continue;
      }
      validFiles.push(f);
      validPreviews.push(URL.createObjectURL(f));
    }

    setImages((prev) => [...prev, ...validFiles]);
    setImagePreviews((prev) => [...prev, ...validPreviews]);
    e.target.value = '';
  };

  // Xóa ảnh đã chọn
  const handleRemoveImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // Tính tổng tiền hoàn thực tế = tiền hàng sau giảm giá voucher + phí vận chuyển
  const returnedSubtotal = Object.values(selectedItems)
    .filter((it) => it.selected)
    .reduce((sum, it) => sum + (it.price || 0) * (it.quantity || 1), 0);

  const orderSubtotal =
    order?.subtotal > 0
      ? order.subtotal
      : (order?.items || []).reduce((sum, oi) => sum + (oi.price || 0) * (oi.quantity || 1), 0);
  const orderDiscount = order?.discountAmount || order?.promotion?.discountAmount || 0;
  const orderShippingFee = order?.shippingFee || 0;
  const returnRatio = orderSubtotal > 0 ? Math.min(1, returnedSubtotal / orderSubtotal) : 0;
  const allocatedDiscount = Math.round(orderDiscount * returnRatio);
  const allocatedShipping =
    returnedSubtotal > 0
      ? returnRatio >= 1
        ? orderShippingFee
        : Math.round(orderShippingFee * returnRatio)
      : 0;
  const rawEstimatedRefund = Math.max(0, returnedSubtotal - allocatedDiscount + allocatedShipping);
  const estimatedRefundAmount =
    order?.totalAmount > 0 && returnRatio >= 1 ? order.totalAmount : rawEstimatedRefund;

  // Xử lý Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInvalidField('');

    // 1. Kiểm tra có chọn sản phẩm không
    const activeItems = Object.entries(selectedItems)
      .filter(([_, it]) => it.selected)
      .map(([_, it]) => ({
        product: it.productId,
        name: it.name,
        image: it.image,
        size: it.size,
        color: it.color,
        price: it.price,
        quantity: it.quantity,
      }));

    if (activeItems.length === 0) {
      setInvalidField('items');
      setErrorMsg('Vui lòng chọn ít nhất 1 sản phẩm bạn muốn trả hàng & hoàn tiền');
      itemsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    // 2. Validate lý do chi tiết
    if (!reasonDetail.trim() || reasonDetail.trim().length < 5) {
      setInvalidField('reasonDetail');
      setErrorMsg('Vui lòng nhập mô tả chi tiết lý do (tối thiểu 5 ký tự) để nhân viên hỗ trợ nhanh nhất');
      reasonDetailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => reasonDetailRef.current?.focus(), 200);
      return;
    }

    // 3. Validate tài khoản ngân hàng nhận tiền hoàn
    if (!bankInfo.bankName.trim() || !bankInfo.accountNumber.trim() || !bankInfo.accountHolder.trim()) {
      setInvalidField('bankInfo');
      setErrorMsg('Vui lòng điền đầy đủ thông tin tài khoản ngân hàng để nhận tiền hoàn');
      bankSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('orderId', order._id);
      formData.append('requestType', 'RETURN');
      formData.append('reason', reason);
      formData.append('reasonDetail', reasonDetail.trim());
      formData.append('items', JSON.stringify(activeItems));
      formData.append('bankInfo', JSON.stringify(bankInfo));

      // Đính kèm các file ảnh
      images.forEach((imgFile) => {
        formData.append('images', imgFile);
      });

      const res = await createReturnRequest(formData);

      if (res.data?.success) {
        showToast('Gửi yêu cầu trả hàng & hoàn tiền thành công!');
        if (onSuccess) onSuccess(res.data.data);
        onClose();
        // Mở popup theo dõi yêu cầu của tôi
        setTimeout(() => {
          setIsMyReturnsOpen(true);
        }, 300);
      }
    } catch (err) {
      console.error('Lỗi khi gửi yêu cầu trả hàng:', err);
      setErrorMsg(err.response?.data?.message || 'Không thể gửi yêu cầu trả hàng. Vui lòng thử lại sau.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 md:p-6 font-['Montserrat',sans-serif]">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs animate-fade-in" onClick={onClose} />

      {/* Modal Dialog */}
      <div className="relative bg-white w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl border border-neutral-200 z-10 animate-scale-in">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-neutral-900 text-white shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-widest uppercase bg-white/20 px-2 py-0.5 rounded text-white">
                MBBC SUPPORT
              </span>
              <span className="text-[11px] font-mono text-neutral-300">
                #{order?.orderCode || 'ĐƠN HÀNG'}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-black tracking-wider uppercase mt-1">
              YÊU CẦU TRẢ HÀNG &amp; HOÀN TIỀN
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white transition-colors focus:outline-none"
            aria-label="Đóng"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Cảnh báo không đủ điều kiện (nếu có) */}
        {ineligibleMsg ? (
          <div className="p-6 text-center overflow-y-auto">
            <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold">
              !
            </div>
            <h4 className="text-sm font-bold text-neutral-900 uppercase mb-2">
              Thông Báo Trả Hàng
            </h4>
            <p className="text-xs text-neutral-600 max-w-md mx-auto mb-6">
              {ineligibleMsg}
            </p>
            <button
              onClick={() => {
                onClose();
                setIsMyReturnsOpen(true);
              }}
              className="px-5 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
            >
              Xem yêu cầu trả hàng của tôi
            </button>
          </div>
        ) : (
          /* Form Body */
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-neutral-50/50">
            {/* Lưu ý chính sách Trả hàng & Hoàn tiền (chuẩn Shopee) */}
            <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-950 text-xs rounded leading-relaxed">
              <p className="font-bold uppercase tracking-wider text-[11px] mb-1">
                Chính sách Trả hàng &amp; Hoàn tiền M.B.B.C
              </p>
              <p>
                Hệ thống áp dụng hình thức <strong>Trả hàng &amp; Hoàn tiền trong 7 ngày kể từ ngày giao hàng thành công</strong> (không đổi trực tiếp size/màu trên đơn cũ). Nếu muốn đổi sang size hoặc màu khác, quý khách vui lòng thực hiện trả hàng/hoàn tiền rồi đặt đơn hàng mới.
              </p>
            </div>

            {/* Bước 1: Chọn sản phẩm trong đơn cần trả & hoàn tiền */}
            <div ref={itemsSectionRef} className={`bg-white p-4 border shadow-2xs space-y-3 ${invalidField === 'items' ? 'border-red-400' : 'border-neutral-200'}`}>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider">
                  1. Chọn sản phẩm cần trả &amp; hoàn tiền{' '}
                  <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] text-neutral-500">
                  (Tích chọn mặt hàng)
                </span>
              </div>

              <div className="divide-y divide-neutral-100">
                {(order?.items || []).map((it, idx) => {
                  const itemKey = getItemKey(it, idx);
                  const itemState = selectedItems[itemKey] || {
                    selected: false,
                    quantity: 1,
                  };
                  const itemImg = it.image || it.product?.image || '';

                  return (
                    <div
                      key={itemKey}
                      className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        itemState.selected ? 'bg-neutral-50/80 -mx-2 px-2 rounded' : 'opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={itemState.selected}
                          onChange={() => handleToggleItem(itemKey)}
                          className="w-4 h-4 text-black border-neutral-300 rounded focus:ring-black cursor-pointer shrink-0"
                        />

                        {/* Thumbnail */}
                        <div className="w-12 h-12 bg-neutral-100 border border-neutral-200 rounded shrink-0 overflow-hidden flex items-center justify-center">
                          {itemImg ? (
                            <img src={itemImg} alt={it.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[10px] text-neutral-400 font-bold">MBBC</span>
                          )}
                        </div>

                        {/* Name & variant */}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-neutral-900 truncate uppercase">
                            {it.name || it.product?.name}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1 text-[11px] text-neutral-500">
                            {it.size && (
                              <span className="whitespace-nowrap">
                                Size: <b className="text-neutral-800">{it.size}</b>
                              </span>
                            )}
                            {it.color && (
                              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                Màu: <b className="text-neutral-800">{it.color}</b>
                              </span>
                            )}
                            <span className="whitespace-nowrap">• Mua: x{it.quantity}</span>
                          </div>
                        </div>
                      </div>

                      {/* Số lượng trả & Thành tiền hoàn */}
                      {itemState.selected && (
                        <div className="flex items-center gap-3 shrink-0 pl-7 sm:pl-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold text-neutral-500 uppercase">SL trả:</span>
                            <select
                              value={itemState.quantity}
                              onChange={(e) => handleItemQtyChange(itemKey, e.target.value)}
                              className="text-xs border border-neutral-300 rounded px-2 py-1 bg-white font-semibold focus:outline-none focus:border-black"
                            >
                              {Array.from({ length: itemState.maxQuantity || 1 }, (_, i) => i + 1).map((n) => (
                                <option key={n} value={n}>
                                  {n}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="text-right min-w-[80px]">
                            <span className="font-mono text-xs font-bold text-neutral-900">
                              {formatPrice(it.price * itemState.quantity)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bước 2: Lý do & Mô tả */}
            <div className="bg-white p-4 border border-neutral-200 shadow-2xs space-y-3">
              <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider">
                2. Lý do trả hàng <span className="text-red-500">*</span>
              </label>

              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full text-xs border border-neutral-300 rounded p-2.5 bg-white text-neutral-800 font-medium focus:outline-none focus:border-black"
              >
                {RETURN_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-neutral-600 uppercase">
                    Mô tả chi tiết vấn đề bạn gặp phải <span className="text-red-500">*</span>
                  </span>
                  <span className="text-[10px] text-neutral-400">
                    {reasonDetail.length}/1000 ký tự
                  </span>
                </div>
                <textarea
                  ref={reasonDetailRef}
                  rows={3}
                  value={reasonDetail}
                  onChange={(e) => {
                    setReasonDetail(e.target.value.slice(0, 1000));
                    if (invalidField === 'reasonDetail' && e.target.value.trim().length >= 5) {
                      setInvalidField('');
                      setErrorMsg('');
                    }
                  }}
                  placeholder="Ví dụ: Sản phẩm bị bung đường chỉ, hoặc mặc chật muốn trả hàng hoàn tiền để đặt lại size lớn hơn..."
                  className={`w-full text-xs border rounded p-3 focus:outline-none resize-none transition-colors ${
                    invalidField === 'reasonDetail'
                      ? 'border-red-500 bg-red-50/40 focus:border-red-600'
                      : 'border-neutral-300 focus:border-black'
                  }`}
                />
              </div>
            </div>

            {/* Bước 3: Tải ảnh minh chứng (tối đa 5 ảnh) */}
            <div className="bg-white p-4 border border-neutral-200 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider">
                  3. Hình ảnh minh chứng sản phẩm <span className="text-[10px] text-neutral-400 lowercase font-normal">(tùy chọn, tối đa 5 ảnh)</span>
                </label>
                <span className="text-[10px] font-bold text-neutral-400">
                  {images.length}/5 ảnh
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {imagePreviews.map((previewUrl, idx) => (
                  <div
                    key={idx}
                    className="relative w-16 h-16 sm:w-20 sm:h-20 border border-neutral-200 rounded overflow-hidden group shadow-2xs"
                  >
                    <img src={previewUrl} alt="preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="absolute top-1 right-1 bg-black/70 hover:bg-black text-white rounded-full p-1 transition-opacity opacity-90 group-hover:opacity-100"
                      title="Xóa ảnh này"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}

                {images.length < 5 && (
                  <label className="w-16 h-16 sm:w-20 sm:h-20 border-2 border-dashed border-neutral-300 hover:border-black rounded flex flex-col items-center justify-center cursor-pointer transition-colors bg-neutral-50/50">
                    <PhotoIcon />
                    <span className="text-[9px] font-bold text-neutral-500 uppercase mt-1">Thêm ảnh</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
              <p className="text-[10px] text-neutral-400 italic">
                * Khuyến khích gửi ảnh chụp cận cảnh tem mác hoặc phần lỗi để được duyệt nhanh trong ngày.
              </p>
            </div>

            {/* Bước 4: Thông tin tài khoản hoàn tiền */}
            <div ref={bankSectionRef} className={`bg-white p-4 border shadow-2xs space-y-3 ${invalidField === 'bankInfo' ? 'border-red-400' : 'border-neutral-200'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-neutral-100">
                <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider">
                  4. Thông tin tài khoản nhận tiền hoàn <span className="text-red-500">*</span>
                </label>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-emerald-600 block">
                    Tạm tính hoàn: {formatPrice(estimatedRefundAmount)}
                  </span>
                  {returnedSubtotal > 0 && (allocatedDiscount > 0 || allocatedShipping > 0) && (
                    <span className="text-[10px] text-neutral-500 block">
                      (Tiền hàng {formatPrice(returnedSubtotal)}
                      {allocatedDiscount > 0 ? ` − ${formatPrice(allocatedDiscount)} voucher` : ''}
                      {allocatedShipping > 0 ? ` + ${formatPrice(allocatedShipping)} phí ship` : ''})
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                    Ngân hàng <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={bankInfo.bankName}
                    onChange={(e) => setBankInfo({ ...bankInfo, bankName: e.target.value })}
                    className="w-full text-xs border border-neutral-300 rounded p-2 bg-white focus:outline-none focus:border-black font-medium"
                  >
                    {POPULAR_BANKS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                    Số tài khoản <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ví dụ: 0123456789"
                    value={bankInfo.accountNumber}
                    onChange={(e) => setBankInfo({ ...bankInfo, accountNumber: e.target.value.replace(/\s+/g, '') })}
                    className="w-full text-xs border border-neutral-300 rounded p-2 focus:outline-none focus:border-black font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                    Tên chủ tài khoản <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="NGUYEN VAN A"
                    value={bankInfo.accountHolder}
                    onChange={(e) => setBankInfo({ ...bankInfo, accountHolder: e.target.value.toUpperCase() })}
                    className="w-full text-xs border border-neutral-300 rounded p-2 focus:outline-none focus:border-black font-bold uppercase"
                  />
                </div>
              </div>
            </div>

            {/* Thông tin liên hệ lấy hàng */}
            <div className="text-[11px] text-neutral-500 bg-neutral-100 p-3 rounded space-y-1">
              <p className="font-bold text-neutral-700 uppercase tracking-wider">
                Địa chỉ nhận hàng / thu hồi từ đơn hàng:
              </p>
              <p>
                <span className="font-semibold text-neutral-800">{order?.customer?.fullName}</span> ({order?.customer?.phone}) - {order?.customer?.address}
              </p>
            </div>
          </form>
        )}

        {/* Sticky Error Bar + Footer Actions (luôn nhìn thấy dù đang cuộn ở cuối form) */}
        {!ineligibleMsg && (
          <div className="border-t border-neutral-200 bg-white shrink-0">
            {errorMsg && (
              <div className="px-6 py-2.5 bg-red-50 border-b border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2" role="alert">
                <span className="font-bold text-sm shrink-0">⚠</span>
                <span>{errorMsg}</span>
              </div>
            )}
            <div className="px-6 py-3.5 flex items-center justify-between">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-neutral-600 hover:text-black transition-colors"
              >
                HỦY BỎ
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || checking}
                className="px-6 py-2.5 bg-black hover:bg-neutral-800 disabled:bg-neutral-300 text-white text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
              >
                {submitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>ĐANG GỬI...</span>
                  </>
                ) : (
                  <span>GỬI YÊU CẦU TRẢ HÀNG &amp; HOÀN TIỀN</span>
                )}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default ReturnRequestModal;
