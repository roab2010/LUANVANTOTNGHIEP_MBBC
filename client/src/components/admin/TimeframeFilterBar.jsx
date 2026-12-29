import { useState } from 'react';

export const TIMEFRAME_OPTIONS = [
  { value: 'today', label: 'Hôm nay' },
  { value: '7d', label: '7 ngày' },
  { value: 'month', label: 'Tháng này' },
  { value: 'year', label: 'Năm nay' },
  { value: 'all', label: 'Tất cả' },
];

export const buildTimeframeParams = ({ timeframe = 'all', startDate = '', endDate = '' } = {}) => {
  const params = {};
  if (timeframe && timeframe !== 'all') {
    params.timeframe = timeframe;
  } else if (!startDate && !endDate) {
    params.timeframe = 'all';
  }
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  return params;
};

/**
 * Thanh chọn khoảng thời gian dùng chung cho Dashboard, Thống kê, Đơn hàng và Trả hàng & Hoàn tiền.
 */
const TimeframeFilterBar = ({
  timeframe = 'all',
  startDate = '',
  endDate = '',
  onChange,
  showCustomRange = true,
  className = '',
}) => {
  const [showCustomInputs, setShowCustomInputs] = useState(
    Boolean(timeframe === 'custom' || startDate || endDate)
  );

  const handlePresetClick = (value) => {
    setShowCustomInputs(false);
    if (onChange) {
      onChange({ timeframe: value, startDate: '', endDate: '' });
    }
  };

  const handleDateChange = (field, val) => {
    const nextStart = field === 'startDate' ? val : startDate;
    const nextEnd = field === 'endDate' ? val : endDate;
    if (onChange) {
      onChange({
        timeframe: nextStart || nextEnd ? 'custom' : 'all',
        startDate: nextStart,
        endDate: nextEnd,
      });
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <div className="inline-flex flex-wrap items-center gap-1 bg-white border border-gray-200 rounded-lg p-1 shadow-2xs">
        {TIMEFRAME_OPTIONS.map((opt) => {
          const isActive = timeframe === opt.value && !startDate && !endDate;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => handlePresetClick(opt.value)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-primary-600 text-white shadow-2xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              {opt.label}
            </button>
          );
        })}

        {showCustomRange && (
          <button
            type="button"
            onClick={() => setShowCustomInputs((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              showCustomInputs || timeframe === 'custom' || startDate || endDate
                ? 'bg-gray-900 text-white shadow-2xs'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            Tùy chọn ngày
          </button>
        )}
      </div>

      {showCustomRange && showCustomInputs && (
        <div className="flex flex-wrap items-center gap-2 bg-white border border-gray-200 rounded-lg px-2.5 py-1 shadow-2xs text-xs">
          <span className="text-gray-500 font-medium">Từ:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => handleDateChange('startDate', e.target.value)}
            className="h-7 px-2 border border-gray-300 rounded text-xs text-gray-800 focus:outline-none focus:border-primary-500"
          />
          <span className="text-gray-500 font-medium">Đến:</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => handleDateChange('endDate', e.target.value)}
            className="h-7 px-2 border border-gray-300 rounded text-xs text-gray-800 focus:outline-none focus:border-primary-500"
          />
        </div>
      )}
    </div>
  );
};

export default TimeframeFilterBar;

