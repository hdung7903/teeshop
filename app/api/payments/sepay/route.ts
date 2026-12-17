import { timingSafeEqual } from "node:crypto"
import { eq } from "drizzle-orm"
import { z } from "zod"
import { HttpError, route } from "@/server/http"
import { expireStaleOrders, markPaid, PAYMENT_CODE_PATTERN } from "@/server/orders"
import { bankTransactions, orders } from "@/server/schema"

function authorized(header: string | null) {
  const key = process.env.SEPAY_API_KEY
  if (!key || !header) return false
  const expected = Buffer.from(`Apikey ${key}`), actual = Buffer.from(header)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

/** SePay gọi vào đây mỗi khi tài khoản ngân hàng của shop có biến động số dư. */
export const POST = route("public", async ({ req, db, body }) => {
  if (!authorized(req.headers.get("authorization"))) throw new HttpError(401, "UNAUTHORIZED", "Sai API key")
  const tx = await body(z.object({
    id: z.union([z.number(), z.string()]).transform(String),
    content: z.string().nullish().transform((v) => v ?? ""),
    transferType: z.string(), transferAmount: z.number().int(),
  }))
  if (tx.transferType !== "in") return null

  await expireStaleOrders(db)
  const code = tx.content.toUpperCase().match(PAYMENT_CODE_PATTERN)?.[0]
  const [order] = code ? await db.select().from(orders).where(eq(orders.paymentCode, code)) : []
  // Ghi nhận giao dịch và xác nhận đơn trong cùng một transaction: nếu lỗi giữa chừng, SePay gửi lại vẫn xử lý được.
  await db.transaction(async (t) => {
    const [fresh] = await t.insert(bankTransactions)
      .values({ id: tx.id, orderId: order?.id, amount: tx.transferAmount, content: tx.content }).onConflictDoNothing().returning()
    if (fresh && order && tx.transferAmount >= order.totalAmount) await markPaid(t, order.id)
  })
  return null
})
