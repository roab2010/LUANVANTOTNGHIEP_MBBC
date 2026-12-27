const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');

// URL Logo MBBC chính thức trên Cloudinary (tránh đính kèm file thừa vào email)
const MBBC_LOGO_URL = 'https://res.cloudinary.com/sqv1exbn/image/upload/v1792612530/mbbc_branding/logo_mbbc.png';

// ============================================
// KHỞI TẠO NODEMAILER TRANSPORTER (GMAIL SMTP)
// ============================================
const createTransporter = () => {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT, 10) || 587;
  const user = process.env.SMTP_USER || 'baohainao2016@gmail.com';
  const pass = process.env.SMTP_PASS || '';

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true cho port 465 SSL, false cho 587 STARTTLS
    requireTLS: port === 587,
    auth: {
      user,
      pass,
    },
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
  });
};

const transporter = createTransporter();

// Tên và email người gửi
const getFromAddress = () => {
  const fromName = process.env.SMTP_FROM_NAME || 'MBBC';
  const fromEmail = process.env.SMTP_USER || 'baohainao2016@gmail.com';
  return `"${fromName}" <${fromEmail}>`;
};

// ============================================
// HÀM KIỂM TRA KẾT NỐI SMTP (VERIFY)
// ============================================
const verifyConnection = async () => {
  if (!process.env.SMTP_PASS) {
    console.warn('[EMAIL] Cảnh báo: Biến SMTP_PASS trong server/.env chưa được thiết lập.');
    return { success: false, error: 'Chưa cấu hình SMTP_PASS (Google App Password) trong file .env' };
  }

  try {
    await transporter.verify();
    console.log(`[EMAIL] Kết nối Gmail SMTP thành công qua tài khoản: ${process.env.SMTP_USER}`);
    return { success: true };
  } catch (err) {
    console.error('[EMAIL] Lỗi xác thực Gmail SMTP:', err.message);
    return { success: false, error: err.message };
  }
};

// ============================================
// 1. GỬI MÃ OTP XÁC MINH EMAIL
// ============================================
const sendOtpEmail = async (toEmail, otpCode, fullName) => {
  // Luôn in mã OTP ra Terminal Server để test nhanh và hỗ trợ khi chưa cấu hình SMTP
  console.log('\n======================================================');
  console.log(`🔑 [MÃ OTP XÁC MINH] Gửi tới: ${toEmail}`);
  console.log(`👉 MÃ OTP LÀ: ${otpCode}`);
  console.log('======================================================\n');

  try {
    if (!process.env.SMTP_PASS) {
      console.warn(`[EMAIL] Cảnh báo: Chưa cấu hình SMTP_PASS trong server/.env. Mã OTP đã được in ra console ở trên.`);
      return {
        success: false,
        error: 'Hệ thống gửi email chưa được cấu hình Google App Password (SMTP_PASS)',
      };
    }

    // Logo MBBC dùng trực tiếp URL online, không đính kèm file thừa
    const logoHtml = `<img src="${MBBC_LOGO_URL}" alt="MBBC Logo" width="135" style="width: 135px; max-width: 100%; height: auto; display: block; margin: 0 auto;" />`;

    // Tách 6 chữ số OTP để hiển thị 6 ô riêng biệt
    const digits = String(otpCode).split('');
    const digitBoxesHtml = digits
      .map(
        (d) => `
        <td style="padding: 0 4px;">
          <div style="width: 44px; height: 52px; line-height: 52px; background: #ffffff; border: 2px solid #111827; border-radius: 10px; font-size: 28px; font-weight: 800; color: #111827; text-align: center; font-family: 'Courier New', monospace; box-shadow: 0 2px 6px rgba(0,0,0,0.06);">
            ${d}
          </div>
        </td>
      `
      )
      .join('');

    const mailOptions = {
      from: getFromAddress(),
      to: toEmail,
      subject: `[MBBC] Mã xác minh tài khoản của bạn: ${otpCode}`,
      text: `Xin chào ${fullName || 'bạn'},\n\nMã xác minh OTP của bạn tại MBBC là: ${otpCode}\n\nMã có hiệu lực trong vòng 5 phút. Vui lòng không chia sẻ mã này cho bất kỳ ai.\n\nTrân trọng,\nĐội ngũ M.B.B.C`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Mã xác minh MBBC</title>
        </head>
        <body style="margin: 0; padding: 24px 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <table width="100%" border="0" cellspacing="0" cellpadding="0">
            <tr>
              <td align="center">
                <div style="max-width: 500px; width: 100%; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
                  
                  <!-- HEADER THƯƠNG HIỆU ĐEN SANG TRỌNG -->
                  <div style="background: #000000; padding: 28px 24px 22px; text-align: center;">
                    ${logoHtml}
                    <div style="color: #ffffff; font-size: 13px; font-weight: 800; letter-spacing: 2px; margin-top: 10px; text-transform: uppercase;">
                      M.B.B.C CLOTHING STORE
                    </div>
                    <div style="color: #9ca3af; font-size: 11px; letter-spacing: 1px; margin-top: 2px;">
                      - Made By Bảo Cường -
                    </div>
                  </div>

                  <!-- PHẦN THÂN EMAIL -->
                  <div style="padding: 36px 32px 28px; text-align: center;">
                    
                    <!-- Huy hiệu hiệu lực -->
                    <div style="display: inline-block; background: #fef2f2; border: 1px solid #fecaca; color: #dc2626; font-size: 11px; font-weight: 700; padding: 4px 14px; border-radius: 20px; letter-spacing: 0.5px; margin-bottom: 20px; text-transform: uppercase;">
                      MÃ CÓ HIỆU LỰC TRONG 5 PHÚT
                    </div>

                    <h2 style="color: #111827; font-size: 20px; font-weight: 800; margin: 0 0 12px; letter-spacing: -0.3px;">
                      Xác minh địa chỉ Email
                    </h2>

                    <p style="color: #4b5563; font-size: 14px; line-height: 1.6; margin: 0 0 28px;">
                      Xin chào <strong style="color: #111827;">${fullName || 'Quý khách'}</strong>,<br>
                      Cảm ơn bạn đã đăng ký tài khoản tại <strong>M.B.B.C</strong>. Vui lòng nhập mã xác thực gồm 6 chữ số dưới đây để kích hoạt tài khoản của bạn:
                    </p>

                    <!-- KHỐI 6 Ô MÃ OTP CHUẨN ĐẸP -->
                    <div style="margin: 0 auto 28px; display: inline-block;">
                      <table border="0" cellspacing="0" cellpadding="0" style="margin: 0 auto;">
                        <tr>
                          ${digitBoxesHtml}
                        </tr>
                      </table>
                    </div>

                    <!-- LƯU Ý BẢO MẬT -->
                    <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px 16px; margin-bottom: 20px; text-align: left;">
                      <p style="margin: 0; color: #6b7280; font-size: 12px; line-height: 1.5;">
                        <strong style="color: #374151;">Bảo mật:</strong> Tuyệt đối không chia sẻ mã này cho bất kỳ ai. Nhân viên MBBC sẽ không bao giờ yêu cầu bạn cung cấp mã xác minh OTP.
                      </p>
                    </div>

                    <p style="color: #9ca3af; font-size: 12px; margin: 0; line-height: 1.5;">
                      Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email. Tài khoản sẽ không được kích hoạt nếu thiếu mã OTP.
                    </p>
                  </div>

                  <!-- FOOTER -->
                  <div style="background: #fafafa; border-top: 1px solid #f3f4f6; padding: 20px 24px; text-align: center;">
                    <p style="color: #6b7280; font-size: 12px; font-weight: 600; margin: 0 0 4px;">
                      M.B.B.C - Made By Bảo Cường
                    </p>
                    <p style="color: #9ca3af; font-size: 11px; margin: 0;">
                      Đồ án tốt nghiệp ngành Công nghệ thông tin 2026
                    </p>
                  </div>

                </div>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] Đã gửi mã OTP thành công đến: ${toEmail} (MessageId: ${info.messageId})`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[EMAIL] Lỗi gửi email OTP tới ${toEmail}:`, err.message);
    return { success: false, error: err.message };
  }
};

// ============================================
// 2. GỬI EMAIL XÁC NHẬN ĐƠN HÀNG KÈM FILE PDF
// ============================================
const sendOrderConfirmationEmail = async (toEmail, fullName, orderCode, pdfBuffer) => {
  try {
    if (!process.env.SMTP_PASS) {
      console.warn(`[EMAIL] Chưa cấu hình SMTP_PASS trong .env. Không thể gửi email đơn hàng đến: ${toEmail}`);
      return {
        success: false,
        error: 'Hệ thống gửi email chưa được cấu hình Google App Password (SMTP_PASS)',
      };
    }

    // Logo MBBC dùng trực tiếp URL online, không đính kèm file ảnh thừa
    const logoHtml = `<img src="${MBBC_LOGO_URL}" alt="MBBC Logo" width="135" style="width: 135px; max-width: 100%; height: auto; display: block; margin: 0 auto;" />`;

    // ĐÍNH KÈM DUY NHẤT FILE PDF XÁC NHẬN ĐƠN HÀNG (Không gửi kèm bất kỳ file ảnh thừa nào)
    const attachments = [
      {
        filename: `DonHang_${orderCode}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ];

    const mailOptions = {
      from: getFromAddress(),
      to: toEmail,
      subject: `[MBBC] Xác nhận đơn hàng #${orderCode}`,
      text: `Xin chào ${fullName || 'Quý khách'},\n\nĐơn hàng #${orderCode} của bạn đã được tiếp nhận thành công tại M.B.B.C Store.\nChúng tôi đã đính kèm phiếu xác nhận đơn hàng định dạng PDF trong email này.\n\nCảm ơn bạn đã lựa chọn MBBC!`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Xác nhận đơn hàng MBBC</title>
        </head>
        <body style="margin: 0; padding: 24px 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <table width="100%" border="0" cellspacing="0" cellpadding="0">
            <tr>
              <td align="center">
                <div style="max-width: 520px; width: 100%; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
                  
                  <!-- HEADER THƯƠNG HIỆU -->
                  <div style="background: #000000; padding: 28px 24px 22px; text-align: center;">
                    ${logoHtml}
                    <div style="color: #ffffff; font-size: 13px; font-weight: 800; letter-spacing: 2px; margin-top: 10px; text-transform: uppercase;">
                      M.B.B.C CLOTHING STORE
                    </div>
                    <div style="color: #9ca3af; font-size: 11px; letter-spacing: 1px; margin-top: 2px;">
                      - Made By Bảo Cường -
                    </div>
                  </div>

                  <!-- PHẦN THÂN EMAIL -->
                  <div style="padding: 36px 32px 28px; text-align: center;">
                    
                    <!-- Huy hiệu tiếp nhận -->
                    <div style="display: inline-block; background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; font-size: 12px; font-weight: 700; padding: 6px 16px; border-radius: 20px; margin-bottom: 20px;">
                      ✓ ĐÃ TIẾP NHẬN ĐƠN HÀNG
                    </div>

                    <h2 style="color: #111827; font-size: 22px; font-weight: 800; margin: 0 0 10px;">
                      Cảm ơn bạn đã đặt hàng!
                    </h2>

                    <p style="color: #4b5563; font-size: 14px; line-height: 1.6; margin: 0 0 24px;">
                      Xin chào <strong style="color: #111827;">${fullName || 'Quý khách'}</strong>,<br>
                      Đơn hàng mang mã <strong style="color: #dc2626; font-size: 15px;">#${orderCode}</strong> của bạn đã được hệ thống ghi nhận và đang chuẩn bị đóng gói.
                    </p>

                    <!-- HỘP THÔNG BÁO FILE PDF ĐÍNH KÈM -->
                    <div style="background: #f8fafc; border: 1.5px dashed #cbd5e1; border-radius: 12px; padding: 20px; margin-bottom: 24px; text-align: left;">
                      <div style="display: flex; align-items: center;">
                        <span style="font-size: 28px; margin-right: 12px;">📄</span>
                        <div>
                          <div style="color: #0f172a; font-size: 13px; font-weight: 700;">
                            Phiếu xác nhận đơn hàng (PDF)
                          </div>
                          <div style="color: #64748b; font-size: 12px; margin-top: 2px;">
                            Đã đính kèm tệp: <strong>DonHang_${orderCode}.pdf</strong>
                          </div>
                        </div>
                      </div>
                      <p style="margin: 12px 0 0; color: #64748b; font-size: 11.5px; line-height: 1.4;">
                        Bạn có thể tải tệp PDF đính kèm phía dưới email để xem chi tiết danh sách sản phẩm, bảng giá và địa chỉ nhận hàng.
                      </p>
                    </div>

                    <p style="color: #9ca3af; font-size: 12px; margin: 0; line-height: 1.5;">
                      Nếu bạn có bất kỳ câu hỏi nào về đơn hàng, vui lòng phản hồi email này hoặc liên hệ hotline của chúng tôi.
                    </p>
                  </div>

                  <!-- FOOTER -->
                  <div style="background: #fafafa; border-top: 1px solid #f3f4f6; padding: 20px 24px; text-align: center;">
                    <p style="color: #6b7280; font-size: 12px; font-weight: 600; margin: 0 0 4px;">
                      M.B.B.C - Made By Bảo Cường
                    </p>
                    <p style="color: #9ca3af; font-size: 11px; margin: 0;">
                      Đồ án tốt nghiệp ngành Công nghệ thông tin 2026
                    </p>
                  </div>

                </div>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
      attachments,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] Đã gửi email xác nhận đơn hàng ${orderCode} thành công đến: ${toEmail} (MessageId: ${info.messageId})`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[EMAIL] Lỗi gửi email xác nhận đơn hàng tới ${toEmail}:`, err.message);
    return { success: false, error: err.message };
  }
};

// Helper escape HTML để tránh HTML injection trong email
const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatVnd = (amount) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);

// ============================================
// 3. GỬI EMAIL THÔNG BÁO HỦY ĐƠN & YÊU CẦU STK HOÀN TIỀN
// ============================================
const sendOrderCancelledRefundPendingEmail = async ({
  toEmail,
  fullName,
  orderCode,
  refundAmount,
  cancelReason = '',
}) => {
  try {
    if (!process.env.SMTP_PASS) {
      console.warn(`[EMAIL] Chưa cấu hình SMTP_PASS. Bỏ qua gửi email yêu cầu STK hoàn tiền tới: ${toEmail}`);
      return { success: false, error: 'Chưa cấu hình SMTP_PASS' };
    }

    const logoHtml = `<img src="${MBBC_LOGO_URL}" alt="MBBC Logo" width="135" style="width: 135px; max-width: 100%; height: auto; display: block; margin: 0 auto;" />`;
    const safeName = escapeHtml(fullName || 'Quý khách');
    const safeCode = escapeHtml(orderCode);
    const safeReason = escapeHtml(cancelReason);
    const formattedAmount = formatVnd(refundAmount);

    const mailOptions = {
      from: getFromAddress(),
      to: toEmail,
      subject: `[MBBC] Đơn hàng #${orderCode} đã hủy — Vui lòng cung cấp STK nhận hoàn tiền`,
      text: `Xin chào ${fullName || 'Quý khách'},\n\nĐơn hàng #${orderCode} của bạn đã được hủy.${cancelReason ? `\nLý do: ${cancelReason}` : ''}\nSố tiền cần hoàn lại: ${formattedAmount}.\n\nVui lòng đăng nhập M.B.B.C Store → mục "Đơn hàng của tôi" để nhập thông tin tài khoản ngân hàng nhận tiền hoàn.\n\nTrân trọng,\nĐội ngũ M.B.B.C`,
      html: `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
        <body style="margin: 0; padding: 24px 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <table width="100%" border="0" cellspacing="0" cellpadding="0">
            <tr>
              <td align="center">
                <div style="max-width: 520px; width: 100%; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
                  <div style="background: #000000; padding: 26px 24px 20px; text-align: center;">
                    ${logoHtml}
                    <div style="color: #ffffff; font-size: 13px; font-weight: 800; letter-spacing: 2px; margin-top: 10px; text-transform: uppercase;">
                      M.B.B.C CLOTHING STORE
                    </div>
                  </div>
                  <div style="padding: 32px 28px 26px; text-align: left;">
                    <div style="text-align: center; margin-bottom: 18px;">
                      <span style="display: inline-block; background: #fff7ed; border: 1px solid #fed7aa; color: #c2410c; font-size: 12px; font-weight: 700; padding: 6px 14px; border-radius: 20px;">
                        CHỜ HOÀN TIỀN
                      </span>
                    </div>
                    <h2 style="color: #111827; font-size: 20px; font-weight: 800; margin: 0 0 12px; text-align: center;">
                      Đơn hàng #${safeCode} đã bị hủy
                    </h2>
                    <p style="color: #4b5563; font-size: 14px; line-height: 1.6; margin: 0 0 18px;">
                      Xin chào <strong style="color: #111827;">${safeName}</strong>,<br>
                      Đơn hàng <strong>#${safeCode}</strong> của bạn đã được hủy. Vì bạn đã thanh toán trước cho đơn hàng này, M.B.B.C sẽ tiến hành hoàn lại toàn bộ số tiền cho bạn.
                    </p>
                    <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 16px 18px; margin-bottom: 20px;">
                      <div style="font-size: 13px; color: #9a3412; margin-bottom: 6px;">
                        Số tiền cần hoàn: <strong style="font-size: 16px; color: #c2410c;">${formattedAmount}</strong>
                      </div>
                      ${safeReason ? `<div style="font-size: 13px; color: #7c2d12;">Lý do hủy: <strong>${safeReason}</strong></div>` : ''}
                    </div>
                    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 18px; margin-bottom: 18px;">
                      <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 6px;">
                        Hướng dẫn nhận tiền hoàn:
                      </div>
                      <ol style="margin: 0; padding-left: 18px; color: #475569; font-size: 13px; line-height: 1.6;">
                        <li>Đăng nhập vào website <strong>M.B.B.C Store</strong>.</li>
                        <li>Mở mục <strong>Đơn hàng của tôi</strong> và chọn đơn <strong>#${safeCode}</strong>.</li>
                        <li>Bấm <strong>"Nhập tài khoản nhận hoàn tiền"</strong> và điền Ngân hàng, Số tài khoản, Tên chủ tài khoản.</li>
                      </ol>
                    </div>
                    <p style="color: #9ca3af; font-size: 12px; margin: 0; text-align: center;">
                      Nếu cần hỗ trợ nhanh, bạn có thể phản hồi trực tiếp email này hoặc liên hệ hotline cửa hàng.
                    </p>
                  </div>
                  <div style="background: #fafafa; border-top: 1px solid #f3f4f6; padding: 18px 24px; text-align: center;">
                    <p style="color: #6b7280; font-size: 12px; font-weight: 600; margin: 0;">M.B.B.C - Made By Bảo Cường</p>
                  </div>
                </div>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] Đã gửi email yêu cầu STK hoàn tiền đơn ${orderCode} tới: ${toEmail}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[EMAIL] Lỗi gửi email yêu cầu STK hoàn tiền tới ${toEmail}:`, err.message);
    return { success: false, error: err.message };
  }
};

// ============================================
// 4. GỬI EMAIL XÁC NHẬN ĐÃ HOÀN TIỀN THÀNH CÔNG
// ============================================
const sendRefundCompletedEmail = async ({
  toEmail,
  fullName,
  orderCode,
  refundAmount,
  bankInfo = {},
  transactionRef = '',
  note = '',
}) => {
  try {
    if (!process.env.SMTP_PASS) {
      console.warn(`[EMAIL] Chưa cấu hình SMTP_PASS. Bỏ qua gửi email xác nhận hoàn tiền tới: ${toEmail}`);
      return { success: false, error: 'Chưa cấu hình SMTP_PASS' };
    }

    const logoHtml = `<img src="${MBBC_LOGO_URL}" alt="MBBC Logo" width="135" style="width: 135px; max-width: 100%; height: auto; display: block; margin: 0 auto;" />`;
    const safeName = escapeHtml(fullName || 'Quý khách');
    const safeCode = escapeHtml(orderCode);
    const safeBank = escapeHtml(bankInfo.bankName || '');
    const safeAccNum = escapeHtml(bankInfo.accountNumber || '');
    const safeAccHolder = escapeHtml(bankInfo.accountHolder || '');
    const safeTxnRef = escapeHtml(transactionRef || '');
    const safeNote = escapeHtml(note || '');
    const formattedAmount = formatVnd(refundAmount);

    const mailOptions = {
      from: getFromAddress(),
      to: toEmail,
      subject: `[MBBC] Đã hoàn tiền thành công cho đơn hàng #${orderCode}`,
      text: `Xin chào ${fullName || 'Quý khách'},\n\nM.B.B.C đã hoàn tiền thành công số tiền ${formattedAmount} cho đơn hàng #${orderCode}.\nNgân hàng: ${bankInfo.bankName || '—'}\nSố tài khoản: ${bankInfo.accountNumber || '—'}\nChủ tài khoản: ${bankInfo.accountHolder || '—'}\nMã giao dịch: ${transactionRef || '—'}\n\nVui lòng kiểm tra số dư tài khoản ngân hàng của bạn.\nTrân trọng,\nĐội ngũ M.B.B.C`,
      html: `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
        <body style="margin: 0; padding: 24px 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <table width="100%" border="0" cellspacing="0" cellpadding="0">
            <tr>
              <td align="center">
                <div style="max-width: 520px; width: 100%; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
                  <div style="background: #000000; padding: 26px 24px 20px; text-align: center;">
                    ${logoHtml}
                    <div style="color: #ffffff; font-size: 13px; font-weight: 800; letter-spacing: 2px; margin-top: 10px; text-transform: uppercase;">
                      M.B.B.C CLOTHING STORE
                    </div>
                  </div>
                  <div style="padding: 32px 28px 26px; text-align: left;">
                    <div style="text-align: center; margin-bottom: 18px;">
                      <span style="display: inline-block; background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; font-size: 12px; font-weight: 700; padding: 6px 14px; border-radius: 20px;">
                        ✓ ĐÃ HOÀN TIỀN THÀNH CÔNG
                      </span>
                    </div>
                    <h2 style="color: #111827; font-size: 20px; font-weight: 800; margin: 0 0 12px; text-align: center;">
                      Hoàn tiền đơn hàng #${safeCode}
                    </h2>
                    <p style="color: #4b5563; font-size: 14px; line-height: 1.6; margin: 0 0 18px;">
                      Xin chào <strong style="color: #111827;">${safeName}</strong>,<br>
                      Chúng tôi đã chuyển khoản hoàn tiền cho đơn hàng <strong>#${safeCode}</strong>. Chi tiết giao dịch như sau:
                    </p>
                    <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 12px; padding: 16px 18px; margin-bottom: 20px; font-size: 13px; color: #0c4a6e; line-height: 1.8;">
                      <div>Số tiền đã hoàn: <strong style="font-size: 16px; color: #0369a1;">${formattedAmount}</strong></div>
                      <div>Ngân hàng: <strong>${safeBank || '—'}</strong></div>
                      <div>Số tài khoản: <strong style="font-family: monospace;">${safeAccNum || '—'}</strong></div>
                      <div>Chủ tài khoản: <strong>${safeAccHolder || '—'}</strong></div>
                      <div>Mã giao dịch: <strong style="font-family: monospace;">${safeTxnRef || '—'}</strong></div>
                      ${safeNote ? `<div>Ghi chú: ${safeNote}</div>` : ''}
                    </div>
                    <p style="color: #6b7280; font-size: 12px; margin: 0; text-align: center;">
                      Vui lòng kiểm tra tài khoản ngân hàng của bạn. Xin lỗi vì sự bất tiện và hẹn gặp lại bạn tại M.B.B.C!
                    </p>
                  </div>
                  <div style="background: #fafafa; border-top: 1px solid #f3f4f6; padding: 18px 24px; text-align: center;">
                    <p style="color: #6b7280; font-size: 12px; font-weight: 600; margin: 0;">M.B.B.C - Made By Bảo Cường</p>
                  </div>
                </div>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] Đã gửi email xác nhận hoàn tiền đơn ${orderCode} tới: ${toEmail}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[EMAIL] Lỗi gửi email xác nhận hoàn tiền tới ${toEmail}:`, err.message);
    return { success: false, error: err.message };
  }
};

const sendReturnStatusEmail = async ({
  toEmail,
  fullName,
  returnCode,
  orderCode,
  requestType = 'RETURN',
  status,
  adminNote = '',
  rejectReason = '',
  refundAmount = 0,
  bankInfo = {},
  refundTransactionCode = '',
}) => {
  try {
    if (!process.env.SMTP_PASS) {
      console.warn(`[EMAIL] Chưa cấu hình SMTP_PASS. Bỏ qua gửi email đổi/trả tới: ${toEmail}`);
      return { success: false, error: 'Chưa cấu hình SMTP_PASS' };
    }

    const logoHtml = `<img src="${MBBC_LOGO_URL}" alt="MBBC Logo" width="135" style="width: 135px; max-width: 100%; height: auto; display: block; margin: 0 auto;" />`;
    const safeName = escapeHtml(fullName || 'Quý khách');
    const safeReturnCode = escapeHtml(returnCode);
    const safeOrderCode = escapeHtml(orderCode || '');
    const safeAdminNote = escapeHtml(adminNote);
    const safeRejectReason = escapeHtml(rejectReason);
    const isReturnMoney = requestType === 'RETURN';
    const typeLabel = isReturnMoney ? 'Trả hàng & Hoàn tiền' : 'Trả hàng / Đổi mẫu';

    const statusConfigMap = {
      APPROVED: {
        badge: '✓ ĐÃ DUYỆT YÊU CẦU',
        badgeBg: '#eff6ff',
        badgeBorder: '#bfdbfe',
        badgeColor: '#1d4ed8',
        subject: `[MBBC] Phiếu ${returnCode} (${typeLabel}) đã được duyệt`,
        heading: `Phiếu #${safeReturnCode} đã được đồng ý`,
        intro: `M.B.B.C Store đã duyệt yêu cầu <strong>${typeLabel}</strong> cho đơn hàng <strong>#${safeOrderCode}</strong>. Vui lòng xem hướng dẫn gửi hàng bên dưới.`,
      },
      PROCESSING: {
        badge: 'ĐANG KIỂM TRA KHO',
        badgeBg: '#eef2ff',
        badgeBorder: '#c7d2fe',
        badgeColor: '#4338ca',
        subject: `[MBBC] Kho đã nhận hàng hoàn về cho phiếu ${returnCode}`,
        heading: `Đã nhận hàng về kho — Phiếu #${safeReturnCode}`,
        intro: `Kho M.B.B.C đã tiếp nhận sản phẩm bạn gửi về cho đơn hàng <strong>#${safeOrderCode}</strong> và đang tiến hành kiểm tra tình trạng ngoại quan / tem mác.`,
      },
      COMPLETED: {
        badge: '✓ ĐÃ HOÀN TẤT TRẢ HÀNG & HOÀN TIỀN',
        badgeBg: '#ecfdf5',
        badgeBorder: '#a7f3d0',
        badgeColor: '#065f46',
        subject: `[MBBC] Hoàn tất xử lý phiếu ${returnCode} (${typeLabel})`,
        heading: `Hoàn tất phiếu #${safeReturnCode}`,
        intro: isReturnMoney
          ? `Yêu cầu trả hàng cho đơn <strong>#${safeOrderCode}</strong> đã được xử lý hoàn tất. M.B.B.C đã chuyển khoản hoàn tiền theo thông tin bạn đã cung cấp.`
          : `Yêu cầu trả hàng cho đơn <strong>#${safeOrderCode}</strong> đã được xử lý hoàn tất.`,
      },
      REJECTED: {
        badge: 'TỪ CHỐI YÊU CẦU',
        badgeBg: '#fef2f2',
        badgeBorder: '#fecaca',
        badgeColor: '#b91c1c',
        subject: `[MBBC] Thông báo kết quả phiếu ${returnCode}`,
        heading: `Phiếu #${safeReturnCode} chưa được duyệt`,
        intro: `Rất tiếc, yêu cầu <strong>${typeLabel}</strong> cho đơn hàng <strong>#${safeOrderCode}</strong> không đủ điều kiện áp dụng theo chính sách cửa hàng.`,
      },
    };

    const cfg = statusConfigMap[status];
    if (!cfg) return { success: false, error: 'Trạng thái không cần gửi mail' };

    const refundHtml =
      isReturnMoney && (status === 'COMPLETED' || status === 'APPROVED') && refundAmount > 0
        ? `
          <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 14px 16px; margin-bottom: 16px; font-size: 13px; color: #065f46; line-height: 1.7;">
            <div>Số tiền ${status === 'COMPLETED' ? 'đã hoàn' : 'dự kiến hoàn'}: <strong style="font-size: 15px;">${formatVnd(refundAmount)}</strong></div>
            ${bankInfo?.bankName ? `<div>Ngân hàng: <strong>${escapeHtml(bankInfo.bankName)}</strong></div>` : ''}
            ${bankInfo?.accountNumber ? `<div>Số tài khoản: <strong style="font-family: monospace;">${escapeHtml(bankInfo.accountNumber)}</strong> (${escapeHtml(bankInfo.accountHolder || '')})</div>` : ''}
            ${refundTransactionCode ? `<div>Mã giao dịch chuyển khoản: <strong style="font-family: monospace;">${escapeHtml(refundTransactionCode)}</strong></div>` : ''}
          </div>
        `
        : '';

    const noteHtml = safeAdminNote
      ? `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; margin-bottom: 16px; font-size: 13px; color: #334155; line-height: 1.6;">
          <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">Ghi chú / Hướng dẫn từ M.B.B.C Store:</div>
          <div>${safeAdminNote}</div>
        </div>
      `
      : '';

    const rejectHtml =
      status === 'REJECTED' && safeRejectReason
        ? `
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 14px 16px; margin-bottom: 16px; font-size: 13px; color: #991b1b; line-height: 1.6;">
            <div style="font-weight: 700; margin-bottom: 4px;">Lý do từ chối:</div>
            <div>${safeRejectReason}</div>
          </div>
        `
        : '';

    const mailOptions = {
      from: getFromAddress(),
      to: toEmail,
      subject: cfg.subject,
      text: `Xin chào ${fullName || 'Quý khách'},\n\nPhiếu ${returnCode} (${typeLabel} - Đơn #${orderCode}) đã chuyển sang trạng thái: ${cfg.badge}.${adminNote ? `\nHướng dẫn/Ghi chú: ${adminNote}` : ''}${rejectReason ? `\nLý do từ chối: ${rejectReason}` : ''}\n\nTrân trọng,\nĐội ngũ M.B.B.C`,
      html: `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
        <body style="margin: 0; padding: 24px 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <table width="100%" border="0" cellspacing="0" cellpadding="0">
            <tr>
              <td align="center">
                <div style="max-width: 520px; width: 100%; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
                  <div style="background: #000000; padding: 26px 24px 20px; text-align: center;">
                    ${logoHtml}
                    <div style="color: #ffffff; font-size: 13px; font-weight: 800; letter-spacing: 2px; margin-top: 10px; text-transform: uppercase;">
                      M.B.B.C CLOTHING STORE
                    </div>
                  </div>
                  <div style="padding: 32px 28px 26px; text-align: left;">
                    <div style="text-align: center; margin-bottom: 18px;">
                      <span style="display: inline-block; background: ${cfg.badgeBg}; border: 1px solid ${cfg.badgeBorder}; color: ${cfg.badgeColor}; font-size: 12px; font-weight: 700; padding: 6px 14px; border-radius: 20px;">
                        ${cfg.badge}
                      </span>
                    </div>
                    <h2 style="color: #111827; font-size: 20px; font-weight: 800; margin: 0 0 12px; text-align: center;">
                      ${cfg.heading}
                    </h2>
                    <p style="color: #4b5563; font-size: 14px; line-height: 1.6; margin: 0 0 18px;">
                      Xin chào <strong style="color: #111827;">${safeName}</strong>,<br>
                      ${cfg.intro}
                    </p>
                    ${refundHtml}
                    ${noteHtml}
                    ${rejectHtml}
                    <p style="color: #6b7280; font-size: 12px; margin: 0; text-align: center;">
                      Bạn có thể theo dõi chi tiết tiến độ xử lý tại mục <strong>Yêu cầu đổi / trả hàng</strong> trên website M.B.B.C.
                    </p>
                  </div>
                  <div style="background: #fafafa; border-top: 1px solid #f3f4f6; padding: 18px 24px; text-align: center;">
                    <p style="color: #6b7280; font-size: 12px; font-weight: 600; margin: 0;">M.B.B.C - Made By Bảo Cường</p>
                  </div>
                </div>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] Đã gửi email cập nhật phiếu đổi/trả ${returnCode} (${status}) tới: ${toEmail}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[EMAIL] Lỗi gửi email đổi/trả ${returnCode} tới ${toEmail}:`, err.message);
    return { success: false, error: err.message };
  }
};

module.exports = {
  transporter,
  verifyConnection,
  sendOtpEmail,
  sendOrderConfirmationEmail,
  sendOrderCancelledRefundPendingEmail,
  sendRefundCompletedEmail,
  sendReturnStatusEmail,
};
