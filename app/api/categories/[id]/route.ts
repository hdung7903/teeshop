import { eq } from "drizzle-orm"
import { z } from "zod"
import { categoryIds, categoryTree, findCategory } from "@/server/catalog"
import { badRequest, notFound, route } from "@/server/http"
import { categories, products } from "@/server/schema"

export const GET = route("public", async ({ db, params }) => {
  const node = findCategory(await categoryTree(db), params.id)
  if (!node) throw notFound("Không tìm thấy danh mục")
  return node
})

export const PUT = route("admin", async ({ db, params, body }) => {
  const input = await body(z.object({ name: z.string().trim().min(1, "Tên danh mục là bắt buộc").max(100), parentCategoryId: z.uuid().nullish() }))
  const tree = await categoryTree(db)
  const node = findCategory(tree, params.id)
  if (!node) throw notFound("Không tìm thấy danh mục")
  if (input.parentCategoryId) {
    if (!findCategory(tree, input.parentCategoryId)) throw badRequest("Danh mục cha không tồn tại")
    if (categoryIds(node).includes(input.parentCategoryId)) throw badRequest("Không thể chuyển danh mục vào chính nó hoặc danh mục con của nó")
  }
  await db.update(categories).set({ name: input.name, parentId: input.parentCategoryId ?? null }).where(eq(categories.id, params.id))
  return findCategory(await categoryTree(db), params.id)
})

export const DELETE = route("admin", async ({ db, params }) => {
  const node = findCategory(await categoryTree(db), params.id)
  if (!node) throw notFound("Không tìm thấy danh mục")
  if (node.subCategories.length) throw badRequest("Danh mục còn danh mục con, hãy xoá hoặc chuyển chúng trước")
  const [used] = await db.select({ id: products.id }).from(products).where(eq(products.categoryId, params.id)).limit(1)
  if (used) throw badRequest("Danh mục đang hoặc đã từng có sản phẩm nên không thể xoá")
  await db.delete(categories).where(eq(categories.id, params.id))
  return params.id
})
