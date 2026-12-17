"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { toast } from "sonner"
import TShirtDesigner from "@/components/design/FabricCanvas"
import { Button } from "@/components/ui/button"
import { PageLoadingSpinner } from "@/components/ui/loading-spinner"
import { searchTemplates } from "@/services/templateServices"

export default function DesignPage() {
  const router = useRouter()
  const params = useSearchParams()
  const productId = params.get("productId")
  const productOptionValueId = params.get("productOptionValueId")
  const ready = !!productId && !!productOptionValueId

  // Vào thẳng /design thì mở sẵn chiếc áo nhận in đầu tiên.
  useEffect(() => {
    if (ready) return
    searchTemplates({ ProductId: productId ?? undefined, PageNumber: 1, PageSize: 1 }).then((res) => {
      const template = res.data?.items[0]
      if (template) {
        router.replace(`/design?productId=${template.productId}&productOptionValueId=${template.productOptionValueId}`)
      } else {
        toast.error("Hiện chưa có sản phẩm nào nhận in")
        router.replace("/products")
      }
    })
  }, [ready, productId, router])

  if (!ready) return <PageLoadingSpinner />

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b bg-white p-3">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/products/${productId}`} aria-label="Quay lại sản phẩm">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <Link href="/" className="flex items-center gap-2 text-xl font-bold">
            <img src="/branch.png" alt="" className="h-8 w-8 object-contain" />
            <span className="hidden sm:inline">
              <span className="text-green-600">TEE</span>
              <span className="text-yellow-500">CRAFT</span>
            </span>
          </Link>
          <span className="text-sm text-muted-foreground">In áo theo yêu cầu</span>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/account/designs">Thiết kế của tôi</Link>
        </Button>
      </header>
      <div className="min-h-0 flex-1">
        <TShirtDesigner
          key={`${productId}-${productOptionValueId}`}
          productId={productId}
          productOptionValueId={productOptionValueId}
        />
      </div>
    </div>
  )
}
