import { eq } from "drizzle-orm"
import { z } from "zod"
import {
  consumeCode, createSession, destroySession, DUMMY_HASH, hashPassword, isDemoAccount, issueCode, toProfile, verifyPassword, type SessionUser,
} from "@/server/auth"
import type { Db } from "@/server/db"
import { badRequest, clientIp, HttpError, notFound, rateLimit, route } from "@/server/http"
import { mailEnabled, sendCode } from "@/server/mail"
import { sessions, users } from "@/server/schema"

const email = z.string().trim().toLowerCase().pipe(z.email("Email không hợp lệ"))
const password = z.string().min(8, "Mật khẩu phải có ít nhất 8 ký tự").max(200)
const code = z.string().trim().length(6, "Mã gồm 6 chữ số")

type Input = { req: Request; db: Db; user: SessionUser | null; body: <T extends z.ZodType>(s: T) => Promise<z.infer<T>> }

const findUser = async (db: Db, value: string) => (await db.select().from(users).where(eq(users.email, value)))[0]

const actions: Record<string, (i: Input) => Promise<unknown>> = {
  async register({ req, db, body }) {
    const input = await body(z.object({ email, password, fullName: z.string().trim().min(2, "Vui lòng nhập họ tên").max(100) }))
    await rateLimit(db, `register:${clientIp(req)}`, 10, 60)
    const [user] = await db.insert(users).values({
      email: input.email, fullName: input.fullName, passwordHash: await hashPassword(input.password), emailVerified: !mailEnabled(),
    }).onConflictDoNothing().returning()
    if (!user) throw badRequest("Email này đã được đăng ký", "EMAIL_EXISTS")
    if (mailEnabled()) {
      await sendCode(user.email, "verify", await issueCode(db, user.email, "verify"))
      return { needsVerification: true, user: null }
    }
    await createSession(db, user.id)
    return { needsVerification: false, user: toProfile(user) }
  },

  async login({ req, db, body }) {
    const input = await body(z.object({ email, password: z.string().max(200) }))
    await rateLimit(db, `login-ip:${clientIp(req)}`, 50, 15)
    await rateLimit(db, `login:${clientIp(req)}:${input.email}`, 10, 15)
    const user = await findUser(db, input.email)
    const ok = await verifyPassword(input.password, user?.passwordHash ?? DUMMY_HASH)
    if (!user || !ok) throw badRequest("Email hoặc mật khẩu không đúng", "INVALID_CREDENTIALS")
    if (user.isBanned) throw new HttpError(403, "ACCOUNT_BANNED", "Tài khoản đã bị khoá, vui lòng liên hệ cửa hàng")
    if (!user.emailVerified && mailEnabled()) throw new HttpError(403, "ACCOUNT_EMAIL_NOT_VERIFIED", "Email chưa được xác thực")
    await createSession(db, user.id)
    return toProfile(user)
  },

  async logout({ db }) {
    await destroySession(db)
  },

  async "request-verification"({ req, db, body }) {
    const input = await body(z.object({ email }))
    await rateLimit(db, `mail:${clientIp(req)}`, 5, 15)
    const user = await findUser(db, input.email)
    if (user && !user.emailVerified) await sendCode(user.email, "verify", await issueCode(db, user.email, "verify"))
  },

  async "verify-email"({ req, db, body }) {
    const input = await body(z.object({ email, verificationCode: code }))
    await rateLimit(db, `code:${clientIp(req)}`, 20, 15)
    if (!(await consumeCode(db, input.email, "verify", input.verificationCode))) throw badRequest("Mã không đúng hoặc đã hết hạn", "INVALID_CODE")
    await db.update(users).set({ emailVerified: true }).where(eq(users.email, input.email))
  },

  async "forgot-password"({ req, db, body }) {
    const input = await body(z.object({ email }))
    if (!mailEnabled() && process.env.NODE_ENV === "production") {
      throw new HttpError(503, "MAIL_DISABLED", "Cửa hàng chưa bật gửi email, vui lòng liên hệ để được hỗ trợ đặt lại mật khẩu")
    }
    await rateLimit(db, `mail:${clientIp(req)}`, 5, 15)
    const user = await findUser(db, input.email)
    if (user && !isDemoAccount(user)) await sendCode(user.email, "reset", await issueCode(db, user.email, "reset"))
  },

  async "reset-password"({ req, db, body }) {
    const input = await body(z.object({ email, resetCode: code, newPassword: password }))
    await rateLimit(db, `code:${clientIp(req)}`, 20, 15)
    if (!(await consumeCode(db, input.email, "reset", input.resetCode))) throw badRequest("Mã không đúng hoặc đã hết hạn", "INVALID_CODE")
    const [user] = await db.update(users).set({ passwordHash: await hashPassword(input.newPassword), emailVerified: true })
      .where(eq(users.email, input.email)).returning({ id: users.id })
    if (user) await db.delete(sessions).where(eq(sessions.userId, user.id))
  },

  async "change-password"({ db, user, body }) {
    if (!user) throw new HttpError(401, "UNAUTHORIZED", "Vui lòng đăng nhập để tiếp tục")
    if (isDemoAccount(user)) throw new HttpError(403, "DEMO_ACCOUNT", "Đây là tài khoản demo dùng chung nên không đổi được mật khẩu")
    await rateLimit(db, `change-password:${user.id}`, 10, 15)
    const input = await body(z.object({ currentPassword: z.string().max(200), newPassword: password }))
    if (!(await verifyPassword(input.currentPassword, user.passwordHash))) throw badRequest("Mật khẩu hiện tại không đúng", "WRONG_PASSWORD")
    await db.update(users).set({ passwordHash: await hashPassword(input.newPassword) }).where(eq(users.id, user.id))
    await db.delete(sessions).where(eq(sessions.userId, user.id)) // đăng xuất mọi thiết bị khác
    await createSession(db, user.id)
  },
}

export const POST = route("public", async ({ params, ...input }) => {
  if (!Object.hasOwn(actions, params.action)) throw notFound("Không tìm thấy API")
  return actions[params.action](input)
})
