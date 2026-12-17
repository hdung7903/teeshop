"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Minus, Palette, Plus, Share2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { LoginRequiredPopover } from "@/components/ui/login-required-popover"
import { addItemAsync } from "@/redux/cartSlice"
import { useAppDispatch } from "@/redux/hooks"
import type { getProduct } from "@/server/catalog"
import { formatVND, optionLabel } from "@/utils/format"

type Product = Awaited<ReturnType<typeof getProduct>>

export function ProductDetail({ product, printableValueIds }: { product: Product; printableValueIds: string[] }) {
  const dispatch = useAppDispatch()
  const router = useRouter()
  const images = [...new Set([product.imageUrl, ...product.options.flatMap((o) => o.values.flatMap((v) => v.images))])]
  const [image, setImage] = useState(images[0])
  const [chosen, setChosen] = useState<Record<string, string>>(
    () => (product.variants.find((v) => v.stock > 0) ?? product.variants[0])?.optionValues ?? {},
  )
  const [wanted, setWanted] = useState(1)
  const [busy, setBusy] = useState(false)

  const findVariant = (values: Record<string, string>) =>
    product.variants.find((v) => product.options.every((o) => v.optionValues[o.name] === values[o.name]))
  const variant = findVariant(chosen)
  const stock = variant?.stock ?? 0
  const quantity = Math.min(wanted, Math.max(1, stock))
  const printable = product.options.flatMap((o) => o.values.filter((v) => v.value === chosen[o.name]))
    .find((v) => printableValueIds.includes(v.optionValueId))

  const choose = (option: Product["options"][number], value: Product["options"][number]["values"][number]) => {
    setChosen({ ...chosen, [option.name]: value.value })
    if (value.images[0]) setImage(value.images[0])
  }

  const add = async (buyNow: boolean) => {
    if (!variant || stock <= 0 || busy) return
    setBusy(true)
    const result = await dispatch(addItemAsync({ productVariantId: variant.variantId, productDesignId: null, quantity }))
    setBusy(false)
    if (!addItemAsync.fulfilled.match(result)) toast.error(result.error.message ?? "Không thể thêm sản phẩm vào giỏ hàng")
    else if (buyNow) router.push(`/checkout?items=${result.payload}`)
    else toast.success("Đã thêm vào giỏ hàng", { action: { label: "Xem giỏ", onClick: () => router.push("/cart") } })
  }

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success("Đã chép liên kết sản phẩm")
    } catch {
      toast.error("Không chép được liên kết")
    }
  }

  return (
    <div>
      <nav aria-label="Đường dẫn" className="mb-6 text-sm text-muted-foreground">
        <Link href="/products" className="hover:underline">Sản phẩm</Link>
        {" / "}
        <Link href={`/products?category=${product.category.categoryId}`} className="hover:underline">{product.category.name}</Link>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="space-y-3">
          <Dialog>
            <DialogTrigger className="block aspect-square w-full cursor-zoom-in overflow-hidden rounded-lg bg-muted" aria-label="Phóng to ảnh">
              <img src={image} alt={product.name} className="h-full w-full object-cover" />
            </DialogTrigger>
            <DialogContent aria-describedby={undefined} className="max-h-[92vh] p-2 sm:max-w-3xl">
              <DialogTitle className="sr-only">{product.name}</DialogTitle>
              <img src={image} alt={product.name} className="max-h-[85vh] w-full object-contain" />
            </DialogContent>
          </Dialog>
          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
              {images.map((src, i) => (
                <button
                  key={src} type="button" onClick={() => setImage(src)} aria-label={`Ảnh ${i + 1}`} aria-pressed={src === image}
                  className={`aspect-square overflow-hidden rounded-md border-2 ${src === image ? "border-primary" : "border-transparent hover:border-border"}`}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-balance">{product.name}</h1>
            <p className="text-2xl font-semibold text-primary">{formatVND(variant?.price ?? product.basePrice)}</p>
            <p className="whitespace-pre-line pt-2 text-muted-foreground">{product.description}</p>
          </div>

          {product.options.map((option) => (
            <fieldset key={option.optionId}>
              <legend className="mb-2 text-sm">
                <span className="text-muted-foreground">{optionLabel(option.name)}:</span> <span className="font-medium">{chosen[option.name]}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {option.values.map((value) => {
                  const selected = chosen[option.name] === value.value
                  const soldOut = !findVariant({ ...chosen, [option.name]: value.value })?.stock
                  return (
                    <button
                      key={value.optionValueId} type="button" aria-pressed={selected} onClick={() => choose(option, value)}
                      title={soldOut ? "Hết hàng" : undefined}
                      className={`min-h-10 min-w-11 rounded-md border px-3 text-sm transition-colors ${
                        selected ? "border-primary bg-primary text-primary-foreground" : "hover:border-foreground"
                      } ${soldOut ? "line-through opacity-50" : ""}`}
                    >
                      {value.value}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          ))}

          <div className="flex items-center gap-4">
            <div className="flex items-center rounded-md border">
              <Button variant="ghost" size="icon" aria-label="Bớt một" disabled={quantity <= 1} onClick={() => setWanted(quantity - 1)}><Minus className="h-4 w-4" /></Button>
              <span className="w-10 text-center tabular-nums" aria-live="polite">{quantity}</span>
              <Button variant="ghost" size="icon" aria-label="Thêm một" disabled={quantity >= stock} onClick={() => setWanted(quantity + 1)}><Plus className="h-4 w-4" /></Button>
            </div>
            <span className={`text-sm ${stock > 0 ? "text-muted-foreground" : "text-destructive"}`}>
              {stock > 0 ? `Còn ${stock} sản phẩm` : "Phân loại này đã hết hàng"}
            </span>
            <Button variant="ghost" size="icon" className="ml-auto md:ml-0" aria-label="Chép liên kết sản phẩm" title="Chép liên kết" onClick={share}><Share2 className="h-4 w-4" /></Button>
          </div>

          <div className="flex flex-wrap gap-3">
            <LoginRequiredPopover action="thêm sản phẩm vào giỏ hàng" onAction={() => add(false)}>
              <Button size="lg" disabled={stock <= 0 || busy}>Thêm vào giỏ hàng</Button>
            </LoginRequiredPopover>
            <LoginRequiredPopover action="mua hàng" onAction={() => add(true)}>
              <Button size="lg" variant="outline" disabled={stock <= 0 || busy}>Mua ngay</Button>
            </LoginRequiredPopover>
          </div>

          {printable && (
            <Link
              href={`/design?productId=${product.productId}&productOptionValueId=${printable.optionValueId}`}
              className="flex items-center gap-3 rounded-lg border p-4 hover:border-primary"
            >
              <Palette className="h-5 w-5 shrink-0 text-primary" />
              <span className="text-sm">
                <span className="font-medium">In hình của bạn lên áo này</span>
                <span className="block text-muted-foreground">Xem trước trên màu {printable.value.toLowerCase()}, đặt từ 1 chiếc.</span>
              </span>
            </Link>
          )}
          <p className="border-t pt-4 text-sm text-muted-foreground">Miễn phí giao hàng · Đổi trả trong 5 ngày · Trả tiền khi nhận hàng hoặc chuyển khoản</p>
        </div>
      </div>
    </div>
  )
}
