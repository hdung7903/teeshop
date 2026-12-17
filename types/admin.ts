export interface DashboardData {
  totalUser: number;
  totalProduct: number;
  totalOrder: number;
  orders: Record<string, number>; // số đơn theo từng trạng thái
  lowStock: LowStockItem[];
}

export interface LowStockItem {
  variantId: string;
  productId: string;
  name: string;
  optionValues: Record<string, string>;
  imageUrl: string;
  stock: number;
}

export interface DailyRevenue {
  date: string; // YYYY-MM-DD
  revenue: number;
  orders: number;
}

export interface RevenueSummary {
  totalRevenue: number;
  totalOrder: number;
  totalQuantity: number;
  daily: DailyRevenue[]; // đủ mọi ngày trong tháng, ngày không bán được thì bằng 0
}

export type OrderType = 'ALL' | 'ONLINE' | 'COD';
