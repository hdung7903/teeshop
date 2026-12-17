import { and, eq, isNull } from "drizzle-orm"
import { listDesigns } from "@/server/designs"
import { notFound, route } from "@/server/http"
import { cartItems, designs } from "@/server/schema"

export const GET = route("user", async ({ db, user, params }) => {
  // Admin xem được mọi thiết kế (kể cả đã xoá) vì cần file để in đơn hàng.
  const where = user.role === "Administrator"
    ? eq(designs.id, params.id)
    : and(eq(designs.id, params.id), eq(designs.userId, user.id), isNull(designs.deletedAt))
  const { items: [design] } = await listDesigns(db, where, { pageSize: 1, offset: 0 })
  if (!design) throw notFound("Không tìm thấy thiết kế")
  return design
})

export const DELETE = route("user", async ({ db, user, params }) => {
  const [row] = await db.update(designs).set({ deletedAt: new Date() })
    .where(and(eq(designs.id, params.id), eq(designs.userId, user.id), isNull(designs.deletedAt))).returning({ id: designs.id })
  if (!row) throw notFound("Không tìm thấy thiết kế")
  await db.delete(cartItems).where(eq(cartItems.designId, params.id))
  return true
})
