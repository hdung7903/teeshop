import { and, eq, gte, ilike, inArray, isNull, lte, ne, or, sql, type SQL } from "drizzle-orm"
import { z } from "zod"
import { likePattern } from "@/server/catalog"
import { badRequest, notFound, paged, paging, route } from "@/server/http"
import { products, voucherProducts, vouchers } from "@/server/schema"
import { listVouchers } from "@/server/vouchers"

export const GET = route("public", async ({ db, query, user }) => {
  const where: SQL[] = []
  const active = query.get("IsActive")
  // Khách chỉ thấy voucher đang dùng được; admin thấy tất cả.
  if (user?.role !== "Administrator") {
    const now = new Date()
    where.push(eq(vouchers.isActive, true), lte(vouchers.startDate, now), gte(vouchers.endDate, now))
  } else if (active) where.push(eq(vouchers.isActive, active === "true"))
  const type = query.get("DiscountType")
  if (type) where.push(sql`${vouchers.discountType} = ${type}`)
  const term = query.get("SearchTerm")?.trim()
  if (term) where.push(or(ilike(vouchers.code, likePattern(term)), ilike(vouchers.description, likePattern(term)))!)
  const page = paging(query, 20)
  const { items, total } = await listVouchers(db, and(...where), page)
  return paged(items, total, page)
})

const input = z.object({
  voucherId: z.uuid().nullish(),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "Mã gồm 3-30 ký tự chữ, số, gạch nối"),
  description: z.string().trim().max(500),
  discountType: z.enum(["PERCENT", "FIXED_AMOUNT"]),
  discountValue: z.number().int().positive("Giá trị giảm phải lớn hơn 0").max(1_000_000_000),
  startDate: z.coerce.date(), endDate: z.coerce.date(),
  isActive: z.boolean(),
  productIds: z.array(z.uuid()).max(500),
}).refine((v) => v.discountType !== "PERCENT" || v.discountValue <= 100, { path: ["discountValue"], message: "Không thể giảm quá 100%" })
  .refine((v) => v.endDate > v.startDate, { path: ["endDate"], message: "Ngày kết thúc phải sau ngày bắt đầu" })

export const POST = route("admin", async ({ db, body }) => {
  const { voucherId, productIds, ...data } = await body(input)
  return db.transaction(async (tx) => {
    const [duplicate] = await tx.select({ id: vouchers.id }).from(vouchers)
      .where(and(eq(vouchers.code, data.code), voucherId ? ne(vouchers.id, voucherId) : undefined))
    if (duplicate) throw badRequest("Mã voucher đã tồn tại")
    const [saved] = voucherId
      ? await tx.update(vouchers).set(data).where(eq(vouchers.id, voucherId)).returning()
      : await tx.insert(vouchers).values(data).returning()
    if (!saved) throw notFound("Không tìm thấy voucher")
    await tx.delete(voucherProducts).where(eq(voucherProducts.voucherId, saved.id))
    if (productIds.length) {
      const valid = await tx.select({ id: products.id }).from(products).where(and(inArray(products.id, productIds), isNull(products.deletedAt)))
      // Danh sách rỗng nghĩa là "mọi sản phẩm", nên không được để nó rỗng ngoài ý muốn.
      if (!valid.length) throw badRequest("Các sản phẩm đã chọn không còn tồn tại")
      await tx.insert(voucherProducts).values(valid.map((p) => ({ voucherId: saved.id, productId: p.id })))
    }
    return saved.id
  })
})
