import type { ReactNode } from "react"

/** Trang chỉ có một thông báo: không tìm thấy, có lỗi, không có quyền. */
export function MessagePage({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="text-3xl font-bold font-[family-name:var(--font-playfair)]">{title}</h1>
      <p className="max-w-md text-muted-foreground">{text}</p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">{children}</div>
    </div>
  )
}
