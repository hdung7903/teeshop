import { api } from "@/lib/api"
import type { DashboardData, OrderType, RevenueSummary } from "@/types/admin"

export const getDashboardData = () => api<DashboardData>("admin/stats")
export const getRevenueStatistics = (p: { month?: number; year?: number; orderType?: OrderType }) =>
  api<RevenueSummary>("admin/revenue", { query: { Month: p.month, Year: p.year, OrderType: p.orderType } })
