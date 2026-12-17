import { and, asc, desc, eq, ilike, inArray, isNull, notInArray, sql, type SQL } from "drizzle-orm"
import { z } from "zod"
import type { Db } from "./db"
import { badRequest, notFound } from "./http"
import { toSearchText } from "./pricing"
import { cartItems, categories, optionValues, productOptions, products, templates, variants, users } from "./schema"

/** Ảnh của đúng phân loại khách chọn (áo đen thì ảnh áo đen). Câu truy vấn phải có sẵn `variants` và `products`. */
export const variantImage = sql<string>`coalesce((
  select ov.images->>0 from option_values ov join product_options po on po.id = ov.option_id
  where po.product_id = ${variants.productId} and ov.value = ${variants.optionValues}->>po.name and jsonb_array_length(ov.images) > 0
  order by po.position limit 1
), ${products.imageUrl})`

// ---------- Danh mục ----------
export type CategoryNode = { id: string; name: string; parentCategoryId: string | null; subCategories: CategoryNode[] }

export async function categoryTree(db: Db): Promise<CategoryNode[]> {
  const rows = await db.select().from(categories).orderBy(asc(categories.createdAt), asc(categories.name))
  const nodes = new Map(rows.map((c) => [c.id, { id: c.id, name: c.name, parentCategoryId: c.parentId, subCategories: [] } as CategoryNode]))
  const roots: CategoryNode[] = []
  for (const node of nodes.values()) {
    const parent = node.parentCategoryId ? nodes.get(node.parentCategoryId) : undefined
    ;(parent ? parent.subCategories : roots).push(node)
  }
  return roots
}

export function findCategory(nodes: CategoryNode[], id: string): CategoryNode | null {
  for (const node of nodes) {
    const found = node.id === id ? node : findCategory(node.subCategories, id)
    if (found) return found
  }
  return null
}

export const categoryIds = (node: CategoryNode): string[] => [node.id, ...node.subCategories.flatMap(categoryIds)]

// ---------- Sản phẩm ----------
export const likePattern = (term: string) => `%${term.replace(/[\\%_]/g, "\\$&")}%`

export async function searchProducts(db: Db, query: URLSearchParams, page: { pageSize: number; offset: number }) {
  const price = db.select({
    productId: variants.productId,
    min: sql<number>`min(${variants.price})`.as("min_price"),
    max: sql<number>`max(${variants.price})`.as("max_price"),
    stock: sql<number>`sum(${variants.stock})`.as("total_stock"),
  }).from(variants).where(eq(variants.isActive, true)).groupBy(variants.productId).as("price")
  const minPrice = sql<number>`coalesce(${price.min}, ${products.basePrice})`

  const where: (SQL | undefined)[] = [isNull(products.deletedAt)]
  const term = query.get("SearchTerm")?.trim()
  if (term) where.push(ilike(products.searchText, likePattern(toSearchText(term))))
  const categoryId = query.get("CategoryId")
  if (categoryId) {
    const node = findCategory(await categoryTree(db), categoryId)
    if (!node) return { items: [], total: 0 }
    where.push(inArray(products.categoryId, categoryIds(node)))
  }
  const min = Number(query.get("MinPrice")), max = Number(query.get("MaxPrice"))
  if (min > 0) where.push(sql`${minPrice} >= ${min}`)
  if (max > 0) where.push(sql`${minPrice} <= ${max}`)

  const column = { NAME: products.searchText, PRICE: minPrice, CREATED_ON: products.createdAt }[query.get("SortBy") ?? ""] ?? products.createdAt
  const direction = query.get("SortDescending") === "false" ? asc : desc

  const [rows, [{ total }]] = await Promise.all([
    db.select({
      productId: products.id, name: products.name, description: products.description, imageUrl: products.imageUrl,
      minPrice, maxPrice: sql<number>`coalesce(${price.max}, ${products.basePrice})`,
      stock: sql<number>`coalesce(${price.stock}, 0)`,
    }).from(products).leftJoin(price, eq(price.productId, products.id))
      .where(and(...where)).orderBy(direction(column), asc(products.id)).limit(page.pageSize).offset(page.offset),
    db.select({ total: sql<number>`count(*)::int` }).from(products)
      .leftJoin(price, eq(price.productId, products.id)).where(and(...where)),
  ])
  const items = rows.map((r) => ({
    ...r, minPrice: Number(r.minPrice), maxPrice: Number(r.maxPrice), stock: Number(r.stock),
    createdBy: { userId: "", name: "TEECRAFT" },
  }))
  return { items, total }
}

export async function getProduct(db: Db, id: string) {
  const [row] = await db.select({ product: products, category: categories }).from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(products.id, id), isNull(products.deletedAt)))
  if (!row) throw notFound("Không tìm thấy sản phẩm")
  const [options, values, variantRows] = await Promise.all([
    db.select().from(productOptions).where(eq(productOptions.productId, id)).orderBy(asc(productOptions.position)),
    db.select({ value: optionValues }).from(optionValues)
      .innerJoin(productOptions, eq(productOptions.id, optionValues.optionId))
      .where(eq(productOptions.productId, id)).orderBy(asc(optionValues.position)),
    db.select().from(variants).where(and(eq(variants.productId, id), eq(variants.isActive, true))),
  ])
  // Xếp biến thể theo đúng thứ tự màu, size mà admin đã nhập (S, M, L... chứ không theo bảng chữ cái).
  const rank = new Map(values.map(({ value: v }, i) => [`${v.optionId}:${v.value}`, i]))
  const rankOf = (v: (typeof variantRows)[number], o: (typeof options)[number]) => rank.get(`${o.id}:${v.optionValues[o.name]}`) ?? 0
  variantRows.sort((a, b) => options.reduce((diff, o) => diff || rankOf(a, o) - rankOf(b, o), 0))
  const { product, category } = row
  return {
    productId: product.id, name: product.name, description: product.description, imageUrl: product.imageUrl,
    basePrice: product.basePrice, category: { categoryId: category.id, name: category.name },
    options: options.map((o) => ({
      optionId: o.id, name: o.name,
      values: values.filter((v) => v.value.optionId === o.id)
        .map(({ value: v }) => ({ optionValueId: v.id, value: v.value, images: v.images })),
    })),
    variants: variantRows.map((v) => ({ variantId: v.id, sku: v.sku, price: v.price, stock: v.stock, optionValues: v.optionValues })),
  }
}

/** Chỉ nhận đường dẫn nội bộ hoặc http(s), chặn javascript:, data:... */
export const imageUrl = z.string().trim().max(2000).regex(/^(\/(?!\/)|https?:\/\/)/, "Đường dẫn ảnh không hợp lệ")
const money = z.number().int("Số tiền phải là số nguyên").max(1_000_000_000, "Số tiền quá lớn")
const uuidOrNull = z.uuid().nullish()

export const productInput = z.object({
  productId: uuidOrNull,
  name: z.string().trim().min(1, "Tên sản phẩm là bắt buộc").max(200),
  description: z.string().trim().min(1, "Mô tả là bắt buộc").max(5000),
  imageUrl,
  basePrice: money.positive("Giá phải lớn hơn 0"),
  categoryId: z.uuid("Danh mục không hợp lệ"),
  options: z.array(z.object({
    optionId: uuidOrNull,
    name: z.string().trim().min(1).max(50),
    values: z.array(z.object({
      optionValueId: uuidOrNull, value: z.string().trim().min(1).max(100), imageUrl: z.array(imageUrl).max(20),
    })).min(1),
  })).min(1, "Cần ít nhất một tuỳ chọn"),
  variants: z.array(z.object({
    id: uuidOrNull, sku: z.string().trim().min(1, "SKU là bắt buộc").max(200), price: money.positive("Giá biến thể phải lớn hơn 0"),
    stock: z.number().int().min(0, "Tồn kho không được âm").max(1_000_000),
    optionValues: z.record(z.string(), z.string().trim()),
  })).min(1, "Cần ít nhất một biến thể"),
})

export async function saveProduct(db: Db, input: z.infer<typeof productInput>) {
  for (const option of input.options) {
    const names = option.values.map((v) => v.value.toLowerCase())
    if (new Set(names).size !== names.length) throw badRequest(`Tuỳ chọn ${option.name} có giá trị bị trùng`)
  }
  for (const variant of input.variants) {
    const valid = input.options.every((o) => o.values.some((v) => v.value === variant.optionValues[o.name]))
    if (!valid) throw badRequest(`Biến thể ${variant.sku} không khớp với các tuỳ chọn`)
  }

  return db.transaction(async (tx) => {
    const [category] = await tx.select({ id: categories.id }).from(categories).where(eq(categories.id, input.categoryId))
    if (!category) throw badRequest("Danh mục không tồn tại")
    const data = {
      name: input.name, searchText: toSearchText(input.name), description: input.description,
      imageUrl: input.imageUrl, basePrice: input.basePrice, categoryId: input.categoryId,
    }
    const [product] = input.productId
      ? await tx.update(products).set(data).where(and(eq(products.id, input.productId), isNull(products.deletedAt))).returning()
      : await tx.insert(products).values(data).returning()
    if (!product) throw notFound("Không tìm thấy sản phẩm")

    // Giữ nguyên id của những gì còn lại, vì mẫu in, giỏ hàng và đơn cũ đang trỏ tới chúng.
    const oldOptions = await tx.select().from(productOptions).where(eq(productOptions.productId, product.id))
    const keptOptions: string[] = []
    for (const [position, option] of input.options.entries()) {
      const old = oldOptions.find((o) => o.id === option.optionId) ?? oldOptions.find((o) => o.name === option.name)
      const [saved] = old
        ? await tx.update(productOptions).set({ name: option.name, position }).where(eq(productOptions.id, old.id)).returning()
        : await tx.insert(productOptions).values({ productId: product.id, name: option.name, position }).returning()
      keptOptions.push(saved.id)

      const oldValues = await tx.select().from(optionValues).where(eq(optionValues.optionId, saved.id))
      const keptValues: string[] = []
      for (const [index, value] of option.values.entries()) {
        const row = { value: value.value, images: value.imageUrl, position: index }
        const existing = oldValues.find((v) => v.id === value.optionValueId)
        const [savedValue] = existing
          ? await tx.update(optionValues).set(row).where(eq(optionValues.id, existing.id)).returning()
          : await tx.insert(optionValues).values({ optionId: saved.id, ...row }).returning()
        keptValues.push(savedValue.id)
      }
      await tx.delete(optionValues).where(and(eq(optionValues.optionId, saved.id), notInArray(optionValues.id, keptValues)))
    }
    await tx.delete(productOptions).where(and(eq(productOptions.productId, product.id), notInArray(productOptions.id, keptOptions)))

    const oldVariants = await tx.select({ id: variants.id }).from(variants).where(eq(variants.productId, product.id))
    const keptVariants: string[] = []
    for (const { id, ...variant } of input.variants) {
      const row = { ...variant, isActive: true }
      const [saved] = oldVariants.some((v) => v.id === id)
        ? await tx.update(variants).set(row).where(eq(variants.id, id!)).returning()
        : await tx.insert(variants).values({ productId: product.id, ...row }).returning()
      keptVariants.push(saved.id)
    }
    const removed = oldVariants.map((v) => v.id).filter((id) => !keptVariants.includes(id))
    if (removed.length) {
      await tx.update(variants).set({ isActive: false }).where(inArray(variants.id, removed))
      await tx.delete(cartItems).where(inArray(cartItems.variantId, removed))
    }
    return product.id
  })
}

export async function deleteProduct(db: Db, id: string) {
  await db.transaction(async (tx) => {
    const [row] = await tx.update(products).set({ deletedAt: new Date() })
      .where(and(eq(products.id, id), isNull(products.deletedAt))).returning({ id: products.id })
    if (!row) throw notFound("Không tìm thấy sản phẩm")
    await tx.delete(cartItems).where(inArray(cartItems.variantId, tx.select({ id: variants.id }).from(variants).where(eq(variants.productId, id))))
  })
}

// ---------- Mẫu in ----------
export function templateQuery(db: Db, where: SQL | undefined) {
  return db.select({ t: templates, p: products, v: optionValues, o: productOptions }).from(templates)
    .innerJoin(products, eq(products.id, templates.productId))
    .innerJoin(optionValues, eq(optionValues.id, templates.optionValueId))
    .innerJoin(productOptions, eq(productOptions.id, optionValues.optionId))
    .where(and(isNull(products.deletedAt), where)).orderBy(asc(templates.createdAt), asc(templates.id))
}

export const toTemplate = ({ t, p, v, o }: Awaited<ReturnType<typeof templateQuery>>[number]) => ({
  id: t.id, productId: p.id, productOptionValueId: v.id, printAreaName: t.printAreaName, imageUrl: t.imageUrl,
  createdAt: t.createdAt, lastModifiedAt: t.updatedAt, productName: p.name, productOptionName: o.name, productOptionValue: v.value,
  product: { id: p.id, name: p.name, description: p.description, imageUrl: p.imageUrl },
  productOptionValueDetail: { id: v.id, value: v.value, optionName: o.name },
})

export async function assertOptionValue(db: Db, productId: string, optionValueId: string) {
  const [row] = await db.select({ value: optionValues.value, optionName: productOptions.name }).from(optionValues)
    .innerJoin(productOptions, eq(productOptions.id, optionValues.optionId))
    .innerJoin(products, eq(products.id, productOptions.productId))
    .where(and(eq(optionValues.id, optionValueId), eq(products.id, productId), isNull(products.deletedAt)))
  if (!row) throw badRequest("Màu sắc không thuộc sản phẩm này")
  return row
}

// ---------- Người dùng (admin) ----------
export async function searchUsers(db: Db, query: URLSearchParams, page: { pageSize: number; offset: number }) {
  const where: SQL[] = []
  const keyword = query.get("Keyword")?.trim()
  if (keyword) where.push(sql`(${users.fullName} ilike ${likePattern(keyword)} or ${users.email} ilike ${likePattern(keyword)})`)
  const role = query.get("Role")
  if (role) where.push(sql`${users.role} = ${role}`)
  const banned = query.get("IsBanned")
  if (banned) where.push(eq(users.isBanned, banned === "true"))
  const [items, [{ total }]] = await Promise.all([
    db.select({ id: users.id, email: users.email, fullName: users.fullName, isBanned: users.isBanned, role: users.role, createdAt: users.createdAt })
      .from(users).where(and(...where)).orderBy(desc(users.createdAt), asc(users.id)).limit(page.pageSize).offset(page.offset),
    db.select({ total: sql<number>`count(*)::int` }).from(users).where(and(...where)),
  ])
  return { items, total }
}
