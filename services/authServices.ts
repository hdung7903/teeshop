import { api } from "@/lib/api"
import type {
  ChangePasswordRequest, LoginRequest, RegisterRequest, RegisterResult, RequestEmailVerificationRequest, RequestPasswordResetRequest,
  ResetPasswordRequest, VerifyEmailRequest,
} from "@/types/auth"
import type { UserProfile } from "@/types/user"

const post = <T = null>(action: string, body?: unknown) => api<T>(`auth/${action}`, { method: "POST", body })

export const register = (body: RegisterRequest) => post<RegisterResult>("register", body)
export const login = (body: LoginRequest) => post<UserProfile>("login", body)
export const logOut = () => post("logout")
export const requestEmailVerification = (body: RequestEmailVerificationRequest) => post("request-verification", body)
export const verifyEmail = (body: VerifyEmailRequest) => post("verify-email", body)
export const requestPasswordReset = (body: RequestPasswordResetRequest) => post("forgot-password", body)
export const resetPassword = (body: ResetPasswordRequest) => post("reset-password", body)
export const changePassword = (body: ChangePasswordRequest) => post("change-password", body)
