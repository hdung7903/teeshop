import {
  boolean, customType, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core"

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({ dataType: () => "bytea" })
const id = () => uuid("id").primaryKey().defaultRandom()
const at = (name: string) => timestamp(name, { withTimezone: true })
const createdAt = () => at("created_at").notNull().defaultNow()
const updatedAt = () => at("updated_at").notNull().defaultNow().$onUpdate(() => new Date())

export const users = pgTable("users", {
  id: id(),
  email: text("email").notNull().unique(), // luôn lưu chữ thường
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull().default(""),
  phone: text("phone"),
  bio: text("bio"),
  role: text("role", { enum: ["User", "Administrator"] }).notNull().default("User"),
  isBanned: boolean("is_banned").notNull().default(false),
  emailVerified: boolean("email_verified").notNull().default(false),
  createdAt: createdAt(),
})

// Chỉ lưu hash của token: lộ database cũng không dùng được phiên đăng nhập.
export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: at("expires_at").notNull(),
}, (t) => [index("sessions_user_idx").on(t.userId)])

export const emailCodes = pgTable("email_codes", {
  email: text("email").notNull(),
  purpose: text("purpose", { enum: ["verify", "reset"] }).notNull(),
  codeHash: text("code_hash").notNull(),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: at("expires_at").notNull(),
}, (t) => [primaryKey({ columns: [t.email, t.purpose] })])

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: at("reset_at").notNull(),
})

export const categories = pgTable("categories", {
  id: id(),
  name: text("name").notNull(),
  parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, { onDelete: "restrict" }),
  createdAt: createdAt(),
})

export const products = pgTable("products", {
  id: id(),
  name: text("name").notNull(),
  searchText: text("search_text").notNull(), // tên không dấu, để "ao thun" tìm ra "Áo thun"
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull(),
  basePrice: integer("base_price").notNull(),
  categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "restrict" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: at("deleted_at"),
}, (t) => [index("products_category_idx").on(t.categoryId)])

export const productOptions = pgTable("product_options", {
  id: id(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  position: integer("position").notNull().default(0),
}, (t) => [uniqueIndex("product_options_name_idx").on(t.productId, t.name)])

export const optionValues = pgTable("option_values", {
  id: id(),
  optionId: uuid("option_id").notNull().references(() => productOptions.id, { onDelete: "cascade" }),
  value: text("value").notNull(),
  images: jsonb("images").$type<string[]>().notNull().default([]),
  position: integer("position").notNull().default(0),
}, (t) => [index("option_values_option_idx").on(t.optionId)])

export const variants = pgTable("variants", {
  id: id(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  sku: text("sku").notNull(),
  price: integer("price").notNull(),
  stock: integer("stock").notNull(),
  optionValues: jsonb("option_values").$type<Record<string, string>>().notNull(),
  isActive: boolean("is_active").notNull().default(true), // không xoá hẳn vì đơn hàng cũ còn tham chiếu
}, (t) => [index("variants_product_idx").on(t.productId)])

export const templates = pgTable("templates", {
  id: id(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  optionValueId: uuid("option_value_id").notNull().references(() => optionValues.id, { onDelete: "cascade" }),
  printAreaName: text("print_area_name").notNull(),
  imageUrl: text("image_url").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export type DesignIcon = { id: string; imageUrl: string; sampleImageId?: string }
export type DesignTemplate = { templateId: string; designImageUrl: string; printAreaName: string; templateImageUrl: string }

export const designs = pgTable("designs", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id),
  optionValueId: uuid("option_value_id").references(() => optionValues.id, { onDelete: "set null" }),
  optionName: text("option_name").notNull(),
  optionValue: text("option_value").notNull(),
  name: text("name").notNull(),
  icons: jsonb("icons").$type<DesignIcon[]>().notNull(),
  templates: jsonb("templates").$type<DesignTemplate[]>().notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: at("deleted_at"), // xoá mềm: xưởng in vẫn cần file của đơn đã đặt
}, (t) => [index("designs_user_idx").on(t.userId)])

export const cartItems = pgTable("cart_items", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id").notNull().references(() => variants.id, { onDelete: "cascade" }),
  designId: uuid("design_id").references(() => designs.id, { onDelete: "cascade" }),
  quantity: integer("quantity").notNull(),
  createdAt: createdAt(),
}, (t) => [index("cart_items_user_idx").on(t.userId)])

export const vouchers = pgTable("vouchers", {
  id: id(),
  code: text("code").notNull().unique(),
  description: text("description").notNull().default(""),
  discountType: text("discount_type", { enum: ["PERCENT", "FIXED_AMOUNT"] }).notNull(),
  discountValue: integer("discount_value").notNull(),
  startDate: at("start_date").notNull(),
  endDate: at("end_date").notNull(),
  usedCount: integer("used_count").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

// Không có dòng nào = voucher áp dụng cho toàn bộ sản phẩm.
export const voucherProducts = pgTable("voucher_products", {
  voucherId: uuid("voucher_id").notNull().references(() => vouchers.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.voucherId, t.productId] })])

export const ORDER_STATUSES = [
  "PENDING", "REJECTED", "ACCEPTED", "PROCESSING", "SHIPPED", "CONFIRM_RECEIVED", "CANCELLED", "EXPIRED", "RETURNED",
] as const
export const PAYMENT_STATUSES = [
  "ONLINE_PAYMENT_AWAITING", "ONLINE_PAYMENT_PAID", "COD", "REFUNDING", "REFUNDED", "EXPIRED",
] as const

export const orders = pgTable("orders", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => users.id),
  recipientName: text("recipient_name").notNull(),
  recipientPhone: text("recipient_phone").notNull(),
  recipientAddress: text("recipient_address").notNull(),
  paymentMethod: text("payment_method", { enum: ["COD", "ONLINE_PAYMENT"] }).notNull(),
  paymentCode: text("payment_code").notNull().unique(),
  status: text("status", { enum: ORDER_STATUSES }).notNull().default("PENDING"),
  paymentStatus: text("payment_status", { enum: PAYMENT_STATUSES }).notNull(),
  subTotal: integer("sub_total").notNull(),
  discountAmount: integer("discount_amount").notNull(),
  totalAmount: integer("total_amount").notNull(),
  voucherId: uuid("voucher_id").references(() => vouchers.id, { onDelete: "set null" }),
  notes: text("notes"),
  expiresAt: at("expires_at"), // chỉ có với đơn chuyển khoản chưa thanh toán
  createdAt: createdAt(),
}, (t) => [index("orders_user_idx").on(t.userId), index("orders_created_idx").on(t.createdAt)])

// Lưu lại tên/giá tại thời điểm mua, nên sửa sản phẩm không làm thay đổi đơn cũ.
export const orderItems = pgTable("order_items", {
  id: id(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id),
  variantId: uuid("variant_id").notNull().references(() => variants.id),
  designId: uuid("design_id").references(() => designs.id),
  name: text("name").notNull(),
  variantSku: text("variant_sku").notNull(),
  imageUrl: text("image_url").notNull(),
  unitPrice: integer("unit_price").notNull(),
  quantity: integer("quantity").notNull(),
  discountAmount: integer("discount_amount").notNull(),
  voucherCode: text("voucher_code"),
  voucherPercent: integer("voucher_percent").notNull().default(0),
}, (t) => [index("order_items_order_idx").on(t.orderId), index("order_items_product_idx").on(t.productId)])

export const feedbacks = pgTable("feedbacks", {
  id: id(),
  orderId: uuid("order_id").notNull().unique().references(() => orders.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  feedback: text("feedback").notNull(),
  createdAt: createdAt(),
})

// id lấy từ SePay: webhook gửi lặp sẽ bị khoá chính chặn lại.
export const bankTransactions = pgTable("bank_transactions", {
  id: text("id").primaryKey(),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
  amount: integer("amount").notNull(),
  content: text("content").notNull(),
  createdAt: createdAt(),
})

export const sampleImages = pgTable("sample_images", {
  id: id(),
  imageUrl: text("image_url").notNull(),
  createdAt: createdAt(),
})

export const files = pgTable("files", {
  id: id(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
  createdAt: createdAt(),
})
