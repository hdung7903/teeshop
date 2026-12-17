"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { getSafeNext } from "@/lib/safe-next"
import { useAppSelector } from "@/redux/hooks"

/** Các trang đăng nhập/đăng ký chỉ dành cho khách; ai đăng nhập rồi thì chuyển đi. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const user = useAppSelector((state) => state.auth.user)

  useEffect(() => {
    if (!user || pathname.includes("/verify")) return
    router.replace(getSafeNext() ?? (user.roles.includes("Administrator") ? "/admin/dashboard" : "/"))
  }, [user, pathname, router])

  return <>{children}</>
}
