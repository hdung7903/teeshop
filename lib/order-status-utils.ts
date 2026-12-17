import { ORDER_STATUS_LABELS, OrderStatus, PAYMENT_STATUS_LABELS, PaymentStatus } from "@/types/order"

type StatusName = keyof typeof OrderStatus
type PaymentName = keyof typeof PaymentStatus

/** Các bước admin được phép chuyển. Máy chủ kiểm tra lại, đây chỉ để hiện đúng nút. */
const NEXT_STATUSES: Partial<Record<StatusName, StatusName[]>> = {
  PENDING: ["ACCEPTED", "REJECTED"],
  ACCEPTED: ["PROCESSING", "REJECTED"],
  PROCESSING: ["SHIPPED", "REJECTED"],
  SHIPPED: ["CONFIRM_RECEIVED", "RETURNED"],
}
const NEXT_PAYMENT: Partial<Record<PaymentName, PaymentName>> = {
  ONLINE_PAYMENT_PAID: "REFUNDING",
  REFUNDING: "REFUNDED",
}

const ORDER_COLORS: Record<StatusName, string> = {
  PENDING: "bg-gray-100 text-gray-800 border-gray-200",
  ACCEPTED: "bg-cyan-100 text-cyan-800 border-cyan-200",
  PROCESSING: "bg-yellow-100 text-yellow-800 border-yellow-200",
  SHIPPED: "bg-blue-100 text-blue-800 border-blue-200",
  CONFIRM_RECEIVED: "bg-green-100 text-green-800 border-green-200",
  REJECTED: "bg-red-100 text-red-800 border-red-200",
  CANCELLED: "bg-red-100 text-red-800 border-red-200",
  RETURNED: "bg-orange-100 text-orange-800 border-orange-200",
  EXPIRED: "bg-purple-100 text-purple-800 border-purple-200",
}
const PAYMENT_COLORS: Record<PaymentName, string> = {
  ONLINE_PAYMENT_AWAITING: "bg-yellow-100 text-yellow-800 border-yellow-200",
  ONLINE_PAYMENT_PAID: "bg-green-100 text-green-800 border-green-200",
  COD: "bg-gray-100 text-gray-800 border-gray-200",
  REFUNDING: "bg-orange-100 text-orange-800 border-orange-200",
  REFUNDED: "bg-purple-100 text-purple-800 border-purple-200",
  EXPIRED: "bg-red-100 text-red-800 border-red-200",
}

export const ORDER_STATUS_NAMES = Object.keys(ORDER_COLORS) as StatusName[]
export const PAYMENT_STATUS_NAMES = Object.keys(PAYMENT_COLORS) as PaymentName[]

export const getOrderStatusLabel = (status: string) => ORDER_STATUS_LABELS[OrderStatus[status as StatusName]] ?? status
export const getPaymentStatusLabel = (status: string) => PAYMENT_STATUS_LABELS[PaymentStatus[status as PaymentName]] ?? status
export const getOrderStatusColor = (status: string) => ORDER_COLORS[status as StatusName] ?? ""
export const getPaymentStatusColor = (status: string) => PAYMENT_COLORS[status as PaymentName] ?? ""
export const getNextStatuses = (status: string) => NEXT_STATUSES[status as StatusName] ?? []
export const getNextPaymentStatus = (status: string) => NEXT_PAYMENT[status as PaymentName]
