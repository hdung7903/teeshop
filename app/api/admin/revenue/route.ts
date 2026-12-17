import { and, eq, inArray, sql } from "drizzle-orm"
import { z } from "zod"
import { route } from "@/server/http"
import { soldOrders } from "@/server/orders"
import { orderItems, orders } from "@/server/schema"

export const GET = route("admin", async ({ db, query }) => {
  const now = new Date()
  const { Month, Year, OrderType } = z.object({
    Month: z.coerce.number().int().min(1).max(12).default(now.getMonth() + 1),
    Year: z.coerce.number().int().min(2000).max(2100).default(now.getFullYear()),
    OrderType: z.enum(["ALL", "ONLINE", "COD"]).default("ALL"),
  }).parse(Object.fromEntries(query))
  // Tính theo giờ Việt Nam, không theo giờ của máy chủ.
  const month = `${Year}-${String(Month).padStart(2, "0")}`
  const day = sql<string>`to_char(${orders.createdAt} at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD')`
  const where = and(
    soldOrders(), sql`left(${day}, 7) = ${month}`,
    OrderType === "ALL" ? undefined : eq(orders.paymentMethod, OrderType === "COD" ? "COD" : "ONLINE_PAYMENT"),
  )
  const [byDay, [items]] = await Promise.all([
    db.select({ date: day, revenue: sql<string>`sum(${orders.totalAmount})`, orders: sql<number>`count(*)::int` }).from(orders).where(where).groupBy(day),
    db.select({ quantity: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int` }).from(orderItems)
      .where(inArray(orderItems.orderId, db.select({ id: orders.id }).from(orders).where(where))),
  ])
  const daily = Array.from({ length: new Date(Year, Month, 0).getDate() }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, "0")}`
    const found = byDay.find((d) => d.date === date)
    return { date, revenue: Number(found?.revenue ?? 0), orders: found?.orders ?? 0 }
  })
  return {
    totalRevenue: daily.reduce((sum, d) => sum + d.revenue, 0), totalOrder: daily.reduce((sum, d) => sum + d.orders, 0),
    totalQuantity: items.quantity, daily,
  }
})
