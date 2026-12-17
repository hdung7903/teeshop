import { searchUsers } from "@/server/catalog"
import { paged, paging, route } from "@/server/http"

export const GET = route("admin", async ({ db, query }) => {
  const page = paging(query)
  const { items, total } = await searchUsers(db, query, page)
  return paged(items, total, page)
})
