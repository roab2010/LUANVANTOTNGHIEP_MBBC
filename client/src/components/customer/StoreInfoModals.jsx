import { useEffect, useState } from 'react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

const CloseIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const RulerIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
  </svg>
);

const ShieldCheckIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const PhoneIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
  </svg>
);

const MailIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
  </svg>
);

const ChatBubbleIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a.75.75 0 01-.84-.945l.504-1.765A7.98 7.98 0 013 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
  </svg>
);

const CopyIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
  </svg>
);

const CheckIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
);

const SIZE_ROWS = [
  { size: 'S', height: '1m55 - 1m65', weight: '45 - 55 kg', length: '68', chest: '54' },
  { size: 'M', height: '1m65 - 1m72', weight: '55 - 65 kg', length: '71', chest: '57' },
  { size: 'L', height: '1m70 - 1m78', weight: '65 - 75 kg', length: '74', chest: '60' },
  { size: 'XL', height: '1m75 - 1m85', weight: '75 - 85 kg', length: '77', chest: '63' },
  { size: '2XL', height: '> 1m80', weight: '> 85 kg', length: '80', chest: '66' },
];

const RETURN_REASONS_LIST = [
  'Hàng lỗi do sản xuất (rách, bẩn, bung chỉ, lỗi in)',
  'Mặc không vừa size (trả hàng & hoàn tiền để đặt lại size khác)',
  'Shop giao nhầm mẫu hoặc sai màu sắc',
  'Hàng bị hư hỏng / móp méo trong khi vận chuyển',
  'Sản phẩm thực tế khác với hình ảnh / mô tả hoặc lý do khác',
];

const RETURN_STATUS_STEPS = [
  { code: 'PENDING', title: '1. Chờ tiếp nhận', desc: 'Khách có thể hủy phiếu ở bước này' },
  { code: 'APPROVED', title: '2. Shop đã duyệt', desc: 'Đồng ý hướng dẫn gửi hàng về kho' },
  { code: 'PROCESSING', title: '3. Đang kiểm tra kho', desc: 'Kiểm tra ngoại quan sản phẩm hoàn về' },
  { code: 'COMPLETED', title: '4. Đã hoàn tất', desc: 'Hoàn tất chuyển khoản hoàn tiền' },
];

const STORE_HOTLINE_RAW = '0397789902';
const STORE_HOTLINE_DISPLAY = '039 778 9902';
const STORE_ZALO_LINK = 'https://zalo.me/0397789902';
const STORE_EMAIL = 'baohainao2016@gmail.com';

const StoreInfoModals = () => {
  const {
    activeFooterModal,
    setActiveFooterModal,
    setIsMyOrdersOpen,
    setIsMyReturnsOpen,
    showToast,
  } = useCart();
  const { user } = useAuth();
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    if (!activeFooterModal) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveFooterModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeFooterModal, setActiveFooterModal]);

  const handleCopy = (key, text, label) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    showToast(`Đã sao chép ${label}: ${text}`);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? '' : prev));
    }, 2000);
  };

  if (!activeFooterModal) return null;

  const closeModal = () => setActiveFooterModal(null);

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 font-['Montserrat',sans-serif]"
      role="dialog"
      aria-modal="true"
    >
      <div className="fixed inset-0 bg-black/65 backdrop-blur-xs" onClick={closeModal} />

      {/* 1. MODAL BẢNG QUY CHUẨN SIZE */}
      {activeFooterModal === 'size' && (
        <div className="relative bg-white text-black max-w-xl w-full p-6 sm:p-7 z-10 shadow-2xl border border-neutral-300 space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
            <div className="flex items-center gap-2">
              <RulerIcon className="w-4 h-4 text-black" />
              <h4 className="text-xs font-black uppercase tracking-[0.2em]">BẢNG QUY CHUẨN SIZE M.B.B.C</h4>
            </div>
            <button
              type="button"
              onClick={closeModal}
              aria-label="Đóng bảng size"
              className="p-1 text-neutral-400 hover:text-black transition-colors cursor-pointer"
            >
              <CloseIcon />
            </button>
          </div>

          <p className="text-xs text-neutral-500 leading-relaxed">
            Thông số tham khảo chuẩn form <strong>Boxy Oversize</strong> đặc trưng của thương hiệu M.B.B.C. Nếu quý khách muốn mặc vừa vặn (Regular Fit), có thể chọn lùi 1 size.
          </p>

          <div className="overflow-x-auto border border-neutral-200">
            <table className="w-full text-xs text-center border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-neutral-100 text-neutral-800 font-bold border-b border-neutral-200">
                  <th className="py-2.5 px-4 whitespace-nowrap">Size</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Chiều cao</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Cân nặng</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Dài áo (cm)</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Rộng ngực (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-neutral-700 font-mono">
                {SIZE_ROWS.map((row) => (
                  <tr key={row.size}>
                    <td className="py-2.5 px-4 font-bold text-black bg-neutral-50 font-sans whitespace-nowrap">{row.size}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap">{row.height}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap">{row.weight}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap">{row.length}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap">{row.chest}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={closeModal}
            className="w-full py-3 bg-black text-white text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            ĐÃ HIỂU
          </button>
        </div>
      )}

      {/* 2. MODAL CHÍNH SÁCH ĐỔI / TRẢ HÀNG (DỰA TRÊN NGHIỆP VỤ THỰC TẾ CỦA HỆ THỐNG) */}
      {activeFooterModal === 'returnPolicy' && (
        <div className="relative bg-white text-black max-w-2xl w-full p-6 sm:p-8 z-10 shadow-2xl border border-neutral-300 space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-3.5 border-b border-neutral-200">
            <div className="flex items-center gap-2.5">
              <span className="p-2 bg-neutral-100 text-black">
                <ShieldCheckIcon className="w-4 h-4" />
              </span>
              <div>
                <h4 className="text-xs font-black uppercase tracking-[0.2em]">CHÍNH SÁCH TRẢ HÀNG &amp; HOÀN TIỀN M.B.B.C</h4>
                <p className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider mt-0.5">
                  QUY TRÌNH TRỰC TUYẾN TRÊN HỆ THỐNG ĐƠN HÀNG
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeModal}
              aria-label="Đóng chính sách trả hàng"
              className="p-1 text-neutral-400 hover:text-black transition-colors cursor-pointer"
            >
              <CloseIcon />
            </button>
          </div>

          {/* 1. Điều kiện áp dụng */}
          <div className="space-y-2">
            <h5 className="text-[11px] font-black uppercase tracking-[0.16em] text-black border-l-2 border-[#b91c1c] pl-2.5">
              1. Điều kiện tiếp nhận yêu cầu
            </h5>
            <ul className="text-xs text-neutral-600 leading-relaxed space-y-1.5 pl-3">
              <li>• Áp dụng cho các đơn hàng đã hoàn tất giao hàng (trạng thái <strong>Đã giao thành công</strong>) trong vòng <strong>7 ngày kể từ ngày giao hàng thành công</strong>, còn nguyên tem tag, chưa qua sử dụng hoặc giặt tẩy.</li>
              <li>• Quý khách được quyền <strong>đồng kiểm ngoại quan</strong> khi nhận bưu phẩm COD.</li>
              <li>• Mỗi đơn hàng chỉ hỗ trợ <strong>01 phiếu yêu cầu đang hoạt động</strong> tại một thời điểm; khách hàng có thể đính kèm tối đa <strong>5 hình ảnh thực tế</strong> minh chứng cùng mô tả chi tiết (tối thiểu 5 ký tự).</li>
            </ul>
          </div>

          {/* 2. Hình thức áp dụng & Lưu ý đổi size/màu */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 bg-neutral-50 border border-neutral-200 space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#b91c1c] block">
                HÌNH THỨC ÁP DỤNG
              </span>
              <h6 className="text-xs font-black uppercase tracking-wider text-black">Trả hàng &amp; Hoàn tiền</h6>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Hệ thống tự động tính số tiền dự kiến hoàn (= tiền hàng sau giảm giá voucher + phí vận chuyển tương ứng); yêu cầu cung cấp <strong>Tên ngân hàng, Số tài khoản, Chủ tài khoản</strong> để shop hoàn tiền sau khi kiểm kho.
              </p>
            </div>
            <div className="p-4 bg-amber-50/70 border border-amber-200 space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-800 block">
                MUỐN ĐỔI SIZE / MÀU KHÁC?
              </span>
              <h6 className="text-xs font-black uppercase tracking-wider text-black">Trả hàng rồi đặt đơn mới</h6>
              <p className="text-xs text-neutral-700 leading-relaxed">
                Hệ thống không hỗ trợ đổi trực tiếp size/màu trên đơn cũ. Nếu muốn đổi size hoặc màu, quý khách vui lòng thực hiện <strong>Trả hàng/Hoàn tiền</strong> rồi đặt đơn hàng mới.
              </p>
            </div>
          </div>

          {/* 3. Lý do hợp lệ */}
          <div className="space-y-2">
            <h5 className="text-[11px] font-black uppercase tracking-[0.16em] text-black border-l-2 border-[#b91c1c] pl-2.5">
              2. Các lý do trả hàng được hệ thống hỗ trợ
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-3 text-xs text-neutral-600">
              {RETURN_REASONS_LIST.map((reason) => (
                <div key={reason} className="flex items-start gap-2">
                  <span className="text-[#b91c1c] font-bold">•</span>
                  <span>{reason}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Quy trình xử lý */}
          <div className="space-y-2.5">
            <h5 className="text-[11px] font-black uppercase tracking-[0.16em] text-black border-l-2 border-[#b91c1c] pl-2.5">
              3. Quy trình xử lý minh bạch (Mã phiếu DT-YYMMDD-XXXX)
            </h5>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {RETURN_STATUS_STEPS.map((st) => (
                <div key={st.code} className="p-2.5 bg-neutral-50 border border-neutral-200">
                  <p className="text-[10px] font-black uppercase tracking-wider text-black">{st.title}</p>
                  <p className="text-[11px] text-neutral-500 leading-snug mt-1">{st.desc}</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-neutral-500 leading-relaxed pl-3">
              Lưu ý: Khi phiếu đang ở trạng thái <strong>Chờ tiếp nhận (PENDING)</strong>, quý khách có thể chủ động bấm hủy phiếu bất kỳ lúc nào trong mục <strong>Đổi/Trả của tôi</strong>. Nếu không đủ điều kiện, quản trị viên sẽ ghi chú rõ lý do từ chối trên hệ thống.
            </p>
          </div>

          <div className="pt-2 border-t border-neutral-200 flex flex-col sm:flex-row gap-2.5">
            {user && (
              <button
                type="button"
                onClick={() => {
                  closeModal();
                  setIsMyReturnsOpen(true);
                }}
                className="flex-1 py-3 border border-black text-black hover:bg-neutral-100 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                PHIẾU ĐỔI/TRẢ CỦA TÔI
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={() => {
                  closeModal();
                  setIsMyOrdersOpen(true);
                }}
                className="flex-1 py-3 border border-neutral-300 text-neutral-800 hover:border-black text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                CHỌN ĐƠN HÀNG ĐỔI/TRẢ
              </button>
            )}
            <button
              type="button"
              onClick={closeModal}
              className="flex-1 py-3 bg-black text-white text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              ĐÃ HIỂU
            </button>
          </div>
        </div>
      )}

      {/* 3. MODAL LIÊN HỆ & HỖ TRỢ KHÁCH HÀNG */}
      {activeFooterModal === 'contact' && (
        <div className="relative bg-white text-black max-w-lg w-full p-6 sm:p-7 z-10 shadow-2xl border border-neutral-300 space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-3.5 border-b border-neutral-200">
            <div className="flex items-center gap-2.5">
              <span className="p-2 bg-red-50 text-[#b91c1c]">
                <PhoneIcon className="w-4 h-4" />
              </span>
              <div>
                <h4 className="text-xs font-black uppercase tracking-[0.2em]">LIÊN HỆ M.B.B.C STUDIO</h4>
                <p className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider mt-0.5">
                  HỖ TRỢ ĐƠN HÀNG · TRẢ HÀNG HOÀN TIỀN · ĐẶT SỈ
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeModal}
              aria-label="Đóng cửa sổ liên hệ"
              className="p-1 text-neutral-400 hover:text-black transition-colors cursor-pointer"
            >
              <CloseIcon />
            </button>
          </div>

          <div className="p-4 bg-[#0b0b0b] text-white space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-red-400 block">
              DIRECT CUSTOMER CONCIERGE
            </span>
            <p className="text-xs text-neutral-300 leading-relaxed">
              Đội ngũ tư vấn M.B.B.C tiếp nhận hỗ trợ từ <strong className="text-white">09:00 – 21:00</strong> (Thứ 2 – Chủ nhật) đối với tư vấn size, tình trạng đơn GHN, đổi/trả hàng và báo giá số lượng lớn.
            </p>
          </div>

          <div className="space-y-3">
            {/* Hotline */}
            <div className="flex items-center justify-between gap-3 p-3.5 bg-neutral-50 border border-neutral-200">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                  HOTLINE / TƯ VẤN TRỰC TIẾP
                </p>
                <p className="text-sm font-black tracking-wide text-black mt-0.5 font-mono">
                  {STORE_HOTLINE_DISPLAY}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy('phone', STORE_HOTLINE_RAW, 'số điện thoại')}
                  className="px-2.5 py-2 border border-neutral-300 bg-white hover:border-black text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'phone' ? <CheckIcon className="w-3 h-3 text-emerald-600" /> : <CopyIcon className="w-3 h-3" />}
                  <span>{copiedKey === 'phone' ? 'ĐÃ CHÉP' : 'SAO CHÉP'}</span>
                </button>
                <a
                  href={`tel:${STORE_HOTLINE_RAW}`}
                  className="px-3 py-2 bg-[#b91c1c] hover:bg-[#991b1b] text-white text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 transition-colors"
                >
                  <PhoneIcon className="w-3 h-3" />
                  <span>GỌI NGAY</span>
                </a>
              </div>
            </div>

            {/* Email */}
            <div className="flex items-center justify-between gap-3 p-3.5 bg-neutral-50 border border-neutral-200">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                  EMAIL CHĂM SÓC KHÁCH HÀNG
                </p>
                <p className="text-xs font-bold text-black mt-0.5 truncate" title={STORE_EMAIL}>
                  {STORE_EMAIL}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy('email', STORE_EMAIL, 'email')}
                  className="px-2.5 py-2 border border-neutral-300 bg-white hover:border-black text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'email' ? <CheckIcon className="w-3 h-3 text-emerald-600" /> : <CopyIcon className="w-3 h-3" />}
                  <span>{copiedKey === 'email' ? 'ĐÃ CHÉP' : 'SAO CHÉP'}</span>
                </button>
                <a
                  href={`mailto:${STORE_EMAIL}`}
                  className="px-3 py-2 bg-black hover:bg-neutral-800 text-white text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 transition-colors"
                >
                  <MailIcon className="w-3 h-3" />
                  <span>GỬI MAIL</span>
                </a>
              </div>
            </div>

            {/* Zalo */}
            <a
              href={STORE_ZALO_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2.5 w-full py-3.5 px-4 bg-[#0068ff] hover:bg-[#0055d4] text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-sm"
            >
              <ChatBubbleIcon className="w-4 h-4" />
              <span>NHẮN TIN ZALO CHÍNH THỨC (M.B.B.C)</span>
            </a>

            {/* Channels summary */}
            <div className="p-3.5 border border-neutral-200 text-xs text-neutral-600 space-y-1">
              <p><strong className="text-black">Khu vực vận hành & Giao hàng:</strong> Toàn quốc qua Giao Hàng Nhanh (GHN)</p>
              <p><strong className="text-black">Đơn hàng trực tuyến:</strong> Theo dõi & tạo phiếu đổi/trả trực tiếp trong tài khoản</p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeModal}
            className="w-full py-2.5 border border-neutral-300 text-neutral-600 hover:text-black hover:border-black text-[11px] font-bold uppercase tracking-[0.2em] transition-colors cursor-pointer"
          >
            ĐÓNG CỬA SỔ
          </button>
        </div>
      )}
    </div>
  );
};

export default StoreInfoModals;

