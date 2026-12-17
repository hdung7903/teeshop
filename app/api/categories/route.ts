import { eq } from "drizzle-orm"
import { z } from "zod"
import { categoryTree } from "@/server/catalog"
import { badRequest, route } from "@/server/http"
import { categories } from "@/server/schema"

export const GET = route("public", ({ db }) => categoryTree(db))

export const POST = route("admin", async ({ db, body }) => {
  const input = await body(z.object({ name: z.string().trim().min(1, "Tên danh mục là bắt buộc").max(100), parentCategoryId: z.uuid().nullish() }))
  if (input.parentCategoryId) {
    const [parent] = await db.select().from(categories).where(eq(categories.id, input.parentCategoryId))
    if (!parent) throw badRequest("Danh mục cha không tồn tại")
  }
  const [row] = await db.insert(categories).values({ name: input.name, parentId: input.parentCategoryId }).returning()
  return { id: row.id, name: row.name, parentCategoryId: row.parentId, subCategories: [] }
})
