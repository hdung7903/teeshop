import { NextResponse } from "next/server"
import { sql } from "drizzle-orm"
import { z } from "zod"
import { getDb, type Db } from "./db"
import { getSessionUser, type SessionUser } from "./auth"
import { rateLimits } from "./schema"

export class HttpError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message)
  }
}
export const badRequest = (message: string, code = "BAD_REQUEST") => new HttpError(400, code, message)
export const notFound = (message: string) => new HttpError(404, "NOT_FOUND", message)

type Access = "public" | "user" | "admin"
type Ctx<A extends Access> = {
  req: Request
  db: Db
  params: Record<string, string>
  query: URLSearchParams
  body: <T extends z.ZodType>(schema: T) => Promise<z.infer<T>>
  user: A extends "public" ? SessionUser | null : SessionUser
}

const fail = (status: number, errors: Record<string, string[]>) =>
  NextResponse.json({ success: false, errors }, { status })

/** Trình duyệt luôn gửi Origin với request ghi; khác host nghĩa là trang khác đang gọi hộ người dùng. */
function isCrossSite(req: Request) {
  if (req.method === "GET") return false
  const origin = req.headers.get("origin")
  if (!origin) return false
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host")
  return !URL.canParse(origin) || new URL(origin).host !== host
}

/** Bọc mọi API: kiểm tra quyền ở server, validate dữ liệu, trả lỗi theo một khuôn. */
export function route<A extends Access>(access: A, handler: (ctx: Ctx<A>) => Promise<unknown>) {
  return async (req: Request, segment: { params: Promise<Record<string, string>> }) => {
    try {
      if (isCrossSite(req)) throw new HttpError(403, "CROSS_SITE", "Yêu cầu không hợp lệ")
      const params = (await segment.params) ?? {}
      if ("id" in params && !z.uuid().safeParse(params.id).success) throw notFound("Không tìm thấy dữ liệu")

      const db = await getDb()
      const user = await getSessionUser(db)
      if (access !== "public" && !user) throw new HttpError(401, "UNAUTHORIZED", "Vui lòng đăng nhập để tiếp tục")
      if (access === "admin" && user?.role !== "Administrator") {
        throw new HttpError(403, "FORBIDDEN", "Bạn không có quyền thực hiện thao tác này")
      }

      const result = await handler({
        req, db, params, user: user as Ctx<A>["user"],
        query: new URL(req.url).searchParams,
        body: async (schema) => schema.parse(await req.json().catch(() => null)),
      })
      return result instanceof Response ? result : NextResponse.json({ success: true, data: result ?? null })
    } catch (error) {
      if (error instanceof HttpError) return fail(error.status, { [error.code]: [error.message] })
      if (error instanceof z.ZodError) {
        const errors: Record<string, string[]> = {}
        for (const issue of error.issues) (errors[issue.path.join(".") || "body"] ??= []).push(issue.message)
        return fail(400, errors)
      }
      console.error(`${req.method} ${new URL(req.url).pathname}`, error)
      return fail(500, { SERVER_ERROR: ["Hệ thống đang gặp sự cố, vui lòng thử lại sau"] })
    }
  }
}

export function paging(query: URLSearchParams, defaultSize = 10) {
  const int = (key: string, fallback: number, max: number) => {
    const n = Number.parseInt(query.get(key) ?? "", 10)
    return Number.isFinite(n) && n > 0 ? Math.min(n, max) : fallback
  }
  const pageNumber = int("PageNumber", 1, 100_000)
  const pageSize = int("PageSize", defaultSize, 100)
  return { pageNumber, pageSize, offset: (pageNumber - 1) * pageSize }
}

export function paged<T>(items: T[], totalCount: number, p: { pageNumber: number; pageSize: number }) {
  const totalPages = Math.max(1, Math.ceil(totalCount / p.pageSize))
  return {
    items, totalCount, totalPages, pageNumber: p.pageNumber, pageSize: p.pageSize,
    hasPreviousPage: p.pageNumber > 1, hasNextPage: p.pageNumber < totalPages,
  }
}

export const clientIp = (req: Request) =>
  req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local"

export async function rateLimit(db: Db, key: string, max: number, minutes: number) {
  const resetAt = new Date(Date.now() + minutes * 60_000).toISOString()
  const [row] = await db.insert(rateLimits)
    .values({ key, count: 1, resetAt: new Date(resetAt) })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < now() then ${resetAt}::timestamptz else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count })
  if (row.count > max) throw new HttpError(429, "TOO_MANY_REQUESTS", "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút")
}
