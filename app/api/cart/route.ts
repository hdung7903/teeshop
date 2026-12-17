import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm"
import { z } from "zod"
import { variantImage } from "@/server/catalog"
import { badRequest, route } from "@/server/http"
import { expireStaleOrders } from "@/server/orders"
import { cartItems, designs, products, variants } from "@/server/schema"

export const GET = route("user", async ({ db, user }) => {
  await expireStaleOrders(db)
  const rows = await db.select({ c: cartItems, v: variants, p: products, d: designs, image: variantImage }).from(cartItems)
    .innerJoin(variants, eq(variants.id, cartItems.variantId))
    .innerJoin(products, eq(products.id, variants.productId))
    .leftJoin(designs, eq(designs.id, cartItems.designId))
    .where(eq(cartItems.userId, user.id)).orderBy(asc(cartItems.createdAt), asc(cartItems.id))
  return rows.map(({ c, v, p, d, image }) => ({
    cartId: c.id, productId: p.id, productName: d ? `${p.name} - ${d.name}` : p.name,
    productImageUrl: d?.templates[0]?.designImageUrl ?? image,
    productVariantId: v.id, productVariantSku: v.sku, unitPrice: v.price, stock: v.stock, quantity: c.quantity,
    totalPrice: v.price * c.quantity, productDesignId: c.designId,
    variantOptions: Object.entries(v.optionValues).map(([optionName, optionValue]) => ({ optionName, optionValue })),
    createdAt: c.createdAt,
  }))
})

export const POST = route("user", async ({ db, user, body }) => {
  const input = await body(z.object({
    productVariantId: z.uuid(), productDesignId: z.uuid().nullish(), quantity: z.number().int().min(1).max(100),
  }))
  return db.transaction(async (tx) => {
    // Khoá dòng biến thể để hai lần bấm "thêm" liên tiếp không tạo ra hai dòng trùng nhau.
    const [row] = await tx.select({ v: variants }).from(variants).innerJoin(products, eq(products.id, variants.productId))
      .where(and(eq(variants.id, input.productVariantId), eq(variants.isActive, true), isNull(products.deletedAt))).for("update", { of: variants })
    if (!row) throw badRequest("Sản phẩm không còn được bán")
    if (input.productDesignId) {
      const [design] = await tx.select({ productId: designs.productId }).from(designs)
        .where(and(eq(designs.id, input.productDesignId), eq(designs.userId, user.id), isNull(designs.deletedAt)))
      if (design?.productId !== row.v.productId) throw badRequest("Thiết kế không hợp lệ với sản phẩm")
    }
    const [existing] = await tx.select().from(cartItems).where(and(
      eq(cartItems.userId, user.id), eq(cartItems.variantId, row.v.id),
      input.productDesignId ? eq(cartItems.designId, input.productDesignId) : isNull(cartItems.designId),
    ))
    const quantity = (existing?.quantity ?? 0) + input.quantity
    if (quantity > row.v.stock) {
      throw badRequest(existing
        ? `Giỏ hàng đã có ${existing.quantity}, trong khi kho chỉ còn ${row.v.stock} sản phẩm`
        : `Kho chỉ còn ${row.v.stock} sản phẩm`, "OUT_OF_STOCK")
    }
    const [saved] = existing
      ? await tx.update(cartItems).set({ quantity }).where(eq(cartItems.id, existing.id)).returning({ id: cartItems.id })
      : await tx.insert(cartItems).values({ userId: user.id, variantId: row.v.id, designId: input.productDesignId, quantity }).returning({ id: cartItems.id })
    return saved.id
  })
})

export const PATCH = route("user", async ({ db, user, body }) => {
  const input = await body(z.object({ cartItemId: z.uuid(), quantity: z.number().int().min(1).max(100) }))
  const [row] = await db.update(cartItems).set({ quantity: input.quantity }).where(and(
    eq(cartItems.id, input.cartItemId), eq(cartItems.userId, user.id),
    sql`${input.quantity} <= (select ${variants.stock} from ${variants} where ${variants.id} = ${cartItems.variantId})`,
  )).returning({ id: cartItems.id })
  if (!row) throw badRequest("Không đủ hàng trong kho", "OUT_OF_STOCK")
  return row.id
})

export const DELETE = route("user", async ({ db, user, body }) => {
  const { cartItemIds } = await body(z.object({ cartItemIds: z.array(z.uuid()).min(1).max(100) }))
  await db.delete(cartItems).where(and(eq(cartItems.userId, user.id), inArray(cartItems.id, cartItemIds)))
  return true
})
