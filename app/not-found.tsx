import type { Metadata } from "next"
import Link from "next/link"
import { MessagePage } from "@/components/message-page"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Không tìm thấy trang" }

export default function NotFound() {
  return (
    <MessagePage title="Không tìm thấy trang" text="Trang này không tồn tại, hoặc sản phẩm đã ngừng bán.">
      <Button asChild><Link href="/products">Xem sản phẩm</Link></Button>
      <Button variant="outline" asChild><Link href="/">Về trang chủ</Link></Button>
    </MessagePage>
  )
}
