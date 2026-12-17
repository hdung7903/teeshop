/** Chạy máy chủ thật (cần `npm run build` trước) với một database tạm rồi đi hết luồng mua hàng. */
import assert from "node:assert/strict"
import { spawn, type ChildProcess } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { after, before, test } from "node:test"

const PORT = 3987
const PASSWORD = "Teecraft@123"
let server: ChildProcess
let dataDir: string

type Result = { status: number; success: boolean; data: any; errors?: Record<string, string[]> }

/** Một người dùng với cookie riêng. */
function client() {
  let cookie = ""
  return async (path: string, method = "GET", body?: unknown, headers: Record<string, string> = {}): Promise<Result> => {
    const res = await fetch(`http://localhost:${PORT}/api/${path}`, {
      method,
      headers: { cookie, ...(body && !(body instanceof FormData) ? { "content-type": "application/json" } : {}), ...headers },
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    })
    const set = res.headers.getSetCookie().find((c) => c.startsWith("teecraft_session="))
    if (set) cookie = set.split(";")[0]
    return { status: res.status, ...(await res.json()) }
  }
}
const login = async (email: string) => {
  const call = client()
  const res = await call("auth/login", "POST", { email, password: PASSWORD })
  assert.ok(res.success, JSON.stringify(res.errors))
  return call
}

before(async () => {
  assert.ok(existsSync(".next/BUILD_ID"), "Hãy chạy npm run build trước")
  dataDir = await mkdtemp(path.join(tmpdir(), "teecraft-"))
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    stdio: "inherit",
    env: {
      ...process.env, DATABASE_URL: "", PGLITE_DIR: path.join(dataDir, "db"), ADMIN_EMAIL: "", ADMIN_PASSWORD: PASSWORD, SMTP_HOST: "",
      BANK_CODE: "", BANK_ACCOUNT: "", SEPAY_API_KEY: "test-key",
    },
  })
  for (let i = 0; i < 60; i++) {
    const ok = await fetch(`http://localhost:${PORT}/api/me`).then((r) => r.ok, () => false)
    if (ok) return
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error("Máy chủ không khởi động được")
})

after(async () => {
  server.kill()
  await new Promise((r) => server.once("exit", r))
  await rm(dataDir, { recursive: true, force: true, maxRetries: 5 })
})

const SHIPPING = { recipientName: "Nguyễn Văn Thử", recipientPhone: "0901234567", recipientAddress: "1 Lê Lợi, Quận 1, TP.HCM" }

async function firstVariant(minStock = 5) {
  const { data } = await client()("products?PageSize=20")
  for (const item of data.items) {
    const product = (await client()(`products/${item.productId}`)).data
    const variant = product.variants.find((v: any) => v.stock >= minStock)
    if (variant) return { productId: item.productId as string, ...variant } as { productId: string; variantId: string; stock: number; price: number }
  }
  throw new Error("Không có biến thể nào đủ hàng")
}
const stockOf = async (v: { productId: string; variantId: string }) =>
  (await client()(`products/${v.productId}`)).data.variants.find((x: any) => x.variantId === v.variantId).stock

test("khách xem hàng, không vào được trang quản trị", async () => {
  const guest = client()
  assert.equal((await guest("me")).data, null)
  assert.ok((await guest("products")).data.items.length > 0)
  assert.equal((await guest("products?SearchTerm=ao%20thun")).success, true)
  assert.equal((await guest("cart")).status, 401)
  assert.equal((await guest("admin/stats")).status, 401)
  const customer = await login("khach@teecraft.local")
  for (const p of ["admin/stats", "admin/orders", "admin/users", "admin/revenue"]) assert.equal((await customer(p)).status, 403, p)
  assert.equal((await customer("products", "POST", {})).status, 403)
})

test("chặn trang web khác gọi hộ", async () => {
  const res = await client()("auth/logout", "POST", {}, { origin: "https://evil.example" })
  assert.equal(res.status, 403)
})

test("đăng ký, mua COD, admin giao hàng, khách đánh giá", async () => {
  const user = client()
  const reg = await user("auth/register", "POST", { email: "moi@example.com", password: "matkhau123", fullName: "Khách Mới" })
  assert.ok(reg.success, JSON.stringify(reg.errors))
  const v = await firstVariant()
  assert.ok((await user("cart", "POST", { productVariantId: v.variantId, productDesignId: null, quantity: 2 })).success)
  assert.equal((await user("cart")).data.length ?? (await user("cart")).data.items.length, 1)

  const orderItems = [{ productVariantId: v.variantId, designId: null, quantity: 2 }]
  const quote = await user("orders/quote", "POST", { orderItems, voucherCode: "CHAOBAN" })
  assert.ok(quote.success, JSON.stringify(quote.errors))
  assert.equal(quote.data.subTotal, v.price * 2)
  const order = await user("orders", "POST", { ...SHIPPING, paymentMethod: "COD", orderItems, voucherCode: "CHAOBAN" })
  assert.ok(order.success, JSON.stringify(order.errors))
  assert.equal(order.data.totalAmount, quote.data.totalAmount)
  assert.equal(await stockOf(v), v.stock - 2)
  const cart = (await user("cart")).data
  assert.equal((cart.items ?? cart).length, 0)

  const id = order.data.orderId
  const other = await login("khach@teecraft.local")
  assert.equal((await other(`orders/${id}`)).status, 404)
  assert.equal((await user(`orders/${id}/confirm`, "POST")).status, 400)

  const admin = await login("admin@teecraft.local")
  for (const status of [2, 3, 4]) {
    const res = await admin(`admin/orders/${id}`, "PATCH", { status })
    assert.ok(res.success, JSON.stringify(res.errors))
  }
  assert.equal((await admin(`admin/orders/${id}`, "PATCH", { status: 2 })).status, 400)
  assert.equal((await user(`orders/${id}/confirm`, "POST")).data.status, "CONFIRM_RECEIVED")
  const review = { orderId: id, rating: 5, feedback: "Áo đẹp, vải dày" }
  const reviewed = await user("reviews", "POST", review)
  assert.ok(reviewed.success, JSON.stringify(reviewed.errors))
  assert.equal((await user("reviews", "POST", review)).success, false)
})

test("chuyển khoản: phải trả tiền mới duyệt, huỷ thì trả kho", async () => {
  const user = await login("khach@teecraft.local")
  const admin = await login("admin@teecraft.local")
  const v = await firstVariant()
  const body = { ...SHIPPING, paymentMethod: "ONLINE_PAYMENT", orderItems: [{ productVariantId: v.variantId, designId: null, quantity: 1 }] }
  const order = (await user("orders", "POST", body)).data
  assert.equal((await admin(`admin/orders/${order.orderId}`, "PATCH", { status: 2 })).status, 400)

  const hook = { id: 1, content: `CT DEN ${order.paymentCode}`, transferType: "in", transferAmount: order.totalAmount - 1 }
  const auth = { authorization: "Apikey test-key" }
  assert.equal((await client()("payments/sepay", "POST", hook)).status, 401)
  await client()("payments/sepay", "POST", hook, auth)
  assert.equal((await user(`orders/${order.orderId}`)).data.paymentStatus, "ONLINE_PAYMENT_AWAITING")
  await client()("payments/sepay", "POST", { ...hook, id: 2, transferAmount: order.totalAmount }, auth)
  assert.equal((await user(`orders/${order.orderId}`)).data.paymentStatus, "ONLINE_PAYMENT_PAID")

  assert.equal((await user(`orders/${order.orderId}/cancel`, "POST")).data.paymentStatus, "REFUNDING")
  assert.equal(await stockOf(v), v.stock)
})

test("hai người mua chiếc cuối, chỉ một người được", async () => {
  const admin = await login("admin@teecraft.local")
  const v = await firstVariant(1)
  const product = (await admin(`products/${v.productId}`)).data
  const saved = await admin("products", "POST", {
    productId: product.productId, name: product.name, description: product.description, imageUrl: product.imageUrl,
    basePrice: product.basePrice, categoryId: product.category.categoryId,
    options: product.options.map((o: any) => ({
      optionId: o.optionId, name: o.name, values: o.values.map((x: any) => ({ optionValueId: x.optionValueId, value: x.value, imageUrl: x.images })),
    })),
    variants: product.variants.map((x: any) => ({
      id: x.variantId, sku: x.sku, price: x.price, stock: x.variantId === v.variantId ? 1 : x.stock, optionValues: x.optionValues,
    })),
  })
  assert.ok(saved.success, JSON.stringify(saved.errors))
  const body = { ...SHIPPING, paymentMethod: "COD", orderItems: [{ productVariantId: v.variantId, designId: null, quantity: 1 }] }
  const buyers = await Promise.all(["khach", "quocbao", "thuha"].map((n) => login(`${n}@teecraft.local`)))
  const results = await Promise.all(buyers.map((b) => b("orders", "POST", body)))
  assert.equal(results.filter((r) => r.success).length, 1)
  assert.equal(await stockOf(v), 0)
})

test("đặt áo in: chỉ dùng được thiết kế của mình", async () => {
  const user = await login("khach@teecraft.local")
  const template = (await user("templates?PageSize=1")).data.items[0]
  const form = new FormData()
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64")
  form.append("file", new File([png], "a.png", { type: "image/png" }))
  const url = (await user("files", "POST", form)).data
  assert.match(url, /^\/api\/files\//)
  const bad = new FormData()
  bad.append("file", new File(["<svg onload=alert(1)>"], "a.png", { type: "image/png" }))
  assert.equal((await user("files", "POST", bad)).success, false)

  const design = await user("designs", "POST", {
    productId: template.productId, productOptionValueId: template.productOptionValueId, name: "Áo lớp",
    icons: [{ imageUrl: url }], templates: [{ templateId: template.id, designImageUrl: url }],
  })
  assert.ok(design.success, JSON.stringify(design.errors))
  const product = (await user(`products/${template.productId}`)).data
  const matches = product.variants.filter((x: any) => Object.values(x.optionValues).includes(template.productOptionValue) && x.stock > 0)
  const item = { productVariantId: matches[0].variantId, productDesignId: design.data, quantity: 1 }
  const added = await user("cart", "POST", item)
  assert.ok(added.success, JSON.stringify(added.errors))
  const other = await login("thuha@teecraft.local")
  assert.equal((await other("cart", "POST", item)).success, false)
  assert.equal((await other(`designs/${design.data}`)).status, 404)
})

test("khoá tài khoản thì phiên cũ hết hiệu lực", async () => {
  const admin = await login("admin@teecraft.local")
  const user = await login("giahuy@teecraft.local")
  const id = (await user("me")).data.id
  assert.ok((await admin(`admin/users/${id}`, "PATCH", { isBanned: true })).success)
  assert.equal((await user("me")).data, null)
  assert.equal((await client()("auth/login", "POST", { email: "giahuy@teecraft.local", password: PASSWORD })).status, 403)
  const me = (await admin("me")).data.id
  assert.equal((await admin(`admin/users/${me}`, "PATCH", { role: "User" })).status, 400)
})

test("tài khoản demo dùng chung không đổi được mật khẩu và hồ sơ", async () => {
  const demo = await login("khach@teecraft.local")
  assert.equal((await demo("auth/change-password", "POST", { currentPassword: PASSWORD, newPassword: "matkhaumoi1" })).status, 403)
  assert.equal((await demo("me", "PATCH", { fullName: "Tên Phá" })).status, 403)
  await login("khach@teecraft.local")
})

test("trang sản phẩm có sẵn nội dung cho máy tìm kiếm, sản phẩm lạ trả 404", async () => {
  const page = (path: string) => fetch(`http://localhost:${PORT}${path}`)
  const { data } = await client()("products?PageSize=1")
  const { productId, name } = data.items[0]
  const html = await (await page(`/products/${productId}`)).text()
  assert.ok(html.includes(`<title>${name} - TEECRAFT</title>`))
  assert.ok(html.includes("Thêm vào giỏ hàng"))
  assert.ok((await (await page("/products?q=hoodie")).text()).includes("Áo hoodie nỉ bông"))
  for (const path of ["/products/khong-co", "/products/00000000-0000-4000-8000-000000000000"]) assert.equal((await page(path)).status, 404, path)
  assert.equal((await page("/products?category=xx&price=xx&page=-5&sort=xx")).status, 200)
  assert.ok((await (await page("/sitemap.xml")).text()).includes(productId))
})

test("giỏ hàng và đơn hàng dùng ảnh của đúng màu đã chọn", async () => {
  const user = await login("khach@teecraft.local")
  const list = (await client()("products?PageSize=30")).data.items
  const { productId } = list.find((p: any) => p.name === "Áo thun cotton basic")
  const product = (await client()(`products/${productId}`)).data
  const black = product.options.find((o: any) => o.name === "COLOR").values.find((v: any) => v.value === "Đen").images[0]
  assert.notEqual(black, product.imageUrl)
  const variant = product.variants.find((v: any) => v.optionValues.COLOR === "Đen" && v.stock > 0)
  const added = await user("cart", "POST", { productVariantId: variant.variantId, productDesignId: null, quantity: 1 })
  const line = (await user("cart")).data.find((c: any) => c.cartId === added.data)
  assert.equal(line.productImageUrl, black)
  const order = await user("orders", "POST", { ...SHIPPING, paymentMethod: "COD", orderItems: [{ productVariantId: variant.variantId, quantity: 1 }] })
  assert.ok(JSON.stringify((await user("orders?PageSize=1")).data).includes(black), JSON.stringify(order))
})

test("quản trị: doanh thu từng ngày khớp với tổng, cảnh báo phân loại sắp hết hàng", async () => {
  const admin = await login("admin@teecraft.local")
  const { data } = await admin("admin/revenue?Month=2&Year=2024")
  assert.equal(data.daily.length, 29)
  assert.equal(data.totalRevenue, 0)
  const last = new Date(Date.now() - 30 * 86_400_000)
  const month = (await admin(`admin/revenue?Month=${last.getMonth() + 1}&Year=${last.getFullYear()}`)).data
  assert.ok(month.totalRevenue > 0)
  assert.equal(month.daily.reduce((sum: number, d: any) => sum + d.revenue, 0), month.totalRevenue)
  const { lowStock } = (await admin("admin/stats")).data
  assert.ok(lowStock.length > 0 && lowStock.every((v: any) => v.stock <= 5 && v.imageUrl))
  assert.deepEqual(lowStock.map((v: any) => v.stock), lowStock.map((v: any) => v.stock).sort((a: number, b: number) => a - b))
  assert.equal((await (await login("khach@teecraft.local"))("admin/stats")).status, 403)
})
