import { and, eq, ilike, sql, type SQL } from "drizzle-orm"
import { z } from "zod"
import { assertOptionValue, imageUrl, likePattern, templateQuery, toTemplate } from "@/server/catalog"
import { notFound, paged, paging, route } from "@/server/http"
import { toSearchText } from "@/server/pricing"
import { products, templates } from "@/server/schema"

export const GET = route("public", async ({ db, query }) => {
  const where: SQL[] = []
  const productId = z.uuid().safeParse(query.get("ProductId"))
  const valueId = z.uuid().safeParse(query.get("ProductOptionValueId"))
  if (productId.success) where.push(eq(templates.productId, productId.data))
  if (valueId.success) where.push(eq(templates.optionValueId, valueId.data))
  const term = query.get("SearchTerm")?.trim()
  if (term) where.push(ilike(products.searchText, likePattern(toSearchText(term))))
  const page = paging(query, 100)
  const all = await templateQuery(db, and(...where, sql`true`))
  return paged(all.slice(page.offset, page.offset + page.pageSize).map(toTemplate), all.length, page)
})

export const POST = route("admin", async ({ db, body }) => {
  const input = await body(z.object({
    templateId: z.uuid().nullish(), productId: z.uuid(), productOptionValueId: z.uuid("Vui lòng chọn màu sắc"),
    printAreaName: z.string().trim().min(1, "Vui lòng nhập vùng in").max(100), imageUrl,
  }))
  await assertOptionValue(db, input.productId, input.productOptionValueId)
  const row = { productId: input.productId, optionValueId: input.productOptionValueId, printAreaName: input.printAreaName, imageUrl: input.imageUrl }
  const [saved] = input.templateId
    ? await db.update(templates).set(row).where(eq(templates.id, input.templateId)).returning({ id: templates.id })
    : await db.insert(templates).values(row).returning({ id: templates.id })
  if (!saved) throw notFound("Không tìm thấy mẫu in")
  return saved.id
})
