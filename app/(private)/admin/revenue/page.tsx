"use client"

import { useEffect, useState } from "react"
import { AdminPage } from "@/components/admin/admin-page"
import { RevenueChart } from "@/components/admin/revenue-chart"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { errorText } from "@/lib/api"
import { getRevenueStatistics } from "@/services/adminServices"
import { formatVND } from "@/utils/format"

type Filters = Parameters<typeof getRevenueStatistics>[0]
type Totals = NonNullable<Awaited<ReturnType<typeof getRevenueStatistics>>["data"]>

const now = new Date()
const YEARS = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i)

export default function RevenuePage() {
  const [filters, setFilters] = useState<Filters>({ month: now.getMonth() + 1, year: now.getFullYear(), orderType: "ALL" })
  const [totals, setTotals] = useState<Totals | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    getRevenueStatistics(filters).then((res) => {
      if (!active) return
      setTotals(res.data ?? null)
      setError(res.success ? "" : errorText(res))
    })
    return () => { active = false }
  }, [filters])

  return (
    <AdminPage title="Doanh thu" description="Tính các đơn đã nhận hàng hoặc đã thanh toán, theo ngày đặt.">
      <div className="flex flex-wrap gap-2">
        <Select value={String(filters.month)} onValueChange={(v) => setFilters((f) => ({ ...f, month: Number(v) }))}>
          <SelectTrigger className="w-[130px]" aria-label="Tháng"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Array.from({ length: 12 }, (_, i) => <SelectItem key={i} value={String(i + 1)}>Tháng {i + 1}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={String(filters.year)} onValueChange={(v) => setFilters((f) => ({ ...f, year: Number(v) }))}>
          <SelectTrigger className="w-[120px]" aria-label="Năm"><SelectValue /></SelectTrigger>
          <SelectContent>{YEARS.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={filters.orderType} onValueChange={(v) => setFilters((f) => ({ ...f, orderType: v as Filters["orderType"] }))}>
          <SelectTrigger className="w-[220px]" aria-label="Cách thanh toán"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Mọi cách thanh toán</SelectItem>
            <SelectItem value="ONLINE">Chuyển khoản</SelectItem>
            <SelectItem value="COD">Thanh toán khi nhận</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {error ? (
        <p className="p-8 text-center text-destructive">{error}</p>
      ) : !totals ? (
        <div className="flex justify-center p-8"><Spinner className="h-8 w-8" /></div>
      ) : (
        <>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["Doanh thu", formatVND(totals.totalRevenue)],
            ["Đơn đã bán", totals.totalOrder.toLocaleString("vi-VN")],
            ["Sản phẩm đã bán", totals.totalQuantity.toLocaleString("vi-VN")],
          ].map(([label, value]) => (
            <Card key={label}>
              <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{label}</CardTitle></CardHeader>
              <CardContent className="text-2xl font-bold">{value}</CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader><CardTitle>Doanh thu theo ngày</CardTitle></CardHeader>
          <CardContent><RevenueChart daily={totals.daily} /></CardContent>
        </Card>
        </>
      )}
    </AdminPage>
  )
}
