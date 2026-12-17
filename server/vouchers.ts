import { desc, eq, inArray, sql, type SQL } from "drizzle-orm"
import type { Db } from "./db"
import { products, voucherProducts, vouchers } from "./schema"

export async function listVouchers(db: Db, where: SQL | undefined, page: { pageSize: number; offset: number }) {
  const [rows, [{ total }]] = await Promise.all([
    db.select().from(vouchers).where(where).orderBy(desc(vouchers.createdAt)).limit(page.pageSize).offset(page.offset),
    db.select({ total: sql<number>`count(*)::int` }).from(vouchers).where(where),
  ])
  const linked = rows.length
    ? await db.select({ voucherId: voucherProducts.voucherId, p: products }).from(voucherProducts)
        .innerJoin(products, eq(products.id, voucherProducts.productId)).where(inArray(voucherProducts.voucherId, rows.map((r) => r.id)))
    : []
  return {
    total,
    items: rows.map(({ updatedAt, ...v }) => ({
      ...v, lastModifiedAt: updatedAt,
      // Trang danh sách đọc id/name, form chỉnh sửa đọc productId/productName.
      products: linked.filter((l) => l.voucherId === v.id).map(({ p }) => ({
        id: p.id, name: p.name, description: p.description, imageUrl: p.imageUrl, basePrice: p.basePrice,
        productId: p.id, productName: p.name, productImageUrl: p.imageUrl,
      })),
    })),
  }
}
