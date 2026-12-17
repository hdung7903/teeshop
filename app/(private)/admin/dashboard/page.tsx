"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Banknote, Package, ShoppingCart, Users } from "lucide-react"
import { AdminPage } from "@/components/admin/admin-page"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { errorText } from "@/lib/api"
import { getOrderStatusLabel, ORDER_STATUS_NAMES } from "@/lib/order-status-utils"
import { getDashboardData, getRevenueStatistics } from "@/services/adminServices"
import type { DashboardData } from "@/types/admin"
import { formatVND } from "@/utils/format"

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [revenue, setRevenue] = useState<number | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    const now = new Date()
    Promise.all([
      getDashboardData(),
      getRevenueStatistics({ month: now.getMonth() + 1, year: now.getFullYear(), orderType: "ALL" }),
    ]).then(([stats, month]) => {
      if (!active) return
      setData(stats.data ?? null)
      setRevenue(month.data?.totalRevenue ?? null)
      setError(stats.success ? "" : errorText(stats))
    })
    return () => { active = false }
  }, [])

  if (!data) {
    return (
      <AdminPage title="Tổng quan">
        {error ? <p className="p-8 text-center text-destructive">{error}</p> : <div className="flex justify-center p-8"><Spinner className="h-8 w-8" /></div>}
      </AdminPage>
    )
  }

  const tiles = [
    { label: "Doanh thu tháng này", value: revenue === null ? "Không rõ" : formatVND(revenue), icon: Banknote, href: "/admin/revenue" },
    { label: "Đơn hàng", value: data.totalOrder.toLocaleString("vi-VN"), icon: ShoppingCart, href: "/admin/orders" },
    { label: "Sản phẩm đang bán", value: data.totalProduct.toLocaleString("vi-VN"), icon: Package, href: "/admin/products" },
    { label: "Tài khoản", value: data.totalUser.toLocaleString("vi-VN"), icon: Users, href: "/admin/users" },
  ]

  return (
    <AdminPage title="Tổng quan">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href}>
            <Card className="h-full transition-colors hover:bg-accent">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">{label}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="text-2xl font-bold">{value}</CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {data.orders.PENDING > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-yellow-300 bg-yellow-50 p-4 text-yellow-900">
          <span>Có {data.orders.PENDING} đơn đang chờ xác nhận.</span>
          <Button size="sm" asChild><Link href="/admin/orders">Xử lý đơn</Link></Button>
        </div>
      )}

      <Card>
        <CardHeader><CardTitle>Đơn hàng theo trạng thái</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {ORDER_STATUS_NAMES.map((status) => {
            const count = data.orders[status] ?? 0
            return (
              <div key={status} className="grid grid-cols-[10rem_1fr_2.5rem] items-center gap-3 text-sm">
                <span>{getOrderStatusLabel(status)}</span>
                <div className="h-2 rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${data.totalOrder ? (count / data.totalOrder) * 100 : 0}%` }} />
                </div>
                <span className="text-right font-medium">{count}</span>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </AdminPage>
  )
}
