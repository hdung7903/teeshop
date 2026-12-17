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
  const where = and(
    soldOrders(), sql`to_char(${orders.createdAt} at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM') = ${month}`,
    OrderType === "ALL" ? undefined : eq(orders.paymentMethod, OrderType === "COD" ? "COD" : "ONLINE_PAYMENT"),
  )
  const [[total], [items]] = await Promise.all([
    db.select({ revenue: sql<string>`coalesce(sum(${orders.totalAmount}), 0)`, count: sql<number>`count(*)::int` }).from(orders).where(where),
    db.select({ quantity: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int` }).from(orderItems)
      .where(inArray(orderItems.orderId, db.select({ id: orders.id }).from(orders).where(where))),
  ])
  return { totalRevenue: Number(total.revenue), totalOrder: total.count, totalQuantity: items.quantity }
})
