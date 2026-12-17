import { and, desc, eq, exists } from "drizzle-orm"
import { route } from "@/server/http"
import { feedbacks, orderItems, users } from "@/server/schema"

export const GET = route("public", async ({ db, params }) => {
  const rows = await db.select({ f: feedbacks, name: users.fullName, userId: users.id }).from(feedbacks)
    .innerJoin(users, eq(users.id, feedbacks.userId))
    .where(exists(db.select({ id: orderItems.id }).from(orderItems)
      .where(and(eq(orderItems.orderId, feedbacks.orderId), eq(orderItems.productId, params.id)))))
    .orderBy(desc(feedbacks.createdAt)).limit(100)
  return {
    feedbacks: rows.map(({ f, name, userId }) => ({
      id: f.id, productId: params.id, feedback: f.feedback, rating: f.rating, createdAt: f.createdAt,
      createdBy: { userId, name: name || "Khách hàng", email: null },
    })),
    averageRating: rows.length ? rows.reduce((sum, r) => sum + r.f.rating, 0) / rows.length : 0,
    totalCount: rows.length,
  }
})
