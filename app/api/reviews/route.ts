import { desc, eq, gte } from "drizzle-orm"
import { z } from "zod"
import { badRequest, route } from "@/server/http"
import { getOrder } from "@/server/orders"
import { feedbacks, orderItems, users } from "@/server/schema"

/** Vài đánh giá tốt gần nhất cho trang chủ. */
export const GET = route("public", async ({ db }) => {
  const rows = await db.selectDistinctOn([feedbacks.createdAt, feedbacks.id], {
    id: feedbacks.id, rating: feedbacks.rating, feedback: feedbacks.feedback, name: users.fullName, productName: orderItems.name,
  }).from(feedbacks)
    .innerJoin(users, eq(users.id, feedbacks.userId))
    .innerJoin(orderItems, eq(orderItems.orderId, feedbacks.orderId))
    .where(gte(feedbacks.rating, 4)).orderBy(desc(feedbacks.createdAt), feedbacks.id).limit(3)
  return rows.map((r) => ({ ...r, name: r.name || "Khách hàng" }))
})

export const POST = route("user", async ({ db, user, body }) => {
  const input = await body(z.object({
    orderId: z.uuid(), rating: z.number().int().min(1).max(5), feedback: z.string().trim().min(1, "Vui lòng nhập nội dung đánh giá").max(2000),
  }))
  const order = await getOrder(db, input.orderId, user.id)
  if (order.status !== "CONFIRM_RECEIVED") throw badRequest("Bạn chỉ có thể đánh giá sau khi đã nhận hàng")
  const [row] = await db.insert(feedbacks).values({ ...input, userId: user.id }).onConflictDoNothing().returning({ id: feedbacks.id })
  if (!row) throw badRequest("Bạn đã đánh giá đơn hàng này rồi")
  return { id: row.id }
})
