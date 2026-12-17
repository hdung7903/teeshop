import type { Metadata } from "next"
import Link from "next/link"
import { ProductGrid } from "@/components/product/product-card"
import { ProductFilters } from "@/components/product/product-filters"
import { Button } from "@/components/ui/button"
import { PRICE_RANGES, SORTS } from "@/lib/product-filters"
import { categoryTree, searchProducts } from "@/server/catalog"
import { getDb } from "@/server/db"

export const metadata: Metadata = {
  title: "Sản phẩm",
  description: "Áo thun, sơ mi, hoodie, quần jeans, đầm và phụ kiện cho nam nữ. Giao hàng toàn quốc, đổi trả trong 5 ngày.",
  alternates: { canonical: "/products" },
}

const PAGE_SIZE = 12

/** Bộ lọc nằm trên URL, nên bấm quay lại hoặc gửi link cho người khác vẫn giữ nguyên. */
export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams
  const get = (key: string) => (typeof raw[key] === "string" ? raw[key].slice(0, 100) : "")
  const filters = { q: get("q").trim(), category: get("category"), price: get("price"), sort: get("sort") }
  const range = PRICE_RANGES.find((r) => r.value === filters.price)
  const sort = SORTS.find((s) => s.value === filters.sort) ?? SORTS[0]
  const wanted = Math.min(10_000, Math.max(1, Number.parseInt(get("page"), 10) || 1))

  const query = new URLSearchParams({ SortBy: sort.by, SortDescending: String(sort.desc) })
  if (filters.q) query.set("SearchTerm", filters.q)
  if (filters.category) query.set("CategoryId", filters.category)
  if (range?.min) query.set("MinPrice", String(range.min))
  if (range?.max) query.set("MaxPrice", String(range.max))

  const db = await getDb()
  const search = (page: number) => searchProducts(db, query, { pageSize: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE })
  const [categories, first] = await Promise.all([categoryTree(db), search(wanted)])
  const totalPages = Math.max(1, Math.ceil(first.total / PAGE_SIZE))
  const page = Math.min(wanted, totalPages)
  const { items, total } = page === wanted ? first : await search(page)

  const pageUrl = (n: number) => {
    const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v))
    if (n > 1) params.set("page", String(n))
    return `/products${params.size ? `?${params}` : ""}`
  }

  return (
    <div className="container mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold font-[family-name:var(--font-playfair)]">Sản phẩm</h1>
      <p className="mb-6 text-muted-foreground">{total} sản phẩm</p>
      <ProductFilters key={JSON.stringify(filters)} filters={filters} categories={categories} />

      {items.length === 0 ? (
        <div className="space-y-4 rounded-lg border py-16 text-center">
          <p className="text-muted-foreground">Không có sản phẩm nào khớp với bộ lọc.</p>
          <Button variant="outline" asChild><Link href="/products">Xoá bộ lọc</Link></Button>
        </div>
      ) : (
        <ProductGrid products={items} />
      )}

      {totalPages > 1 && (
        <nav aria-label="Phân trang" className="mt-10 flex items-center justify-center gap-4 text-sm">
          {page > 1 && <Button variant="outline" size="sm" asChild><Link href={pageUrl(page - 1)}>Trang trước</Link></Button>}
          <span className="text-muted-foreground">Trang {page} / {totalPages}</span>
          {page < totalPages && <Button variant="outline" size="sm" asChild><Link href={pageUrl(page + 1)}>Trang sau</Link></Button>}
        </nav>
      )}
    </div>
  )
}
