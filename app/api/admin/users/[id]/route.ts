import { eq } from "drizzle-orm"
import { z } from "zod"
import { toProfile } from "@/server/auth"
import { badRequest, notFound, route } from "@/server/http"
import { sessions, users } from "@/server/schema"

export const GET = route("admin", async ({ db, params }) => {
  const [row] = await db.select().from(users).where(eq(users.id, params.id))
  if (!row) throw notFound("Không tìm thấy người dùng")
  return toProfile(row)
})

export const PATCH = route("admin", async ({ db, user, params, body }) => {
  const input = await body(z.object({ isBanned: z.boolean().optional(), role: z.enum(["User", "Administrator"]).optional() })
    .refine((v) => v.isBanned !== undefined || v.role, "Không có gì để cập nhật"))
  // Nhờ vậy luôn còn ít nhất một admin.
  if (params.id === user.id) throw badRequest("Bạn không thể tự khoá hoặc đổi vai trò của chính mình")
  const [row] = await db.update(users).set(input).where(eq(users.id, params.id)).returning()
  if (!row) throw notFound("Không tìm thấy người dùng")
  if (input.isBanned) await db.delete(sessions).where(eq(sessions.userId, row.id))
  return toProfile(row)
})
