import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto"
import { promisify } from "node:util"
import { and, eq, gt, lt, sql } from "drizzle-orm"
import { cookies } from "next/headers"
import type { Db } from "./db"
import { emailCodes, sessions, users } from "./schema"

const COOKIE = "teecraft_session"
const SESSION_DAYS = 30
const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex")

export type SessionUser = typeof users.$inferSelect

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  return `${salt.toString("hex")}:${(await scryptAsync(password, salt, 64)).toString("hex")}`
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":")
  const actual = await scryptAsync(password, Buffer.from(salt, "hex"), 64)
  return timingSafeEqual(actual, Buffer.from(hash, "hex"))
}

// Dùng khi email không tồn tại, để thời gian phản hồi không tiết lộ email nào đã đăng ký.
export const DUMMY_HASH = `${"00".repeat(16)}:${"00".repeat(64)}`

export async function createSession(db: Db, userId: string) {
  const token = randomBytes(32).toString("base64url")
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000)
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()))
  await db.insert(sessions).values({ tokenHash: sha256(token), userId, expiresAt: expires })
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", expires,
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "true",
  })
}

export async function destroySession(db: Db) {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)))
  jar.delete(COOKIE)
}

export async function getSessionUser(db: Db): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  const [row] = await db.select({ user: users }).from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date()), eq(users.isBanned, false)))
  return row?.user ?? null
}

/** Tài khoản khách mẫu có mật khẩu công khai: ai cũng vào được nên không cho đổi hồ sơ hay mật khẩu. */
export const isDemoAccount = (u: SessionUser) => u.role !== "Administrator" && u.email.endsWith("@teecraft.local")

export const toProfile = (u: SessionUser) => ({
  id: u.id, email: u.email, fullName: u.fullName, phone: u.phone ?? "", bio: u.bio ?? "",
  roles: [u.role], isBanned: u.isBanned,
})

type Purpose = "verify" | "reset"

export async function issueCode(db: Db, email: string, purpose: Purpose) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0")
  const row = { codeHash: sha256(`${email}:${code}`), attempts: 0, expiresAt: new Date(Date.now() + 15 * 60_000) }
  await db.insert(emailCodes).values({ email, purpose, ...row })
    .onConflictDoUpdate({ target: [emailCodes.email, emailCodes.purpose], set: row })
  return code
}

/** Mã dùng một lần, sống 15 phút, sai quá 5 lần là bỏ. */
export async function consumeCode(db: Db, email: string, purpose: Purpose, code: string) {
  const match = and(eq(emailCodes.email, email), eq(emailCodes.purpose, purpose))
  const [row] = await db.update(emailCodes).set({ attempts: sql`${emailCodes.attempts} + 1` }).where(match).returning()
  const ok = !!row && row.attempts <= 5 && row.expiresAt > new Date() && row.codeHash === sha256(`${email}:${code}`)
  if (ok) await db.delete(emailCodes).where(match)
  return ok
}
