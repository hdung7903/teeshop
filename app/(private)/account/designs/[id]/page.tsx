"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  ArrowLeft, 
  Edit, 
  ShoppingCart, 
  Trash2, 
  Calendar, 
  Package, 
  Palette,
  Image as ImageIcon,
  Loader2
} from "lucide-react"
import { getProductDesignById, deleteProductDesignById } from "@/services/productDesignServices"
import { getProductById } from "@/services/productService"
import type { ProductDesignDetail } from "@/types/productDesign"
import type { ProductDetail } from "@/types/product"
import { useAppDispatch } from "@/redux/hooks"
import { addItemAsync } from "@/redux/cartSlice"
import { errorText } from "@/lib/api"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { formatVND, optionLabel } from "@/utils/format"

/** Các size của đúng màu áo đã dùng để thiết kế. */
function variantsOf(product?: ProductDetail | null, design?: ProductDesignDetail | null) {
  if (!product || !design) return []
  const { optionName, value } = design.productOptionValueDetail
  return product.variants.filter((v) => v.optionValues[optionName] === value)
}

export default function DesignDetailPage() {
  const params = useParams()
  const router = useRouter()
  const dispatch = useAppDispatch()
  const [design, setDesign] = useState<ProductDesignDetail | null>(null)
  const [productDetail, setProductDetail] = useState<ProductDetail | null>(null)
  const [variantId, setVariantId] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isAddingToCart, setIsAddingToCart] = useState(false)
  const designId = params.id as string

  useEffect(() => {
    let active = true
    const load = async () => {
      setIsLoading(true)
      const res = await getProductDesignById(designId)
      if (!active) return
      if (!res.success || !res.data) {
        setError(errorText(res))
        setIsLoading(false)
        return
      }
      const product = await getProductById(res.data.productId)
      if (!active) return
      setDesign(res.data)
      setProductDetail(product.data ?? null)
      setVariantId(variantsOf(product.data, res.data).find((v) => v.stock > 0)?.variantId ?? "")
      setIsLoading(false)
    }
    load()
    return () => { active = false }
  }, [designId])

  const variants = variantsOf(productDetail, design)
  const selectedVariant = variants.find((v) => v.variantId === variantId)

  const handleAddToCart = async () => {
    if (!design || !selectedVariant) return
    setIsAddingToCart(true)
    try {
      await dispatch(addItemAsync({ productVariantId: variantId, productDesignId: design.id, quantity })).unwrap()
      toast.success("Đã thêm áo in vào giỏ hàng!")
    } catch (e) {
      toast.error(typeof e === "string" ? e : (e as Error).message)
    } finally {
      setIsAddingToCart(false)
    }
  }

  const handleDelete = async () => {
    if (!design) return

    setIsDeleting(true)
    try {
      const res = await deleteProductDesignById(design.id)
      
      if (res.success) {
        toast.success("Đã xóa thiết kế thành công!")
        router.push("/account/designs")
      } else {
        toast.error(errorText(res))
      }
    } catch (error) {
      console.error("Delete error:", error)
      toast.error("Không thể xóa thiết kế. Vui lòng thử lại.")
    } finally {
      setIsDeleting(false)
      setDeleteDialogOpen(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
        <div className="container mx-auto px-4 py-8">
          <Card className="max-w-4xl mx-auto">
            <CardContent className="flex items-center justify-center py-12">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (error || !design) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
        <div className="container mx-auto px-4 py-8">
          <Card className="max-w-4xl mx-auto">
            <CardContent className="text-center py-12">
              <Palette className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h2 className="text-2xl font-semibold mb-2">
                {error || "Không tìm thấy thiết kế"}
              </h2>
              <p className="text-muted-foreground mb-6">
                Thiết kế này có thể đã bị xóa hoặc bạn không có quyền truy cập.
              </p>
              <Link href="/account/designs">
                <Button>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Quay lại danh sách
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <Link href="/account/designs">
              <Button variant="ghost" className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Quay lại danh sách thiết kế
              </Button>
            </Link>
            
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">{design.name}</h1>
                <p className="text-muted-foreground">
                  Thiết kế cho sản phẩm: {design.product.name}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Product Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Package className="mr-2 h-5 w-5" />
                    Thông tin sản phẩm
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4">
                    <img
                      src={design.product.imageUrl || "/placeholder.svg"}
                      alt={design.product.name}
                      className="w-24 h-24 rounded-lg object-cover"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-1">
                        {design.product.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-2">
                        {design.product.description}
                      </p>
                      <Badge variant="secondary">
                        {optionLabel(design.productOptionValueDetail.optionName)}: {design.productOptionValueDetail.value}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Design Templates */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Palette className="mr-2 h-5 w-5" />
                    Thiết kế ({design.templates.length} vùng in)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {design.templates.length === 0 ? (
                    <p className="text-muted-foreground text-center py-6">
                      Chưa có thiết kế nào được áp dụng
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {design.templates.map((template) => (
                        <div key={template.templateId} className="relative group">
                          <div className="border rounded-lg overflow-hidden">
                            <img
                              src={template.designImageUrl}
                              alt={template.printAreaName}
                              className="w-full h-48 object-contain bg-gray-50"
                            />
                          </div>
                          <div className="mt-2">
                            <p className="font-medium">{template.printAreaName}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Icons Used */}
              {design.icons.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <ImageIcon className="mr-2 h-5 w-5" />
                      Hình đã sử dụng ({design.icons.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-4 md:grid-cols-6 gap-4">
                      {design.icons.map((icon, index) => (
                        <div key={icon.id} className="relative group">
                          <div className="border rounded-lg p-2 bg-white hover:shadow-md transition-shadow">
                            <img
                              src={icon.imageUrl}
                              alt={`Icon ${index + 1}`}
                              className="w-full h-16 object-contain"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Design Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Thông tin thiết kế</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex items-center text-sm text-muted-foreground mb-1">
                      <Calendar className="mr-2 h-4 w-4" />
                      Ngày tạo
                    </div>
                    <p className="text-sm font-medium">
                      {formatDate(design.createdAt)}
                    </p>
                  </div>
                  

                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Trạng thái</p>
                    <Badge variant="default">Đã lưu</Badge>
                  </div>


                </CardContent>
              </Card>

              {/* Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Hành động</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {variants.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Sản phẩm này hiện đã ngừng bán.</p>
                  ) : (
                    <>
                      <div>
                        <Label className="mb-3 block text-sm font-medium">Chọn kích thước</Label>
                        <RadioGroup
                          value={variantId}
                          onValueChange={(id) => { setVariantId(id); setQuantity(1) }}
                          className="grid grid-cols-2 gap-2"
                        >
                          {variants.map((v) => (
                            <div key={v.variantId} className="flex items-center space-x-2">
                              <RadioGroupItem value={v.variantId} id={v.variantId} disabled={v.stock === 0} />
                              <Label htmlFor={v.variantId} className={v.stock === 0 ? "text-muted-foreground" : "cursor-pointer"}>
                                {Object.entries(v.optionValues)
                                  .filter(([name]) => name !== design.productOptionValueDetail.optionName)
                                  .map(([, value]) => value)
                                  .join(", ") || "Mặc định"}
                                {v.stock === 0 && <span className="text-xs"> (Hết hàng)</span>}
                              </Label>
                            </div>
                          ))}
                        </RadioGroup>
                      </div>
                      <div>
                        <Label htmlFor="quantity" className="mb-2 block text-sm font-medium">Số lượng</Label>
                        <Input
                          id="quantity"
                          type="number"
                          min={1}
                          max={Math.min(100, selectedVariant?.stock ?? 1)}
                          value={quantity}
                          onChange={(e) =>
                            setQuantity(Math.max(1, Math.min(Number(e.target.value) || 1, 100, selectedVariant?.stock ?? 1)))
                          }
                        />
                      </div>
                      {selectedVariant && (
                        <p className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Tạm tính</span>
                          <span className="font-semibold">{formatVND(selectedVariant.price * quantity)}</span>
                        </p>
                      )}
                      <Separator />
                    </>
                  )}

                  <Button 
                    className="w-full" 
                    onClick={handleAddToCart}
                    disabled={isAddingToCart || !selectedVariant}
                  >
                    {isAddingToCart ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Đang thêm...
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        Thêm vào giỏ hàng
                      </>
                    )}
                  </Button>                 
                  
                  <Link
                    href={`/design?productId=${design.productId}&productOptionValueId=${design.productOptionValueId}`}
                    className="block"
                  >
                    <Button className="w-full" variant="outline">
                      <Palette className="mr-2 h-4 w-4" />
                      Thiết kế mẫu khác
                    </Button>
                  </Link>

                  <Link href={`/products/${design.productId}`} className="block">
                    <Button className="w-full" variant="outline">
                      <Package className="mr-2 h-4 w-4" />
                      Xem sản phẩm
                    </Button>
                  </Link>

                  <Separator className="my-4" />
                  
                  <Button 
                    className="w-full" 
                    variant="destructive"
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Xóa thiết kế
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa thiết kế</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa thiết kế "{design.name}" không? 
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang xóa...
                </>
              ) : (
                "Xóa"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
