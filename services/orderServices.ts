import { api } from "@/lib/api"
import type {
  AdminGetOrdersQuery, AdminUpdateOrderStatusRequest, CreateOrderRequest, GetOrdersQuery, OrderLineRequest, OrderQuote, OrderResponse,
} from "@/types/order"
import type { PagedResult } from "@/types/product"

// ---- Khách hàng ----
export const quoteOrder = (body: { orderItems: OrderLineRequest[]; voucherCode?: string }) => api<OrderQuote>("orders/quote", { method: "POST", body })
export const createOrder = (body: CreateOrderRequest) => api<OrderResponse>("orders", { method: "POST", body })
export const getUserOrders = (q: GetOrdersQuery) =>
  api<PagedResult<OrderResponse>>("orders", { query: { PageNumber: q.pageNumber, PageSize: q.pageSize, Status: q.status } })
export const getOrderById = (id: string) => api<OrderResponse>(`orders/${id}`)

const act = (id: string, action: string) => api<OrderResponse>(`orders/${id}/${action}`, { method: "POST" })
export const confirmOrderReceived = (id: string) => act(id, "confirm")
export const cancelOrder = (id: string) => act(id, "cancel")
export const simulatePayment = (id: string) => act(id, "simulate-payment")

// ---- Admin ----
export const adminGetAllOrders = (q: AdminGetOrdersQuery) => api<PagedResult<OrderResponse>>("admin/orders", {
  query: {
    PageNumber: q.pageNumber, PageSize: q.pageSize, Status: q.status, PaymentStatus: q.paymentStatus,
    CustomerName: q.customerName, CustomerEmail: q.customerEmail,
  },
})
export const adminGetOrderById = (id: string) => api<OrderResponse>(`admin/orders/${id}`)
export const adminUpdateOrderStatus = (id: string, body: AdminUpdateOrderStatusRequest) => api<OrderResponse>(`admin/orders/${id}`, { method: "PATCH", body })
export const adminUpdatePaymentStatus = (id: string, body: { paymentStatus: number }) => api<OrderResponse>(`admin/orders/${id}`, { method: "PATCH", body })
