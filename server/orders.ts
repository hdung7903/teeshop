import { randomInt } from "node:crypto"
import { and, asc, desc, eq, inArray, isNull, lt, or, sql, type SQL } from "drizzle-orm"
import { z } from "zod"
import { variantImage } from "./catalog"
import type { Db } from "./db"
import { badRequest, notFound } from "./http"
import { discountLines } from "./pricing"
import {
  cartItems, designs, feedbacks, orderItems, orders, products, users, variants, voucherProducts, vouchers,
  type ORDER_STATUSES,
} from "./schema"

const PAYMENT_MINUTES = 15
type Status = (typeof ORDER_STATUSES)[number]

export const orderLines = z.array(z.object({
  productVariantId: z.uuid(),
  designId: z.uuid().nullish(),
  quantity: z.number().int().min(1).max(100, "Mỗi sản phẩm đặt tối đa 100 chiếc"),
})).min(1, "Đơn hàng chưa có sản phẩm").max(50)

export const orderInput = z.object({
  recipientName: z.string().trim().min(2, "Vui lòng nhập họ tên người nhận").max(100),
  recipientPhone: z.string().transform((v) => v.replace(/\D/g, "")).pipe(z.string().regex(/^0[35789]\d{8}$/, "Số điện thoại không hợp lệ")),
  recipientAddress: z.string().trim().min(5, "Vui lòng nhập địa chỉ giao hàng").max(500),
  paymentMethod: z.enum(["COD", "ONLINE_PAYMENT"]),
  orderItems: orderLines,
  voucherCode: z.string().trim().max(50).optional(),
})

/** Giá luôn lấy từ database; số tiền phía trình duyệt gửi lên không được tin dùng. */
export async function quote(db: Db, userId: string, lines: z.infer<typeof orderLines>, code?: string) {
  const rows = await db.select({ variant: variants, product: products, image: variantImage }).from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(and(inArray(variants.id, lines.map((l) => l.productVariantId)), eq(variants.isActive, true), isNull(products.deletedAt)))
  const byId = new Map(rows.map((r) => [r.variant.id, r]))

  const designIds = lines.flatMap((l) => l.designId ?? [])
  const ownDesigns = designIds.length
    ? await db.select().from(designs).where(and(inArray(designs.id, designIds), eq(designs.userId, userId), isNull(designs.deletedAt)))
    : []

  const items = lines.map((line) => {
    const row = byId.get(line.productVariantId)
    if (!row) throw badRequest("Có sản phẩm không còn được bán, vui lòng kiểm tra lại giỏ hàng")
    const design = line.designId ? ownDesigns.find((d) => d.id === line.designId) : undefined
    if (line.designId && design?.productId !== row.product.id) throw badRequest("Thiết kế không hợp lệ với sản phẩm")
    return { ...row, design, quantity: line.quantity, unitPrice: row.variant.price, productId: row.product.id }
  })

  const needed = new Map<string, number>()
  for (const item of items) needed.set(item.variant.id, (needed.get(item.variant.id) ?? 0) + item.quantity)
  for (const { variant, product } of items) {
    if (needed.get(variant.id)! > variant.stock) {
      throw badRequest(`${product.name} (${Object.values(variant.optionValues).join(", ")}) chỉ còn ${variant.stock} sản phẩm`, "OUT_OF_STOCK")
    }
  }

  let voucher: typeof vouchers.$inferSelect | null = null
  let productIds: string[] = []
  if (code) {
    const [row] = await db.select().from(vouchers).where(eq(vouchers.code, code.toUpperCase()))
    const now = new Date()
    if (!row || !row.isActive || row.startDate > now || row.endDate < now) {
      throw badRequest("Mã giảm giá không hợp lệ hoặc đã hết hạn", "VOUCHER_INVALID")
    }
    productIds = (await db.select({ id: voucherProducts.productId }).from(voucherProducts).where(eq(voucherProducts.voucherId, row.id))).map((p) => p.id)
    voucher = row
  }
  const discounts = discountLines(items, voucher && { ...voucher, productIds })
  const subTotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
  const discountAmount = discounts.reduce((a, b) => a + b, 0)
  if (voucher && discountAmount === 0) throw badRequest("Mã này không áp dụng cho các sản phẩm bạn chọn", "VOUCHER_NOT_APPLICABLE")
  return { items, discounts, needed, voucher, subTotal, discountAmount, totalAmount: subTotal - discountAmount }
}

export const toQuote = (q: Awaited<ReturnType<typeof quote>>) => ({
  subTotal: q.subTotal, discountAmount: q.discountAmount, totalAmount: q.totalAmount,
  items: q.items.map((i, n) => ({
    productVariantId: i.variant.id, productDesignId: i.design?.id ?? null, discountAmount: q.discounts[n],
    totalAmount: i.unitPrice * i.quantity - q.discounts[n], voucherCode: q.discounts[n] ? q.voucher!.code : null,
    voucherDiscountPercent: q.voucher?.discountType === "PERCENT" && q.discounts[n] ? q.voucher.discountValue : 0,
  })),
})

const CODE_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
const newPaymentCode = () => `TC${Array.from({ length: 8 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("")}`
export const PAYMENT_CODE_PATTERN = new RegExp(`TC[${CODE_CHARS}]{8}`)

export async function createOrder(db: Db, userId: string, input: z.infer<typeof orderInput>) {
  await expireStaleOrders(db)
  return db.transaction(async (tx) => {
    const q = await quote(tx, userId, input.orderItems, input.voucherCode || undefined)

    // Điều kiện stock >= quantity nằm ngay trong câu UPDATE, nên hai người cùng mua
    // chiếc cuối cùng thì chỉ một người thành công. Sắp xếp id để tránh deadlock.
    for (const [variantId, quantity] of [...q.needed].sort(([a], [b]) => a.localeCompare(b))) {
      const [ok] = await tx.update(variants).set({ stock: sql`${variants.stock} - ${quantity}` })
        .where(and(eq(variants.id, variantId), sql`${variants.stock} >= ${quantity}`)).returning({ id: variants.id })
      if (!ok) throw badRequest("Sản phẩm vừa hết hàng, vui lòng kiểm tra lại giỏ hàng", "OUT_OF_STOCK")
    }
    if (q.voucher) await tx.update(vouchers).set({ usedCount: sql`${vouchers.usedCount} + 1` }).where(eq(vouchers.id, q.voucher.id))

    const awaiting = input.paymentMethod === "ONLINE_PAYMENT" && q.totalAmount > 0
    const [order] = await tx.insert(orders).values({
      userId, recipientName: input.recipientName, recipientPhone: input.recipientPhone, recipientAddress: input.recipientAddress,
      paymentMethod: input.paymentMethod, paymentCode: newPaymentCode(),
      paymentStatus: input.paymentMethod === "COD" ? "COD" : awaiting ? "ONLINE_PAYMENT_AWAITING" : "ONLINE_PAYMENT_PAID",
      subTotal: q.subTotal, discountAmount: q.discountAmount, totalAmount: q.totalAmount, voucherId: q.voucher?.id,
      expiresAt: awaiting ? new Date(Date.now() + PAYMENT_MINUTES * 60_000) : null,
    }).returning()

    await tx.insert(orderItems).values(q.items.map((item, n) => ({
      orderId: order.id, productId: item.product.id, variantId: item.variant.id, designId: item.design?.id,
      name: `${item.product.name} (${Object.values(item.variant.optionValues).join(", ")})`,
      variantSku: item.variant.sku, imageUrl: item.design?.templates[0]?.designImageUrl ?? item.image,
      unitPrice: item.unitPrice, quantity: item.quantity, discountAmount: q.discounts[n],
      voucherCode: q.discounts[n] ? q.voucher!.code : null,
      voucherPercent: q.voucher?.discountType === "PERCENT" && q.discounts[n] ? q.voucher.discountValue : 0,
    })))
    for (const item of q.items) {
      await tx.delete(cartItems).where(and(
        eq(cartItems.userId, userId), eq(cartItems.variantId, item.variant.id),
        item.design ? eq(cartItems.designId, item.design.id) : isNull(cartItems.designId),
      ))
    }
    return order.id
  })
}

async function releaseStock(db: Db, order: { id: string; voucherId: string | null }) {
  const items = await db.select({ variantId: orderItems.variantId, quantity: orderItems.quantity }).from(orderItems)
    .where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.variantId))
  for (const item of items) {
    await db.update(variants).set({ stock: sql`${variants.stock} + ${item.quantity}` }).where(eq(variants.id, item.variantId))
  }
}
const releaseVoucher = async (db: Db, voucherId: string | null) => {
  if (voucherId) await db.update(vouchers).set({ usedCount: sql`greatest(${vouchers.usedCount} - 1, 0)` }).where(eq(vouchers.id, voucherId))
}

/** Đơn chuyển khoản quá hạn thì huỷ và trả hàng về kho. Gọi trước khi đọc/ghi đơn nên không cần cron. */
export async function expireStaleOrders(db: Db) {
  await db.transaction(async (tx) => {
    const stale = await tx.update(orders).set({ status: "EXPIRED", paymentStatus: "EXPIRED" }).where(and(
      eq(orders.status, "PENDING"), eq(orders.paymentStatus, "ONLINE_PAYMENT_AWAITING"), lt(orders.expiresAt, new Date()),
    )).returning()
    for (const order of stale) {
      await releaseStock(tx, order)
      await releaseVoucher(tx, order.voucherId)
    }
  })
}

const NEXT: Record<Status, Status[]> = {
  PENDING: ["ACCEPTED", "REJECTED", "CANCELLED"],
  ACCEPTED: ["PROCESSING", "REJECTED"],
  PROCESSING: ["SHIPPED", "REJECTED"],
  SHIPPED: ["CONFIRM_RECEIVED", "RETURNED"],
  CONFIRM_RECEIVED: [], REJECTED: [], CANCELLED: [], EXPIRED: [], RETURNED: [],
}

export async function changeStatus(
  db: Db, orderId: string, to: Status, opts: { userId?: string; restock?: boolean; notes?: string } = {},
) {
  await expireStaleOrders(db)
  await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId))
    if (!order || (opts.userId && order.userId !== opts.userId)) throw notFound("Không tìm thấy đơn hàng")
    if (!NEXT[order.status].includes(to)) throw badRequest("Không thể chuyển đơn hàng sang trạng thái này", "INVALID_STATUS")
    if (to === "ACCEPTED" && order.paymentStatus === "ONLINE_PAYMENT_AWAITING") {
      throw badRequest("Đơn chuyển khoản chưa được thanh toán nên chưa thể duyệt", "NOT_PAID")
    }
    const stopped = to === "CANCELLED" || to === "REJECTED" || to === "RETURNED"
    const [updated] = await tx.update(orders).set({
      status: to,
      ...(opts.notes ? { notes: opts.notes } : {}),
      ...(stopped && order.paymentStatus === "ONLINE_PAYMENT_PAID" ? { paymentStatus: "REFUNDING" as const } : {}),
      ...(stopped && order.paymentStatus === "ONLINE_PAYMENT_AWAITING" ? { paymentStatus: "EXPIRED" as const } : {}),
    }).where(and(eq(orders.id, orderId), eq(orders.status, order.status), eq(orders.paymentStatus, order.paymentStatus))).returning({ id: orders.id })
    if (!updated) throw badRequest("Đơn hàng vừa được cập nhật ở nơi khác, vui lòng tải lại trang", "CONFLICT")
    if (to === "CANCELLED" || (stopped && opts.restock)) await releaseStock(tx, order)
    if (to === "CANCELLED" || to === "REJECTED") await releaseVoucher(tx, order.voucherId)
  })
}

export async function markPaid(db: Db, orderId: string) {
  const [row] = await db.update(orders).set({ paymentStatus: "ONLINE_PAYMENT_PAID", expiresAt: null })
    .where(and(eq(orders.id, orderId), eq(orders.status, "PENDING"), eq(orders.paymentStatus, "ONLINE_PAYMENT_AWAITING")))
    .returning({ id: orders.id })
  return !!row
}

export const bankConfigured = () => !!(process.env.BANK_CODE && process.env.BANK_ACCOUNT && process.env.SEPAY_API_KEY)
/** Nút "giả lập đã thanh toán" chỉ tồn tại khi shop chưa nối tài khoản ngân hàng thật. */
export const simulatedPayment = () => !bankConfigured()

function paymentInfo(order: typeof orders.$inferSelect) {
  if (order.paymentStatus !== "ONLINE_PAYMENT_AWAITING") return null
  const base = { code: order.paymentCode, amount: order.totalAmount, expiresAt: order.expiresAt }
  if (simulatedPayment()) return { ...base, simulated: true, qrUrl: null }
  const { BANK_CODE, BANK_ACCOUNT, BANK_ACCOUNT_NAME } = process.env
  const params = new URLSearchParams({ amount: String(order.totalAmount), addInfo: order.paymentCode, accountName: BANK_ACCOUNT_NAME ?? "" })
  return { ...base, simulated: false, qrUrl: `https://img.vietqr.io/image/${BANK_CODE}-${BANK_ACCOUNT}-compact2.png?${params}` }
}

export async function listOrders(db: Db, where: SQL | undefined, page?: { pageSize: number; offset: number }) {
  await expireStaleOrders(db)
  const query = db.select({ order: orders, user: users, feedback: feedbacks }).from(orders)
    .innerJoin(users, eq(users.id, orders.userId)).leftJoin(feedbacks, eq(feedbacks.orderId, orders.id))
    .where(where).orderBy(desc(orders.createdAt), asc(orders.id)).$dynamic()
  const rows = await (page ? query.limit(page.pageSize).offset(page.offset) : query)
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(orders)
    .innerJoin(users, eq(users.id, orders.userId)).where(where)
  const items = rows.length
    ? await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((r) => r.order.id))).orderBy(asc(orderItems.id))
    : []
  return {
    total,
    items: rows.map(({ order, user, feedback }) => ({
      orderId: order.id, orderDate: order.createdAt, status: order.status, paymentStatus: order.paymentStatus,
      recipientName: order.recipientName, recipientPhone: order.recipientPhone, recipientAddress: order.recipientAddress,
      paymentMethod: order.paymentMethod, paymentCode: order.paymentCode, payment: paymentInfo(order),
      subTotal: order.subTotal, discountAmount: order.discountAmount, totalAmount: order.totalAmount,
      createdBy: { userId: user.id, name: user.fullName || user.email },
      isFeedback: !!feedback, userFeedback: feedback?.feedback, rating: feedback?.rating,
      items: items.filter((i) => i.orderId === order.id).map((i) => ({
        id: i.id, productId: i.productId, productVariantId: i.variantId, productDesignId: i.designId,
        name: i.name, variantSku: i.variantSku, imageUrl: i.imageUrl, unitPrice: i.unitPrice, quantity: i.quantity,
        subTotal: i.unitPrice * i.quantity, discountAmount: i.discountAmount, totalAmount: i.unitPrice * i.quantity - i.discountAmount,
        voucherCode: i.voucherCode, voucherDiscountAmount: i.discountAmount, voucherDiscountPercent: i.voucherPercent,
      })),
    })),
  }
}

export async function getOrder(db: Db, orderId: string, userId?: string) {
  const { items: [order] } = await listOrders(db, and(eq(orders.id, orderId), userId ? eq(orders.userId, userId) : undefined))
  if (!order) throw notFound("Không tìm thấy đơn hàng")
  return order
}

/** Đã bán = khách đã nhận hàng, hoặc đã chuyển khoản và đơn chưa bị huỷ/trả. */
export const soldOrders = () => or(eq(orders.status, "CONFIRM_RECEIVED"), and(
  eq(orders.paymentStatus, "ONLINE_PAYMENT_PAID"), inArray(orders.status, ["PENDING", "ACCEPTED", "PROCESSING", "SHIPPED"]),
))
