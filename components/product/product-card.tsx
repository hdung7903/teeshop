import Image from "next/image"
import Link from "next/link"
import { formatVND } from "@/utils/format"

type Product = { productId: string; name: string; imageUrl: string; minPrice: number; maxPrice: number; stock: number }

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/products/${product.productId}`} className="group block">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
        <Image
          src={product.imageUrl} alt={product.name} fill unoptimized={!product.imageUrl.startsWith("/products/")}
          sizes="(max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {product.stock <= 0 && <span className="absolute left-2 top-2 rounded bg-foreground px-2 py-1 text-xs text-background">Hết hàng</span>}
      </div>
      <h3 className="mt-3 line-clamp-2 text-sm font-medium group-hover:underline sm:text-base">{product.name}</h3>
      <p className="text-sm text-muted-foreground">
        {formatVND(product.minPrice)}
        {product.maxPrice !== product.minPrice && ` - ${formatVND(product.maxPrice)}`}
      </p>
    </Link>
  )
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
      {products.map((p) => <ProductCard key={p.productId} product={p} />)}
    </div>
  )
}
