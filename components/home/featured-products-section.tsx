import Link from "next/link"
import { ProductGrid } from "@/components/product/product-card"
import { searchProducts } from "@/server/catalog"
import { getDb } from "@/server/db"

export async function FeaturedProductsSection() {
  const { items } = await searchProducts(await getDb(), new URLSearchParams(), { pageSize: 8, offset: 0 })
  if (items.length === 0) return null
  return (
    <section className="container mx-auto px-4 py-16">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-[family-name:var(--font-playfair)]">Hàng mới về</h2>
          <p className="text-muted-foreground">Những mẫu mới nhất tại TEECRAFT</p>
        </div>
        <Link href="/products" className="shrink-0 text-sm font-medium underline underline-offset-4">Xem tất cả</Link>
      </div>
      <ProductGrid products={items} />
    </section>
  )
}
