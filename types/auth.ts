import type { UserProfile } from "./user"

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest extends LoginRequest {
  fullName: string
}

export interface RegisterResult {
  needsVerification: boolean
  user: UserProfile | null
}

export interface RequestEmailVerificationRequest {
  email: string
}

export interface VerifyEmailRequest {
  email: string
  verificationCode: string
}

export interface RequestPasswordResetRequest {
  email: string
}

export interface ResetPasswordRequest {
  email: string
  resetCode: string
  newPassword: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}
