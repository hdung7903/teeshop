import { eq } from "drizzle-orm"
import { z } from "zod"
import { isDemoAccount, toProfile } from "@/server/auth"
import { HttpError, route } from "@/server/http"
import { users } from "@/server/schema"

// Khách chưa đăng nhập nhận null thay vì lỗi 401, vì đây là trạng thái bình thường.
export const GET = route("public", async ({ user }) => (user ? toProfile(user) : null))

export const PATCH = route("user", async ({ db, user, body }) => {
  if (isDemoAccount(user)) throw new HttpError(403, "DEMO_ACCOUNT", "Đây là tài khoản demo dùng chung nên không đổi được hồ sơ")
  const input = await body(z.object({
    fullName: z.string().trim().min(2, "Vui lòng nhập họ tên").max(100),
    phone: z.string().trim().max(20).optional(),
    bio: z.string().trim().max(1000).optional(),
  }))
  const [updated] = await db.update(users).set({ fullName: input.fullName, phone: input.phone || null, bio: input.bio || null })
    .where(eq(users.id, user.id)).returning()
  return toProfile(updated)
})
