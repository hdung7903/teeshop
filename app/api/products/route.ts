import { productInput, saveProduct, searchProducts } from "@/server/catalog"
import { paged, paging, route } from "@/server/http"

export const GET = route("public", async ({ db, query }) => {
  const page = paging(query, 12)
  const { items, total } = await searchProducts(db, query, page)
  return paged(items, total, page)
})

// productId = null để tạo mới, có giá trị để cập nhật.
export const POST = route("admin", async ({ db, body }) => saveProduct(db, await body(productInput)))
