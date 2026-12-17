import type { ApiEnvelope } from "@/types/shared"

type Query = Record<string, string | number | boolean | null | undefined>
type Options = { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; query?: object; body?: unknown }

/**
 * Gọi API cùng domain. Phiên đăng nhập nằm trong cookie httpOnly nên trình duyệt tự gửi kèm.
 * Luôn trả về envelope, kể cả khi lỗi, để nơi gọi chỉ cần kiểm tra `success`.
 */
export async function api<T>(path: string, { method = "GET", query, body }: Options = {}): Promise<ApiEnvelope<T>> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries((query ?? {}) as Query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value))
  }
  const isForm = body instanceof FormData
  try {
    const res = await fetch(`/api/${path}${params.size ? `?${params}` : ""}`, {
      method,
      headers: body !== undefined && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    })
    return (await res.json()) as ApiEnvelope<T>
  } catch {
    return { success: false, errors: { NETWORK: ["Không kết nối được tới máy chủ, vui lòng thử lại"] } }
  }
}

export function errorText(res: Pick<ApiEnvelope<unknown>, "errors">, fallback = "Đã có lỗi xảy ra, vui lòng thử lại") {
  return Object.values(res.errors ?? {}).flat().join(", ") || fallback
}

/** Dành cho nơi gọi muốn nhận thẳng dữ liệu và xử lý lỗi bằng try/catch. */
export async function apiOrThrow<T>(path: string, options?: Options): Promise<T> {
  const res = await api<T>(path, options)
  if (!res.success) throw new Error(errorText(res))
  return res.data as T
}
