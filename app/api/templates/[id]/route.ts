import { eq } from "drizzle-orm"
import { templateQuery, toTemplate } from "@/server/catalog"
import { notFound, route } from "@/server/http"
import { templates } from "@/server/schema"

export const GET = route("public", async ({ db, params }) => {
  const [row] = await templateQuery(db, eq(templates.id, params.id))
  if (!row) throw notFound("Không tìm thấy mẫu in")
  return toTemplate(row)
})

export const DELETE = route("admin", async ({ db, params }) => {
  const [row] = await db.delete(templates).where(eq(templates.id, params.id)).returning({ id: templates.id })
  if (!row) throw notFound("Không tìm thấy mẫu in")
  return true
})
