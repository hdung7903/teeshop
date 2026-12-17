import { and, desc, eq, sql, type SQL } from "drizzle-orm"
import type { Db } from "./db"
import { designs, products } from "./schema"

export async function listDesigns(db: Db, where: SQL | undefined, page: { pageSize: number; offset: number }) {
  const [rows, [{ total }]] = await Promise.all([
    db.select({ d: designs, p: products }).from(designs).innerJoin(products, eq(products.id, designs.productId))
      .where(and(where)).orderBy(desc(designs.createdAt)).limit(page.pageSize).offset(page.offset),
    db.select({ total: sql<number>`count(*)::int` }).from(designs).innerJoin(products, eq(products.id, designs.productId)).where(and(where)),
  ])
  return {
    total,
    items: rows.map(({ d, p }) => ({
      id: d.id, productId: d.productId, productOptionValueId: d.optionValueId ?? "", name: d.name,
      createdAt: d.createdAt, lastModifiedAt: d.updatedAt, productName: p.name, productOptionValue: d.optionValue,
      icons: d.icons.map((i) => ({ ...i, productDesignId: d.id })), templates: d.templates.map((t) => ({ ...t, productDesignId: d.id })),
      product: { id: p.id, name: p.name, description: p.description, imageUrl: p.imageUrl },
      productOptionValueDetail: { id: d.optionValueId ?? "", value: d.optionValue, optionName: d.optionName },
    })),
  }
}
