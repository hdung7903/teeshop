"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip } from "@/components/ui/chart"
import type { DailyRevenue } from "@/types/admin"
import { formatVND } from "@/utils/format"

const dayOf = (date: string) => Number(date.slice(8))
const shortDate = (date: string) => `${dayOf(date)}/${Number(date.slice(5, 7))}`
const shortMoney = (v: number) =>
  v >= 1_000_000 ? `${(v / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tr` : v >= 1000 ? `${v / 1000}k` : String(v)

/** Cột doanh thu của từng ngày trong tháng. Số liệu chính xác có trong bảng bên dưới. */
export function RevenueChart({ daily }: { daily: DailyRevenue[] }) {
  const sold = daily.filter((d) => d.orders > 0)
  if (sold.length === 0) return <p className="py-12 text-center text-sm text-muted-foreground">Chưa có đơn nào trong tháng này.</p>
  const best = sold.reduce((a, b) => (b.revenue > a.revenue ? b : a))

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Cao nhất ngày {shortDate(best.date)}: {formatVND(best.revenue)}</p>
      <ChartContainer config={{ revenue: { label: "Doanh thu", color: "var(--primary)" } }} className="aspect-auto h-64 w-full">
        <BarChart data={daily} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} accessibilityLayer>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="date" tickFormatter={(d) => String(dayOf(d))} tickLine={false} axisLine={false} tickMargin={8} minTickGap={12} />
          <YAxis tickFormatter={shortMoney} tickLine={false} axisLine={false} width={48} />
          <ChartTooltip
            content={({ active, payload }) => {
              const day = payload?.[0]?.payload as DailyRevenue | undefined
              if (!active || !day) return null
              return (
                <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-lg">
                  <p className="text-sm font-semibold">{formatVND(day.revenue)}</p>
                  <p className="text-muted-foreground">Ngày {shortDate(day.date)}, {day.orders} đơn</p>
                </div>
              )
            }}
          />
          <Bar dataKey="revenue" fill="var(--color-revenue)" maxBarSize={24} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartContainer>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Xem dạng bảng</summary>
        <table className="mt-2 w-full max-w-md tabular-nums">
          <thead className="text-left text-muted-foreground"><tr><th className="py-1 font-normal">Ngày</th><th className="font-normal">Số đơn</th><th className="text-right font-normal">Doanh thu</th></tr></thead>
          <tbody>
            {sold.map((d) => (
              <tr key={d.date} className="border-t"><td className="py-1">{shortDate(d.date)}</td><td>{d.orders}</td><td className="text-right">{formatVND(d.revenue)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
