"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { loginUrl } from "@/lib/safe-next"
import { useAppSelector } from "@/redux/hooks"

/**
 * Chuyển khách chưa đăng nhập về trang login (và người không phải admin về /unauthorized).
 * Đây chỉ là phần giao diện; quyền truy cập dữ liệu do API kiểm tra.
 */
export function AuthGuard({ children, admin = false }: { children: React.ReactNode; admin?: boolean }) {
  const router = useRouter()
  const { user, isBootstrapping } = useAppSelector((state) => state.auth)
  const allowed = !!user && (!admin || user.roles.includes("Administrator"))

  useEffect(() => {
    if (isBootstrapping || allowed) return
    router.replace(user ? "/unauthorized" : loginUrl())
  }, [isBootstrapping, allowed, user, router])

  if (allowed) return <>{children}</>
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="text-sm text-muted-foreground">Đang xác thực...</p>
      </div>
    </div>
  )
}
