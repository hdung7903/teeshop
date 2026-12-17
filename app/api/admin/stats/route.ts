import { and, asc, eq, isNull, lte, sql } from "drizzle-orm"
import { variantImage } from "@/server/catalog"
import { route } from "@/server/http"
import { expireStaleOrders } from "@/server/orders"
import { ORDER_STATUSES, orders, products, users, variants } from "@/server/schema"

/** Phân loại còn từng này chiếc trở xuống thì nhắc nhập thêm hàng. */
const LOW_STOCK = 5

export const GET = route("admin", async ({ db }) => {
  await expireStaleOrders(db)
  const count = sql<number>`count(*)::int`
  const [[u], [p], byStatus, lowStock] = await Promise.all([
    db.select({ count }).from(users),
    db.select({ count }).from(products).where(isNull(products.deletedAt)),
    db.select({ status: orders.status, count }).from(orders).groupBy(orders.status),
    db.select({
      variantId: variants.id, productId: products.id, name: products.name, optionValues: variants.optionValues, stock: variants.stock, imageUrl: variantImage,
    }).from(variants).innerJoin(products, eq(products.id, variants.productId))
      .where(and(lte(variants.stock, LOW_STOCK), eq(variants.isActive, true), isNull(products.deletedAt)))
      .orderBy(asc(variants.stock), asc(products.name)).limit(100),
  ])
  return {
    totalUser: u.count,
    totalProduct: p.count,
    totalOrder: byStatus.reduce((sum, s) => sum + s.count, 0),
    orders: Object.fromEntries(ORDER_STATUSES.map((status) => [status, byStatus.find((s) => s.status === status)?.count ?? 0])),
    lowStock,
  }
})
