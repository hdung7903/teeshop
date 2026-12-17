"use client"

import "./globals.css"
import { MessagePage } from "@/components/message-page"
import { Button } from "@/components/ui/button"

/** Chỉ hiện khi chính layout gốc bị lỗi, nên phải tự có thẻ html và body. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="vi">
      <body>
        <title>Có lỗi xảy ra - TEECRAFT</title>
        <MessagePage title="Có lỗi xảy ra" text="Trang chưa tải được, bạn thử lại sau ít phút nhé.">
          <Button onClick={reset}>Thử lại</Button>
        </MessagePage>
      </body>
    </html>
  )
}
