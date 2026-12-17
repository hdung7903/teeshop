export interface OrderLineRequest {
  productVariantId: string;
  designId: string | null;
  quantity: number;
}

export interface CreateOrderRequest {
  recipientPhone: string;
  recipientName: string;
  recipientAddress: string;
  paymentMethod: 'COD' | 'ONLINE_PAYMENT';
  orderItems: OrderLineRequest[];
  voucherCode?: string;
}

/** Kết quả tính thử tiền, chưa tạo đơn. */
export interface OrderQuote {
  subTotal: number;
  discountAmount: number;
  totalAmount: number;
  items: {
    productVariantId: string;
    productDesignId: string | null;
    discountAmount: number;
    totalAmount: number;
    voucherCode: string | null;
    voucherDiscountPercent: number;
  }[];
}

export interface OrderItemResponse {
  id: string;
  productId: string;
  productVariantId: string;
  productDesignId: string | null;
  name: string;
  variantSku: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  subTotal: number;
  discountAmount: number;
  totalAmount: number;
  voucherCode: string | null;
  voucherDiscountAmount: number;
  voucherDiscountPercent: number;
}

/** Thông tin chuyển khoản, chỉ có khi đơn đang chờ thanh toán. */
export interface PaymentInfo {
  code: string;
  amount: number;
  expiresAt: string;
  simulated: boolean; // shop chưa nối ngân hàng: hiện nút giả lập thay cho mã QR
  qrUrl: string | null;
}

export interface OrderResponse {
  orderId: string;
  orderDate: string;
  status: string;
  paymentStatus: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  paymentMethod: string;
  paymentCode: string;
  payment: PaymentInfo | null;
  subTotal: number;
  discountAmount: number;
  totalAmount: number;
  items: OrderItemResponse[];
  createdBy: { userId: string; name: string };
  isFeedback: boolean;
  userFeedback?: string;
  rating?: number;
}

export interface GetOrdersQuery {
  pageNumber: number;
  pageSize: number;
  status?: string;
}

export interface AdminGetOrdersQuery extends GetOrdersQuery {
  paymentStatus?: string;
  customerName?: string;
  customerEmail?: string;
}

export interface AdminUpdateOrderStatusRequest {
  status: number;
  restock?: boolean;
  notes?: string;
}

// Order Status Constants
export enum OrderStatus {
  PENDING = 0,
  REJECTED = 1,
  ACCEPTED = 2,
  PROCESSING = 3,
  SHIPPED = 4,
  CONFIRM_RECEIVED = 5,
  CANCELLED = 6,
  EXPIRED = 7,
  RETURNED = 8,
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.PENDING]: 'Chờ xác nhận',
  [OrderStatus.REJECTED]: 'Từ chối',
  [OrderStatus.ACCEPTED]: 'Đã xác nhận',
  [OrderStatus.PROCESSING]: 'Đang chuẩn bị hàng',
  [OrderStatus.SHIPPED]: 'Đang giao hàng',
  [OrderStatus.CONFIRM_RECEIVED]: 'Đã nhận hàng',
  [OrderStatus.CANCELLED]: 'Đã hủy',
  [OrderStatus.EXPIRED]: 'Hết hạn thanh toán',
  [OrderStatus.RETURNED]: 'Trả hàng',
}

// Payment Status Constants
export enum PaymentStatus {
  ONLINE_PAYMENT_AWAITING = 0,
  ONLINE_PAYMENT_PAID = 1,
  COD = 2,
  REFUNDING = 3,
  REFUNDED = 4,
  EXPIRED = 5,
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  [PaymentStatus.ONLINE_PAYMENT_AWAITING]: 'Chờ thanh toán',
  [PaymentStatus.ONLINE_PAYMENT_PAID]: 'Đã thanh toán',
  [PaymentStatus.COD]: 'Thanh toán khi nhận',
  [PaymentStatus.REFUNDING]: 'Đang hoàn tiền',
  [PaymentStatus.REFUNDED]: 'Đã hoàn tiền',
  [PaymentStatus.EXPIRED]: 'Hết hạn',
}
