export interface UserProfile {
  id: string
  email: string
  fullName: string
  phone: string
  bio: string
  roles: string[]
  isBanned: boolean
}

export interface UserSummary {
  id: string
  email: string
  fullName: string
  isBanned: boolean
  role: "User" | "Administrator"
  createdAt: string
}
