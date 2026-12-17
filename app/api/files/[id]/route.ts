import { eq } from "drizzle-orm"
import { notFound, route } from "@/server/http"
import { files } from "@/server/schema"

export const GET = route("public", async ({ db, params }) => {
  const [file] = await db.select().from(files).where(eq(files.id, params.id))
  if (!file) throw notFound("Không tìm thấy ảnh")
  return new Response(new Uint8Array(file.data), {
    headers: { "Content-Type": file.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  })
})
