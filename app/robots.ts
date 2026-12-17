import type { MetadataRoute } from "next"
import { baseUrl } from "@/lib/site"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: ["/admin", "/account", "/cart", "/checkout", "/auth", "/design"] },
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
