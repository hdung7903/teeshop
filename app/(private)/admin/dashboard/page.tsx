"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Banknote, Package, PackageX,  ShoppingCart, Users } from "lucide-react"
import { RevenueChart } from "@/components/admin/revenue-chart"
import { AdminPage } from "@/components/admin/admin-page"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { errorText } from "@/lib/api"
import { getOrderStatusLabel, ORDER_STATUS_NAMES } from "@/lib/order-status-utils"
import { getDashboardData, getRevenueStatistics } from "@/services/adminServices"
import type { DashboardData, RevenueSummary } from "@/types/admin"
import { formatVND } from "@/utils/format"

const now = new Date()

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [revenue, setRevenue] = useState<RevenueSummary | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    Promise.all([
      getDashboardData(),
      getRevenueStatistics({ month: now.getMonth() + 1, year: now.getFullYear(), orderType: "ALL" }),
    ]).then(([stats, month]) => {
      if (!active) return
      setData(stats.data ?? null)
      setRevenue(month.data ?? null)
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
    { label: "Doanh thu tháng này", value: revenue === null ? "Không rõ" : formatVND(revenue.totalRevenue), icon: Banknote, href: "/admin/revenue" },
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

      {revenue && (
        <Card>
          <CardHeader><CardTitle>Doanh thu theo ngày, tháng {now.getMonth() + 1}</CardTitle></CardHeader>
          <CardContent><RevenueChart daily={revenue.daily} /></CardContent>
        </Card>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><PackageX className="h-4 w-4" />Sắp hết hàng</CardTitle>
          <p className="text-sm text-muted-foreground">Các phân loại còn từ 5 chiếc trở xuống.</p>
        </CardHeader>
        <CardContent>
          {data.lowStock.length === 0 ? (
            <p className="text-sm text-muted-foreground">Mọi phân loại đều còn đủ hàng.</p>
          ) : (
            <ul className="max-h-80 divide-y overflow-y-auto">
              {data.lowStock.map((item) => (
                <li key={item.variantId}>
                  <Link href={`/admin/products/${item.productId}/edit`} className="flex items-center gap-3 py-2 hover:bg-accent">
                    <img src={item.imageUrl} alt="" className="h-10 w-10 shrink-0 rounded object-cover" loading="lazy" />
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block font-medium">{item.name}</span>
                      <span className="text-muted-foreground">{Object.values(item.optionValues).join(", ")}</span>
                    </span>
                    <span className={`shrink-0 text-sm font-medium ${item.stock === 0 ? "text-destructive" : "text-yellow-800"}`}>
                      {item.stock === 0 ? "Hết hàng" : `Còn ${item.stock}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Đơn hàng theo trạng thái</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {ORDER_STATUS_NAMES.map((status) => {
            const count = data.orders[status] ?? 0
            return (
              <div key={status} className="grid grid-cols-[8.5rem_1fr_2rem] items-center gap-3 text-sm">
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
      </div>
    </AdminPage>
  )
}
