import { eq } from "drizzle-orm"
import { notFound, route } from "@/server/http"
import { sampleImages } from "@/server/schema"

export const DELETE = route("admin", async ({ db, params }) => {
  const [row] = await db.delete(sampleImages).where(eq(sampleImages.id, params.id)).returning({ id: sampleImages.id })
  if (!row) throw notFound("Không tìm thấy ảnh")
  return true
})
