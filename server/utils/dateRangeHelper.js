/**
 * Chuẩn hóa khoảng thời gian lọc thống kê / đơn hàng / trả hàng trên toàn hệ thống Admin.
 * Hỗ trợ:
 *  - timeframe: 'today' | '7d' | 'month' | 'year' | 'all' | 'custom'
 *  - startDate, endDate: chuỗi YYYY-MM-DD (ưu tiên nếu có ít nhất 1 mốc)
 */
const VALID_TIMEFRAMES = ['today', '7d', 'month', 'year', 'all', 'custom'];

const parseLocalDateInput = (str, isEnd = false) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (match) {
    const [, y, m, d] = match.map(Number);
    return isEnd
      ? new Date(y, m - 1, d, 23, 59, 59, 999)
      : new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  if (isEnd) parsed.setHours(23, 59, 59, 999);
  else parsed.setHours(0, 0, 0, 0);
  return parsed;
};

const parseTimeframeRange = (query = {}) => {
  const rawTf = typeof query.timeframe === 'string' ? query.timeframe.trim() : '';
  const rawStart = typeof query.startDate === 'string' ? query.startDate.trim() : '';
  const rawEnd = typeof query.endDate === 'string' ? query.endDate.trim() : '';

  const now = new Date();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  // 1. Ưu tiên khoảng ngày tùy chọn nếu client gửi startDate hoặc endDate
  if (rawStart || rawEnd || rawTf === 'custom') {
    const start = rawStart ? parseLocalDateInput(rawStart, false) : null;
    const end = rawEnd ? parseLocalDateInput(rawEnd, true) : null;

    if (start || end) {
      return {
        timeframe: 'custom',
        start,
        end,
        label: 'Khoảng ngày tùy chọn',
      };
    }
  }

  const tf = VALID_TIMEFRAMES.includes(rawTf) ? rawTf : 'all';

  if (tf === 'today') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { timeframe: 'today', start, end: endOfToday, label: 'Hôm nay' };
  }

  if (tf === '7d') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return { timeframe: '7d', start, end: endOfToday, label: '7 ngày qua' };
  }

  if (tf === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return { timeframe: 'month', start, end: endOfToday, label: 'Tháng này' };
  }

  if (tf === 'year') {
    const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    return { timeframe: 'year', start, end: endOfToday, label: 'Năm nay' };
  }

  return { timeframe: 'all', start: null, end: null, label: 'Tất cả thời gian' };
};

const buildDateMatchFilter = (query = {}, field = 'createdAt') => {
  const { start, end } = parseTimeframeRange(query);
  if (!start && !end) return {};
  const range = {};
  if (start) range.$gte = start;
  if (end) range.$lte = end;
  return { [field]: range };
};

module.exports = {
  VALID_TIMEFRAMES,
  parseTimeframeRange,
  buildDateMatchFilter,
};
