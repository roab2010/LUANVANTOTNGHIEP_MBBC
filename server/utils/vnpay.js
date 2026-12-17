const crypto = require('crypto');

const DEFAULT_VNP_URL = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';

const VNPAY_RESPONSE_MESSAGES = {
  '00': 'Giao dịch thanh toán thành công',
  '07': 'Trừ tiền thành công. Giao dịch bị nghi ngờ (liên quan tới lừa đảo, giao dịch bất thường)',
  '09': 'Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking tại ngân hàng',
  '10': 'Khách hàng xác thực thông tin thẻ/tài khoản không đúng quá 3 lần',
  '11': 'Đã hết hạn chờ thanh toán. Vui lòng thực hiện lại giao dịch',
  '12': 'Thẻ/Tài khoản của khách hàng bị khóa',
  '13': 'Quý khách nhập sai mật khẩu xác thực giao dịch (OTP)',
  '24': 'Khách hàng đã hủy giao dịch thanh toán',
  '51': 'Tài khoản không đủ số dư để thực hiện giao dịch',
  '65': 'Tài khoản đã vượt quá hạn mức giao dịch trong ngày',
  '75': 'Ngân hàng thanh toán đang bảo trì',
  '79': 'Quý khách nhập sai mật khẩu thanh toán quá số lần quy định',
  '99': 'Giao dịch không thành công hoặc bị từ chối bởi cổng thanh toán',
};

const pad2 = (n) => String(n).padStart(2, '0');

/**
 * Format Date sang chuẩn yyyyMMddHHmmss theo múi giờ GMT+7 (giờ Việt Nam)
 * để đảm bảo không lệch múi giờ dù server chạy UTC hay local.
 */
const formatVnpayDate = (date = new Date()) => {
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60000;
  const vnDate = new Date(utcMs + 7 * 3600000);
  return (
    vnDate.getFullYear().toString() +
    pad2(vnDate.getMonth() + 1) +
    pad2(vnDate.getDate()) +
    pad2(vnDate.getHours()) +
    pad2(vnDate.getMinutes()) +
    pad2(vnDate.getSeconds())
  );
};

/**
 * Chuẩn hóa IP client về IPv4 để VNPay chấp nhận (localhost -> 127.0.0.1).
 */
const normalizeClientIp = (req) => {
  const forwarded = req?.headers?.['x-forwarded-for'];
  let ip = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
    ? forwarded.split(',')[0].trim()
    : req?.socket?.remoteAddress || req?.ip || '127.0.0.1';

  if (!ip || ip === '::1' || ip === '::ffff:127.0.0.1') {
    return '127.0.0.1';
  }
  if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }
  return ip;
};

/**
 * Encode theo chuẩn VNPay v2.1.0 (encodeURIComponent và thay %20 thành +).
 */
const encodeVnpayValue = (val) => {
  return encodeURIComponent(String(val)).replace(/%20/g, '+');
};

/**
 * Sắp xếp tham số theo thứ tự alphabet và tạo chuỗi ký/query.
 */
const buildSortedQueryString = (params) => {
  const sortedKeys = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort();

  return sortedKeys
    .map((key) => `${encodeURIComponent(key)}=${encodeVnpayValue(params[key])}`)
    .join('&');
};

/**
 * Ký chuỗi dữ liệu bằng HMAC-SHA512.
 */
const signHmacSha512 = (data, secret) => {
  return crypto
    .createHmac('sha512', String(secret).trim())
    .update(Buffer.from(data, 'utf-8'))
    .digest('hex');
};

/**
 * Tạo URL thanh toán VNPay v2.1.0.
 */
const createVnpayPaymentUrl = ({
  tmnCode,
  hashSecret,
  vnpUrl = DEFAULT_VNP_URL,
  returnUrl,
  txnRef,
  amount,
  orderInfo,
  ipAddr = '127.0.0.1',
  locale = 'vn',
  bankCode = '',
  expireMinutes = 15,
  now = new Date(),
}) => {
  const expireDate = new Date(now.getTime() + expireMinutes * 60000);

  const vnpParams = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: String(tmnCode).trim(),
    vnp_Locale: locale === 'en' ? 'en' : 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: String(txnRef),
    vnp_OrderInfo: String(orderInfo || `Thanh toan don hang ${txnRef}`),
    vnp_OrderType: 'other',
    vnp_Amount: Math.round(Number(amount) * 100),
    vnp_ReturnUrl: String(returnUrl),
    vnp_IpAddr: String(ipAddr || '127.0.0.1'),
    vnp_CreateDate: formatVnpayDate(now),
    vnp_ExpireDate: formatVnpayDate(expireDate),
  };

  if (bankCode) {
    vnpParams.vnp_BankCode = String(bankCode).trim();
  }

  const signData = buildSortedQueryString(vnpParams);
  const secureHash = signHmacSha512(signData, hashSecret);

  const baseUrl = String(vnpUrl || DEFAULT_VNP_URL).trim();
  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}${signData}&vnp_SecureHash=${secureHash}`;
};

/**
 * Kiểm tra chữ ký vnp_SecureHash từ VNPay trả về (Return URL / IPN).
 */
const verifyVnpaySignature = (query, hashSecret) => {
  if (!query || !hashSecret) return false;

  const receivedHash = String(query.vnp_SecureHash || '').trim().toLowerCase();
  if (!receivedHash) return false;

  const cloned = {};
  Object.keys(query).forEach((key) => {
    if (key.startsWith('vnp_') && key !== 'vnp_SecureHash' && key !== 'vnp_SecureHashType') {
      cloned[key] = query[key];
    }
  });

  const signData = buildSortedQueryString(cloned);
  const expectedHash = signHmacSha512(signData, hashSecret).toLowerCase();

  if (receivedHash.length !== expectedHash.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(receivedHash, 'utf-8'),
    Buffer.from(expectedHash, 'utf-8')
  );
};

const getVnpayResponseMessage = (code) => {
  return VNPAY_RESPONSE_MESSAGES[String(code || '')] || `Giao dịch không thành công (Mã lỗi: ${code || 'N/A'})`;
};

module.exports = {
  DEFAULT_VNP_URL,
  formatVnpayDate,
  normalizeClientIp,
  buildSortedQueryString,
  signHmacSha512,
  createVnpayPaymentUrl,
  verifyVnpaySignature,
  getVnpayResponseMessage,
};

