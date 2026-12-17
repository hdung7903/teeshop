import type { MetadataRoute } from "next"
import { isNull } from "drizzle-orm"
import { getDb } from "@/server/db"
import { products } from "@/server/schema"
import { baseUrl } from "@/lib/site"

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await (await getDb()).select({ id: products.id }).from(products).where(isNull(products.deletedAt))
  return ["", "/products", "/about", "/contact", ...rows.map((p) => `/products/${p.id}`)].map((path) => ({ url: `${baseUrl}${path}` }))
}
