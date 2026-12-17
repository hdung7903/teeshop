import { randomBytes } from "node:crypto"
import { eq } from "drizzle-orm"
import { hashPassword } from "./auth"
import { saveProduct } from "./catalog"
import type { Db } from "./db"
import { discountLines } from "./pricing"
import {
  categories, feedbacks, optionValues, orderItems, orders, productOptions, products, sampleImages, templates, users, variants,
  voucherProducts, vouchers, type ORDER_STATUSES,
} from "./schema"

const CATEGORIES: Record<string, string[]> = {
  Áo: ["Áo thun", "Áo sơ mi", "Áo hoodie & sweater", "Áo khoác"],
  Quần: ["Quần jeans", "Quần jogger & kaki", "Quần short"],
  Đầm: ["Đầm dạo phố", "Đầm dự tiệc"],
  "Phụ kiện": ["Mũ nón"],
}

type SeedProduct = {
  name: string; category: string; price: number; image: string; description: string
  colors: Record<string, string[]> // tên màu -> ảnh (không kèm đường dẫn)
  sizes?: string[]; printable?: boolean; soldOut?: string[]
}

const TEE_COLORS = { Trắng: "trang", Đen: "den", "Xám": "xam", "Xanh navy": "navy", Đỏ: "do" }
const teeImages = Object.fromEntries(Object.entries(TEE_COLORS).map(([color, slug]) => [color, [`tee-${slug}`]]))
const SML = ["S", "M", "L", "XL"]
const JEANS = ["28", "29", "30", "31", "32"]

const PRODUCTS: SeedProduct[] = [
  {
    name: "Áo thun cotton basic", category: "Áo thun", price: 159_000, image: "ao-thun-trang-1", printable: true, sizes: [...SML, "XXL"],
    colors: { ...teeImages, Trắng: ["tee-trang", "ao-thun-trang-2"] },
    description: "Áo thun cổ tròn 100% cotton 2 chiều 230gsm, form regular dễ mặc. Vải dày vừa, đứng form, ít co rút sau khi giặt. Có thể mặc trơn hoặc đặt in hình theo ý bạn.",
  },
  {
    name: "Áo thun form rộng in theo yêu cầu", category: "Áo thun", price: 189_000, image: "ao-thun-mau", printable: true,
    colors: { Trắng: teeImages.Trắng, Đen: teeImages.Đen, "Xanh navy": teeImages["Xanh navy"] },
    description: "Phôi áo thun form rộng dành cho in ấn: bề mặt vải mịn, giữ mực tốt và lên màu rõ. Tự tải hình của bạn lên, canh vị trí mặt trước và mặt sau rồi đặt in từ 1 chiếc.",
  },
  {
    name: "Áo thun in họa tiết Peace", category: "Áo thun", price: 229_000, image: "ao-thun-graphic", colors: { Đen: [] },
    description: "Áo thun cotton in họa tiết phong cách vintage trước ngực. Form suông unisex, hợp với jeans hoặc short.",
  },
  {
    name: "Áo thun melange xanh nhạt", category: "Áo thun", price: 179_000, image: "ao-thun-xanh-melange", colors: { "Xanh nhạt": [] }, soldOut: ["XL"],
    description: "Vải cotton pha sợi melange tạo hiệu ứng màu loang nhẹ tự nhiên. Mềm, thoáng và nhanh khô, hợp mặc hằng ngày.",
  },
  {
    name: "Áo sơ mi trắng công sở", category: "Áo sơ mi", price: 349_000, image: "so-mi-trang", colors: { Trắng: [] },
    description: "Sơ mi dài tay form slim fit, vải cotton pha ít nhăn. Cổ đứng phom, phù hợp đi làm, phỏng vấn và các dịp trang trọng.",
  },
  {
    name: "Áo sơ mi oxford dài tay", category: "Áo sơ mi", price: 369_000, image: "so-mi-oxford", colors: { "Xanh nhạt": [], Trắng: [], Hồng: [] },
    description: "Vải oxford dệt nổi dày dặn nhưng vẫn thoáng, cổ button-down trẻ trung. Mặc đi làm hay đi chơi cuối tuần đều hợp.",
  },
  {
    name: "Áo sơ mi denim chấm bi", category: "Áo sơ mi", price: 399_000, image: "so-mi-denim", colors: { "Xanh denim": [] },
    description: "Sơ mi denim mỏng nhẹ, họa tiết chấm nhỏ tinh tế. Có thể mặc như áo khoác mỏng bên ngoài áo thun.",
  },
  {
    name: "Áo hoodie nỉ bông", category: "Áo hoodie & sweater", price: 420_000, image: "hoodie-xam", colors: { Xám: [] }, sizes: ["M", "L", "XL"],
    description: "Hoodie nỉ bông 350gsm ấm và mềm, mũ hai lớp, bo tay và gấu áo chắc chắn. Form rộng thoải mái.",
  },
  {
    name: "Áo sweater cổ tròn", category: "Áo hoodie & sweater", price: 359_000, image: "sweater-trang", colors: { Kem: [] },
    description: "Sweater trơn tối giản, chất nỉ da cá thoáng, không xù lông. Dễ phối cùng sơ mi bên trong hoặc mặc riêng.",
  },
  {
    name: "Áo khoác bomber", category: "Áo khoác", price: 590_000, image: "bomber-cam-dat", colors: { "Cam đất": [] }, sizes: ["M", "L", "XL"],
    description: "Bomber hai lớp chống gió nhẹ, khóa kéo kim loại, bo chun cổ và tay. Điểm nhấn nổi bật cho ngày se lạnh.",
  },
  {
    name: "Áo khoác da biker", category: "Áo khoác", price: 1_250_000, image: "ao-khoac-da", colors: { Đen: [] }, sizes: ["M", "L", "XL"], soldOut: ["M"],
    description: "Áo khoác da PU cao cấp kiểu biker, lớp lót mềm, nhiều túi khóa kéo. Lau sạch bằng khăn ẩm, không giặt máy.",
  },
  {
    name: "Áo choàng len dệt", category: "Áo khoác", price: 520_000, image: "ao-choang-len", colors: { "Phối màu": [] }, sizes: ["Freesize"],
    description: "Áo choàng len dệt hoa văn, dáng rộng khoác ngoài tiện lợi. Giữ ấm tốt mà không nặng vai.",
  },
  {
    name: "Quần jeans slim xanh đậm", category: "Quần jeans", price: 459_000, image: "jeans-dam", colors: { "Xanh đậm": [] }, sizes: JEANS,
    description: "Jeans slim fit co giãn nhẹ 2% spandex, màu chàm đậm dễ phối. Nên giặt riêng trong lần đầu.",
  },
  {
    name: "Quần jeans rách gối", category: "Quần jeans", price: 479_000, image: "jeans-rach", colors: { "Xanh nhạt": [] }, sizes: ["26", "27", "28", "29"],
    description: "Jeans lưng cao wash sáng, chi tiết rách gối cá tính. Chất denim mềm, tôn dáng.",
  },
  {
    name: "Quần kaki jogger", category: "Quần jogger & kaki", price: 389_000, image: "jogger-kaki", colors: { Be: [] }, sizes: JEANS,
    description: "Kaki jogger bo gấu, cạp chun có dây rút. Lịch sự như quần tây mà thoải mái như đồ thể thao.",
  },
  {
    name: "Quần jogger ống rộng", category: "Quần jogger & kaki", price: 329_000, image: "jogger-hong", colors: { "Hồng đất": [] }, sizes: ["S", "M", "L"],
    description: "Quần vải rũ ống rộng, lưng chun êm bụng. Nhẹ và mát, hợp mặc ở nhà lẫn dạo phố.",
  },
  {
    name: "Quần short denim", category: "Quần short", price: 279_000, image: "short-denim", colors: { "Xanh denim": [] }, sizes: ["S", "M", "L"],
    description: "Short denim lưng cao, gấu tua nhẹ. Món đồ không thể thiếu cho mùa hè.",
  },
  {
    name: "Đầm hoa đỏ dáng xòe", category: "Đầm dạo phố", price: 489_000, image: "dam-hoa-do", colors: { "Đỏ hoa": [] }, sizes: ["S", "M", "L"],
    description: "Đầm voan hoa nhí hai lớp, dáng xòe nhẹ bay bổng. Phù hợp đi biển, dạo phố và chụp ảnh.",
  },
  {
    name: "Đầm maxi hoa trắng", category: "Đầm dạo phố", price: 559_000, image: "dam-maxi-hoa", colors: { "Trắng hoa": [] }, sizes: ["S", "M", "L"],
    description: "Đầm maxi họa tiết hoa trên nền trắng, eo chun co giãn. Chất vải mềm rũ, có lớp lót.",
  },
  {
    name: "Đầm dạ hội đỏ", category: "Đầm dự tiệc", price: 1_190_000, image: "dam-da-hoi-do", colors: { Đỏ: [] }, sizes: ["S", "M", "L"],
    description: "Đầm dạ hội dáng dài, phần eo ôm tôn dáng. Lựa chọn nổi bật cho tiệc cưới và sự kiện.",
  },
  {
    name: "Nón trucker lưới", category: "Mũ nón", price: 149_000, image: "non-trucker", colors: { Trắng: [] }, sizes: ["Freesize"],
    description: "Nón trucker lưới sau thoáng khí, khóa nhựa điều chỉnh vòng đầu 54-60cm.",
  },
]

const CUSTOMERS: [name: string, email: string, phone: string, address: string][] = [
  ["Nguyễn Minh Anh", "khach@teecraft.local", "0901234567", "12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh"],
  ["Trần Quốc Bảo", "quocbao@teecraft.local", "0912345678", "45 Trần Phú, Phường Hải Châu, Thành phố Đà Nẵng"],
  ["Lê Thu Hà", "thuha@teecraft.local", "0987654321", "8 Phố Huế, Phường Hai Bà Trưng, Thành phố Hà Nội"],
  ["Phạm Gia Huy", "giahuy@teecraft.local", "0934567890", "101 Nguyễn Trãi, Phường Ninh Kiều, Thành phố Cần Thơ"],
]

const REVIEWS: [rating: number, text: string][] = [
  [5, "Vải đẹp hơn mong đợi, đường may chắc chắn. Giao hàng nhanh nữa."],
  [4, "Form chuẩn, mặc thoải mái. Màu ngoài đời đậm hơn ảnh một chút."],
  [5, "Mua lần thứ hai rồi, chất lượng vẫn ổn định."],
  [5, "Đóng gói cẩn thận, shop tư vấn size đúng luôn."],
  [4, "Áo đẹp, giặt vài lần chưa thấy ra màu. Giao hơi chậm một ngày."],
  [3, "Chất ổn so với giá nhưng mình phải đổi size, nên chọn lớn hơn một cỡ."],
  [5, "Rất ưng, sẽ giới thiệu cho bạn bè."],
]

const DAY = 86_400_000

/** Nạp dữ liệu mẫu cho một database trống. */
export async function seed(db: Db) {
  const isPublic = !!process.env.DATABASE_URL || process.env.NODE_ENV === "production"
  const demoPassword = "Teecraft@123"
  // Trên môi trường thật không bao giờ dùng mật khẩu admin mặc định nằm trong mã nguồn.
  const adminPassword = process.env.ADMIN_PASSWORD || (isPublic ? randomBytes(12).toString("base64url") : demoPassword)
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@teecraft.local").toLowerCase()
  const [adminHash, customerHash] = await Promise.all([hashPassword(adminPassword), hashPassword(demoPassword)])

  await db.transaction(async (tx) => {
    const now = Date.now()
    await tx.insert(users).values({ email: adminEmail, passwordHash: adminHash, fullName: "Quản trị viên", role: "Administrator", emailVerified: true })
    const customers = await tx.insert(users).values(CUSTOMERS.map(([fullName, email, phone], i) => ({
      fullName, email, phone, passwordHash: customerHash, emailVerified: true, createdAt: new Date(now - (200 - i * 20) * DAY),
    }))).returning()

    let order = 0
    const categoryId: Record<string, string> = {}
    for (const [parent, children] of Object.entries(CATEGORIES)) {
      const [root] = await tx.insert(categories).values({ name: parent, createdAt: new Date(now + order++) }).returning()
      for (const name of children) {
        const [child] = await tx.insert(categories).values({ name, parentId: root.id, createdAt: new Date(now + order++) }).returning()
        categoryId[name] = child.id
      }
    }

    const catalog: { product: typeof products.$inferSelect; variants: (typeof variants.$inferSelect)[] }[] = []
    for (const [index, p] of PRODUCTS.entries()) {
      const photo = (name: string) => `/products/${name}.jpg`
      const sizes = p.sizes ?? SML
      const productId = await saveProduct(tx, {
        productId: null, name: p.name, description: p.description, imageUrl: photo(p.image), basePrice: p.price, categoryId: categoryId[p.category],
        options: [
          { optionId: null, name: "COLOR", values: Object.entries(p.colors).map(([value, images]) => ({ optionValueId: null, value, imageUrl: images.map(photo) })) },
          { optionId: null, name: "SIZE", values: sizes.map((value) => ({ optionValueId: null, value, imageUrl: [] })) },
        ],
        variants: Object.keys(p.colors).flatMap((color, c) => sizes.map((size, s) => ({
          id: null, sku: `TC${String(index + 1).padStart(2, "0")}-C${c + 1}-${size.toUpperCase()}`,
          price: p.price + (size === "XXL" ? 20_000 : 0),
          // Cứ 5 sản phẩm có một size gần hết, để thấy được cảnh báo tồn kho ở trang quản trị.
          stock: p.soldOut?.includes(size) ? 0 : index % 5 === 2 && c === 0 && s === sizes.length - 1 ? 1 + (index % 4) : 12 + ((index * 7 + c * 5 + s * 11) % 40),
          optionValues: { COLOR: color, SIZE: size },
        }))),
      })
      const [product] = await tx.update(products).set({ createdAt: new Date(now - index * DAY) }).where(eq(products.id, productId)).returning()
      catalog.push({ product, variants: await tx.select().from(variants).where(eq(variants.productId, productId)) })

      if (p.printable) {
        const values = await tx.select({ id: optionValues.id, value: optionValues.value }).from(optionValues)
          .innerJoin(productOptions, eq(productOptions.id, optionValues.optionId)).where(eq(productOptions.productId, productId))
        const colors = values.filter((v) => v.value in p.colors)
        await tx.insert(templates).values(colors.flatMap((v, c) => ([["Mặt trước", "front"], ["Mặt sau", "back"]] as const).map(([name, side], n) => ({
          productId, optionValueId: v.id, printAreaName: name,
          imageUrl: `/templates/tee-${TEE_COLORS[v.value as keyof typeof TEE_COLORS]}-${side}.png`, createdAt: new Date(now + c * 10 + n),
        }))))
      }
    }

    const period = { startDate: new Date(now - 30 * DAY), endDate: new Date(now + 365 * DAY) }
    const [welcome, , teeSale] = await tx.insert(vouchers).values([
      { code: "CHAOBAN", description: "Giảm 10% cho mọi sản phẩm", discountType: "PERCENT", discountValue: 10, ...period },
      { code: "GIAM50K", description: "Giảm ngay 50.000đ cho đơn hàng của bạn", discountType: "FIXED_AMOUNT", discountValue: 50_000, ...period },
      { code: "INAO20", description: "Giảm 20% cho áo thun đặt in", discountType: "PERCENT", discountValue: 20, ...period },
      { code: "HETHAN", description: "Chương trình đã kết thúc", discountType: "PERCENT", discountValue: 30, startDate: new Date(now - 90 * DAY), endDate: new Date(now - 60 * DAY) },
    ]).returning()
    await tx.insert(voucherProducts).values(catalog.filter((_, i) => PRODUCTS[i].printable).map(({ product }) => ({ voucherId: teeSale.id, productId: product.id })))

    await tx.insert(sampleImages).values(
      ["sunset", "mountain", "lightning", "star", "flower", "smile", "heart", "stripes"].map((name, i) => ({
        imageUrl: `/stickers/${name}.png`, createdAt: new Date(now + i),
      })))

    // Đơn hàng trải đều ~5 tháng gần đây để trang doanh thu có số liệu.
    const recent: (typeof ORDER_STATUSES)[number][] = ["PENDING", "PENDING", "ACCEPTED", "PROCESSING", "SHIPPED"]
    for (let i = 0; i < 36; i++) {
      const customer = i % customers.length
      const picked = [catalog[(i * 5) % catalog.length], ...(i % 3 === 0 ? [catalog[(i * 7 + 3) % catalog.length]] : [])]
      const items = picked.map((c, n) => ({ ...c, variant: c.variants[(i + n) % c.variants.length], quantity: 1 + ((i + n) % 2) }))
      const discounted = i % 6 === 0
      const lines = items.map((l) => ({ productId: l.product.id, unitPrice: l.variant.price, quantity: l.quantity }))
      const discounts = discountLines(lines, discounted ? { ...welcome, productIds: [] } : null)
      const subTotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0)
      const discountAmount = discounts.reduce((a, b) => a + b, 0)
      const status = recent[i] ?? (i % 11 === 0 ? "CANCELLED" : "CONFIRM_RECEIVED")
      const cod = i % 2 === 0 || status === "CANCELLED"
      const createdAt = new Date(now - (i < recent.length ? i * 0.4 + 0.1 : (i - 3) * 4.5) * DAY)
      const [saved] = await tx.insert(orders).values({
        userId: customers[customer].id, recipientName: CUSTOMERS[customer][0], recipientPhone: CUSTOMERS[customer][2], recipientAddress: CUSTOMERS[customer][3],
        paymentMethod: cod ? "COD" : "ONLINE_PAYMENT", paymentStatus: cod ? "COD" : "ONLINE_PAYMENT_PAID",
        paymentCode: `TCDEMO${String(i + 1).padStart(4, "0")}`, status, subTotal, discountAmount, totalAmount: subTotal - discountAmount,
        voucherId: discounted ? welcome.id : null, createdAt,
      }).returning()
      await tx.insert(orderItems).values(items.map((l, n) => ({
        orderId: saved.id, productId: l.product.id, variantId: l.variant.id, name: `${l.product.name} (${Object.values(l.variant.optionValues).join(", ")})`,
        variantSku: l.variant.sku, imageUrl: l.product.imageUrl, unitPrice: l.variant.price, quantity: l.quantity, discountAmount: discounts[n],
        voucherCode: discounted ? welcome.code : null, voucherPercent: discounted ? welcome.discountValue : 0,
      })))
      // Chừa lại vài đơn đã nhận nhưng chưa đánh giá, để thử được tính năng đánh giá.
      if (status === "CONFIRM_RECEIVED" && i >= 9) {
        const [rating, feedback] = REVIEWS[i % REVIEWS.length]
        await tx.insert(feedbacks).values({ orderId: saved.id, userId: customers[customer].id, rating, feedback, createdAt: new Date(+createdAt + 3 * DAY) })
      }
    }
    await tx.update(vouchers).set({ usedCount: 6 }).where(eq(vouchers.id, welcome.id))
  })

  console.warn(`[TEECRAFT] Đã nạp dữ liệu mẫu.
  Admin: ${adminEmail} / ${process.env.ADMIN_PASSWORD ? "(mật khẩu đặt trong ADMIN_PASSWORD)" : adminPassword}
  Khách: ${CUSTOMERS[0][1]} / ${demoPassword}`)
}
