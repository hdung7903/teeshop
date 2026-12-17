import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { badRequest, route } from "@/server/http"
import { changeStatus, getOrder } from "@/server/orders"
import { ORDER_STATUSES, orders, PAYMENT_STATUSES } from "@/server/schema"

export const GET = route("admin", ({ db, params }) => getOrder(db, params.id))

export const PATCH = route("admin", async ({ db, params, body }) => {
  const input = await body(z.union([
    z.object({ status: z.number().int().min(0).max(8), restock: z.boolean().optional(), notes: z.string().trim().max(1000).optional() }),
    z.object({ paymentStatus: z.number().int().min(0).max(5) }),
  ]))
  if ("status" in input) {
    const to = ORDER_STATUSES[input.status]
    if (to === "CANCELLED" || to === "EXPIRED") throw badRequest("Admin không thể chuyển đơn sang trạng thái này")
    await changeStatus(db, params.id, to, input)
  } else {
    const to = PAYMENT_STATUSES[input.paymentStatus]
    const from = ({ REFUNDING: "ONLINE_PAYMENT_PAID", REFUNDED: "REFUNDING" } as const)[to as "REFUNDING" | "REFUNDED"]
    const [row] = from
      ? await db.update(orders).set({ paymentStatus: to }).where(and(eq(orders.id, params.id), eq(orders.paymentStatus, from))).returning({ id: orders.id })
      : []
    if (!row) throw badRequest("Không thể chuyển sang trạng thái thanh toán này")
  }
  return getOrder(db, params.id)
})
