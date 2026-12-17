"use client"

import { useEffect } from "react"
import Link from "next/link"
import { MessagePage } from "@/components/message-page"
import { Button } from "@/components/ui/button"

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error])
  return (
    <MessagePage title="Có lỗi xảy ra" text={`Trang chưa tải được, bạn thử lại sau ít phút nhé.${error.digest ? ` Mã lỗi: ${error.digest}` : ""}`}>
      <Button onClick={reset}>Thử lại</Button>
      <Button variant="outline" asChild><Link href="/">Về trang chủ</Link></Button>
    </MessagePage>
  )
}
