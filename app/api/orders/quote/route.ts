import { z } from "zod"
import { rateLimit, route } from "@/server/http"
import { orderLines, quote, toQuote } from "@/server/orders"

/** Tính thử tiền (áp mã giảm giá) mà không tạo đơn. */
export const POST = route("user", async ({ db, user, body }) => {
  const input = await body(z.object({ orderItems: orderLines, voucherCode: z.string().trim().max(50).optional() }))
  await rateLimit(db, `quote:${user.id}`, 60, 15) // chặn dò mã giảm giá
  return toQuote(await quote(db, user.id, input.orderItems, input.voucherCode || undefined))
})
