import nodemailer from "nodemailer"

/** Chưa cấu hình SMTP thì bỏ qua bước xác thực email khi đăng ký. */
export const mailEnabled = () => !!process.env.SMTP_HOST

export async function sendCode(to: string, purpose: "verify" | "reset", code: string) {
  const title = purpose === "verify" ? "Xác thực email" : "Đặt lại mật khẩu"
  if (!mailEnabled()) {
    // Chỉ in mã ở máy dev; in ra log production đồng nghĩa với làm lộ mã.
    if (process.env.NODE_ENV !== "production") console.info(`[mail] ${title} cho ${to}: ${code}`)
    return
  }
  const port = Number(process.env.SMTP_PORT || 587)
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST, port, secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  })
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER, to,
    subject: `${title} - TEECRAFT`,
    text: `Mã của bạn là ${code}. Mã có hiệu lực trong 15 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.`,
  })
}
