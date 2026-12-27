// ============================================
// DANH SÁCH NGÂN HÀNG VIỆT NAM & HỖ TRỢ VIETQR
// ============================================

export const VIETNAM_BANKS = [
  { code: 'VCB', name: 'Vietcombank' },
  { code: 'MB', name: 'MB Bank (Quân Đội)' },
  { code: 'TCB', name: 'Techcombank' },
  { code: 'ACB', name: 'ACB (Á Châu)' },
  { code: 'ICB', name: 'VietinBank' },
  { code: 'BIDV', name: 'BIDV' },
  { code: 'TPB', name: 'TPBank' },
  { code: 'VPB', name: 'VPBank' },
  { code: 'STB', name: 'Sacombank' },
  { code: 'HDB', name: 'HDBank' },
  { code: 'VIB', name: 'VIB' },
  { code: 'VBA', name: 'Agribank' },
  { code: 'OCB', name: 'OCB (Phương Đông)' },
  { code: 'MSB', name: 'MSB (Hàng Hải)' },
  { code: 'SHB', name: 'SHB' },
  { code: 'NCB', name: 'NCB (Quốc Dân)' },
  { code: 'OTHER', name: 'Ngân hàng khác' },
];

export const resolveBankCode = (bankCode, bankName) => {
  const explicit = String(bankCode || '').trim().toUpperCase();
  if (explicit && explicit !== 'OTHER') return explicit;

  const lowerName = String(bankName || '').trim().toLowerCase();
  if (!lowerName) return '';

  const matched = VIETNAM_BANKS.find(
    (b) =>
      b.code !== 'OTHER' &&
      (b.name.toLowerCase() === lowerName ||
        lowerName.includes(b.code.toLowerCase()) ||
        lowerName.includes(b.name.split('(')[0].trim().toLowerCase()))
  );
  return matched ? matched.code : '';
};

/**
 * Tạo URL ảnh VietQR Quick Link cho Admin quét chuyển khoản hoàn tiền.
 * Trả về null nếu không đủ thông tin (VD: ngân hàng khác chưa có mã BIN/shortName).
 */
export const buildVietQrUrl = ({ bankCode, bankName, accountNumber, accountHolder, amount, orderCode }) => {
  const code = resolveBankCode(bankCode, bankName);
  const cleanAccount = String(accountNumber || '').replace(/[^A-Za-z0-9]/g, '');
  const numericAmount = Math.round(Number(amount) || 0);

  if (!code || !cleanAccount || numericAmount <= 0) return null;

  const params = new URLSearchParams();
  params.set('amount', String(numericAmount));
  params.set('addInfo', `Hoan tien ${orderCode || ''}`.trim());
  if (accountHolder) {
    params.set('accountName', String(accountHolder).trim());
  }

  return `https://img.vietqr.io/image/${encodeURIComponent(code)}-${encodeURIComponent(cleanAccount)}-compact2.png?${params.toString()}`;
};

export const getPaymentStatusMeta = (paymentStatus) => {
  const map = {
    unpaid: {
      label: 'Chưa thanh toán',
      upperLabel: 'CHƯA THANH TOÁN',
      tableBadge: 'bg-amber-50 text-amber-700',
      modalBadge: 'bg-amber-100 text-amber-800',
      customerBadge: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    paid: {
      label: 'Đã thanh toán',
      upperLabel: 'ĐÃ THANH TOÁN',
      tableBadge: 'bg-emerald-50 text-emerald-700',
      modalBadge: 'bg-emerald-100 text-emerald-800',
      customerBadge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    refund_pending: {
      label: 'Chờ hoàn tiền',
      upperLabel: 'CHỜ HOÀN TIỀN',
      tableBadge: 'bg-orange-100 text-orange-800',
      modalBadge: 'bg-orange-100 text-orange-800',
      customerBadge: 'bg-orange-50 text-orange-700 border-orange-300',
    },
    refunded: {
      label: 'Đã hoàn tiền',
      upperLabel: 'ĐÃ HOÀN TIỀN',
      tableBadge: 'bg-sky-100 text-sky-800',
      modalBadge: 'bg-sky-100 text-sky-800',
      customerBadge: 'bg-sky-50 text-sky-700 border-sky-200',
    },
  };

  return map[paymentStatus] || map.unpaid;
};
