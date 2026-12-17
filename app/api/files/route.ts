import { badRequest, rateLimit, route } from "@/server/http"
import { files } from "@/server/schema"

const MAX_BYTES = 4 * 1024 * 1024 // Vercel giới hạn body 4.5MB

/** Nhìn vào nội dung thật thay vì tin phần mở rộng. Không nhận SVG vì SVG chạy được script. */
function detectImage(b: Buffer) {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png"
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg"
  if (b.toString("latin1", 0, 4) === "GIF8") return "image/gif"
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp"
  return null
}

export const POST = route("user", async ({ req, db, user }) => {
  if (Number(req.headers.get("content-length")) > MAX_BYTES + 10_000) throw badRequest("Ảnh tối đa 4MB", "FILE_TOO_LARGE")
  await rateLimit(db, `upload:${user.id}`, 200, 60)
  const file = (await req.formData().catch(() => null))?.get("file")
  if (!(file instanceof File)) throw badRequest("Vui lòng chọn ảnh")
  if (file.size > MAX_BYTES) throw badRequest("Ảnh tối đa 4MB", "FILE_TOO_LARGE")
  const data = Buffer.from(await file.arrayBuffer())
  const mime = detectImage(data)
  if (!mime) throw badRequest("Chỉ hỗ trợ ảnh PNG, JPG, WebP hoặc GIF", "FILE_TYPE")
  const [row] = await db.insert(files).values({ userId: user.id, mime, data }).returning({ id: files.id })
  return `/api/files/${row.id}`
})
