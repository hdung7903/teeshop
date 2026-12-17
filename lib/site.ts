export const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000").replace(/\/$/, "")

/**
 * Thông tin liên hệ của cửa hàng, hiện ở trang Giới thiệu, Liên hệ và chân trang.
 * Mục nào để trống ("") thì trang không hiển thị mục đó.
 */
export const site = {
  name: "TEECRAFT",
  email: "leduyhoangdung6i@gmail.com",
  phone: "",
  address: "",
  hours: "",
  github: "https://github.com/hdung7903",
  facebook: "",
  instagram: "",
}

/** Tài khoản khách dùng chung cho người xem demo, hiện ở trang đăng nhập. */
export const demoAccount = { email: "khach@teecraft.local", password: "Teecraft@123" }
