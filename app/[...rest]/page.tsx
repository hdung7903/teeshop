import type { Metadata } from "next"
import { notFound } from "next/navigation"

export const metadata: Metadata = { title: "Không tìm thấy trang" }

/**
 * Trang 404 dựng sẵn không biết địa chỉ đang mở, nên AppShell ở server và trình duyệt
 * ra hai kết quả khác nhau với /admin/..., /auth/... Đi qua route này thì địa chỉ luôn đúng.
 */
export default function UnknownPage() {
  notFound()
}
