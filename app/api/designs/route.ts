import { randomUUID } from "node:crypto"
import { and, eq, ilike, isNull, type SQL } from "drizzle-orm"
import { z } from "zod"
import { assertOptionValue, imageUrl, likePattern } from "@/server/catalog"
import { listDesigns } from "@/server/designs"
import { badRequest, paged, paging, rateLimit, route } from "@/server/http"
import { designs, templates } from "@/server/schema"

export const GET = route("user", async ({ db, user, query }) => {
  const where: (SQL | undefined)[] = [eq(designs.userId, user.id), isNull(designs.deletedAt)]
  const term = query.get("SearchTerm")?.trim()
  if (term) where.push(ilike(designs.name, likePattern(term)))
  const page = paging(query, 12)
  const { items, total } = await listDesigns(db, and(...where), page)
  return paged(items, total, page)
})

export const POST = route("user", async ({ db, user, body }) => {
  const input = await body(z.object({
    productId: z.uuid(), productOptionValueId: z.uuid(), name: z.string().trim().min(1).max(200),
    icons: z.array(z.object({ imageUrl, sampleImageId: z.uuid().optional() })).min(1, "Hãy thêm ít nhất một hình vào áo").max(40),
    templates: z.array(z.object({ templateId: z.uuid(), designImageUrl: imageUrl })).min(1, "Thiếu ảnh thiết kế").max(10),
  }))
  await rateLimit(db, `design:${user.id}`, 30, 60)
  const option = await assertOptionValue(db, input.productId, input.productOptionValueId)
  const allowed = await db.select().from(templates)
    .where(and(eq(templates.productId, input.productId), eq(templates.optionValueId, input.productOptionValueId)))
  const [row] = await db.insert(designs).values({
    userId: user.id, productId: input.productId, optionValueId: input.productOptionValueId,
    optionName: option.optionName, optionValue: option.value, name: input.name,
    icons: input.icons.map((i) => ({ id: randomUUID(), ...i })),
    templates: input.templates.map((t) => {
      const template = allowed.find((a) => a.id === t.templateId)
      if (!template) throw badRequest("Mẫu in không thuộc sản phẩm này")
      return { ...t, printAreaName: template.printAreaName, templateImageUrl: template.imageUrl }
    }),
  }).returning({ id: designs.id })
  return row.id
})
