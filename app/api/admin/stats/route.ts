import { isNull, sql } from "drizzle-orm"
import { route } from "@/server/http"
import { expireStaleOrders } from "@/server/orders"
import { ORDER_STATUSES, orders, products, users } from "@/server/schema"

export const GET = route("admin", async ({ db }) => {
  await expireStaleOrders(db)
  const count = sql<number>`count(*)::int`
  const [[u], [p], byStatus] = await Promise.all([
    db.select({ count }).from(users),
    db.select({ count }).from(products).where(isNull(products.deletedAt)),
    db.select({ status: orders.status, count }).from(orders).groupBy(orders.status),
  ])
  return {
    totalUser: u.count,
    totalProduct: p.count,
    totalOrder: byStatus.reduce((sum, s) => sum + s.count, 0),
    orders: Object.fromEntries(ORDER_STATUSES.map((status) => [status, byStatus.find((s) => s.status === status)?.count ?? 0])),
  }
})
