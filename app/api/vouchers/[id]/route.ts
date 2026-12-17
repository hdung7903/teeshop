import { eq } from "drizzle-orm"
import { notFound, route } from "@/server/http"
import { vouchers } from "@/server/schema"
import { listVouchers } from "@/server/vouchers"

export const GET = route("admin", async ({ db, params }) => {
  const { items: [voucher] } = await listVouchers(db, eq(vouchers.id, params.id), { pageSize: 1, offset: 0 })
  if (!voucher) throw notFound("Không tìm thấy voucher")
  return { ...voucher, productDetails: voucher.products }
})

export const DELETE = route("admin", async ({ db, params }) => {
  const [row] = await db.delete(vouchers).where(eq(vouchers.id, params.id)).returning({ id: vouchers.id })
  if (!row) throw notFound("Không tìm thấy voucher")
  return true
})
