/** Đọc ?next= trên URL; chỉ nhận đường dẫn nội bộ để không bị lợi dụng chuyển sang trang lạ. */
export function getSafeNext(): string | null {
  const next = new URLSearchParams(window.location.search).get("next")
  if (!next?.startsWith("/")) return null
  const url = new URL(next, window.location.origin)
  return url.origin === window.location.origin ? url.pathname + url.search : null
}

export const loginUrl = () => `/auth/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`
