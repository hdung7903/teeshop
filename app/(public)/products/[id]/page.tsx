import { cache } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { eq } from "drizzle-orm"
import { z } from "zod"
import { ProductGrid } from "@/components/product/product-card"
import { ProductDetail } from "@/components/product/product-detail"
import { ProductReviews } from "@/components/product/product-reviews"
import { getProduct, searchProducts, templateQuery } from "@/server/catalog"
import { getDb } from "@/server/db"
import { HttpError } from "@/server/http"
import { templates } from "@/server/schema"

export const dynamic = "force-dynamic" // giá và tồn kho phải luôn mới

type Props = { params: Promise<{ id: string }> }

const loadProduct = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) notFound()
  try {
    return await getProduct(await getDb(), id)
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) notFound()
    throw error
  }
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await loadProduct((await params).id)
  const description = product.description.slice(0, 160)
  return {
    title: product.name, description,
    alternates: { canonical: `/products/${product.productId}` },
    openGraph: { title: product.name, description, images: [product.imageUrl] },
  }
}

export default async function ProductPage({ params }: Props) {
  const product = await loadProduct((await params).id)
  const db = await getDb()
  const [printable, similar] = await Promise.all([
    templateQuery(db, eq(templates.productId, product.productId)),
    searchProducts(db, new URLSearchParams({ CategoryId: product.category.categoryId }), { pageSize: 5, offset: 0 }),
  ])
  const related = similar.items.filter((p) => p.productId !== product.productId).slice(0, 4)

  return (
    <div className="container mx-auto space-y-16 px-4 py-8">
      <ProductDetail product={product} printableValueIds={[...new Set(printable.map(({ v }) => v.id))]} />
      <ProductReviews productId={product.productId} />
      {related.length > 0 && (
        <section>
          <h2 className="mb-6 text-2xl font-bold font-[family-name:var(--font-playfair)]">Cùng danh mục</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  )
}
