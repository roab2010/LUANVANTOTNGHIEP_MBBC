import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import PromotionUsagesList from './PromotionUsagesList';

const CloseIcon = () => (
  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const PromotionUsagesModal = ({ isOpen, onClose, selectedPromotionId = null }) => {
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStatusFilter('');
    }
  }, [isOpen, selectedPromotionId]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5">
      <div className="fixed inset-0 bg-black/45 backdrop-blur-xs animate-fade-in" onClick={onClose} />

      <div className="relative bg-white text-gray-900 max-w-5xl w-full z-10 shadow-2xl rounded-xl max-h-[90vh] flex flex-col overflow-hidden border border-gray-100 animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/70 shrink-0">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Lịch sử sử dụng voucher &amp; khuyến mãi
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Theo dõi chi tiết đơn hàng, khách hàng đã áp dụng ưu đãi — nhấn vào dòng để xem chi tiết đơn hàng
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-700 focus:outline-none focus:border-primary-500 focus:ring-[3px] focus:ring-primary-500/15 transition-all"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="Used">Đã áp dụng (Used)</option>
              <option value="Restored">Đã hoàn lại (Restored)</option>
            </select>

            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <PromotionUsagesList
            promotionId={selectedPromotionId}
            statusFilter={statusFilter}
            showPromotionCol={!selectedPromotionId}
            limit={10}
          />
        </div>
      </div>
    </div>,
    document.body
  );
};

export default PromotionUsagesModal;
