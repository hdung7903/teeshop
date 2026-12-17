import type { Metadata } from "next"
import Link from "next/link"
import { MessagePage } from "@/components/message-page"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Không có quyền truy cập" }

export default function UnauthorizedPage() {
  return (
    <MessagePage title="Không có quyền truy cập" text="Khu vực này chỉ dành cho quản trị viên.">
      <Button asChild><Link href="/">Về trang chủ</Link></Button>
    </MessagePage>
  )
}
