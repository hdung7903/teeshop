import { and, ilike, or, sql, type SQL } from "drizzle-orm"
import { likePattern } from "@/server/catalog"
import { paged, paging, route } from "@/server/http"
import { listOrders } from "@/server/orders"
import { orders, users } from "@/server/schema"

export const GET = route("admin", async ({ db, query }) => {
  const where: (SQL | undefined)[] = []
  const status = query.get("Status"), payment = query.get("PaymentStatus")
  if (status) where.push(sql`${orders.status} = ${status}`)
  if (payment) where.push(sql`${orders.paymentStatus} = ${payment}`)
  const name = query.get("CustomerName")?.trim()
  if (name) where.push(or(ilike(orders.recipientName, likePattern(name)), ilike(users.fullName, likePattern(name)), ilike(orders.paymentCode, likePattern(name))))
  const email = query.get("CustomerEmail")?.trim()
  if (email) where.push(ilike(users.email, likePattern(email)))
  const page = paging(query)
  const { items, total } = await listOrders(db, and(...where), page)
  return paged(items, total, page)
})
