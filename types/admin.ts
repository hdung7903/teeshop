export interface DashboardData {
  totalUser: number;
  totalProduct: number;
  totalOrder: number;
  orders: Record<string, number>; // số đơn theo từng trạng thái
}

export interface RevenueSummary {
  totalRevenue: number;
  totalOrder: number;
  totalQuantity: number;
}

export type OrderType = 'ALL' | 'ONLINE' | 'COD';
