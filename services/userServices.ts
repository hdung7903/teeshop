import { api, apiOrThrow } from "@/lib/api"
import type { PagedResult } from "@/types/product"
import type { UserProfile, UserSummary } from "@/types/user"

/** Trả về data = null nếu chưa đăng nhập. */
export const getProfile = () => api<UserProfile | null>("me")

export interface UpdateUserInfoRequest {
  fullName: string
  phone: string
  bio: string
}
export const updateUserInfo = (body: UpdateUserInfoRequest) => api<UserProfile>("me", { method: "PATCH", body })

export interface GetUsersParams {
  keyword?: string
  pageNumber: number
  pageSize: number
  isBanned?: boolean
  role?: UserSummary["role"]
}
export const getUsersPaginated = (p: GetUsersParams) => apiOrThrow<PagedResult<UserSummary>>("admin/users", {
  query: { Keyword: p.keyword, PageNumber: p.pageNumber, PageSize: p.pageSize, IsBanned: p.isBanned, Role: p.role },
})

export const getUserById = (id: string) => api<UserProfile>(`admin/users/${id}`)
export const banUser = (id: string, isBanned: boolean) => api<UserProfile>(`admin/users/${id}`, { method: "PATCH", body: { isBanned } })
export const changeUserRole = (id: string, role: UserSummary["role"]) => api<UserProfile>(`admin/users/${id}`, { method: "PATCH", body: { role } })
