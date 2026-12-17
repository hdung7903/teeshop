import { deleteProduct, getProduct } from "@/server/catalog"
import { route } from "@/server/http"
import { expireStaleOrders } from "@/server/orders"

export const GET = route("public", async ({ db, params }) => {
  await expireStaleOrders(db) // để tồn kho hiển thị đúng
  return getProduct(db, params.id)
})

export const DELETE = route("admin", async ({ db, params }) => {
  await deleteProduct(db, params.id)
  return true
})
