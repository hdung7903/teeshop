import { and, eq, sql } from "drizzle-orm"
import { paged, paging, rateLimit, route } from "@/server/http"
import { createOrder, getOrder, listOrders, orderInput } from "@/server/orders"
import { orders } from "@/server/schema"

export const GET = route("user", async ({ db, user, query }) => {
  const page = paging(query)
  const status = query.get("Status")
  const where = and(eq(orders.userId, user.id), status ? sql`${orders.status} = ${status}` : undefined)
  const { items, total } = await listOrders(db, where, page)
  return paged(items, total, page)
})

export const POST = route("user", async ({ db, user, body }) => {
  const input = await body(orderInput)
  await rateLimit(db, `order:${user.id}`, 20, 60)
  return getOrder(db, await createOrder(db, user.id, input), user.id)
})
