"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog"
import { ShoppingCart, Share, Star, Minus, Plus, ZoomIn, User, Clock } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState, use, useCallback, useMemo, useRef } from "react"
import { getProductById } from "@/services/productService"
import { getTemplatesByProduct } from "@/services/templateServices"
import { getProductFeedbacks } from "@/services/feedbackServices"
import type { TemplateSummaryItem } from "@/types/template"
import type { FeedbackItem } from "@/types/feedback"
import { formatCurrency } from "../../../../utils/format"
import { useAppDispatch } from "@/redux/hooks"
import { addItemAsync } from "@/redux/cartSlice"
import { toast } from "sonner"
import { LoginRequiredPopover } from "@/components/ui/login-required-popover"

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const dispatch = useAppDispatch()
  const router = useRouter()
  const [quantity, setQuantity] = useState(1)
  const [selectedSize, setSelectedSize] = useState("")
  const [selectedColor, setSelectedColor] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [templateCount, setTemplateCount] = useState<number | null>(null)
  const [templates, setTemplates] = useState<TemplateSummaryItem[]>([])
  const [feedback, setFeedback] = useState<FeedbackItem[]>([])
  const [averageRating, setAverageRating] = useState<number>(0)
  const [feedbackLoading, setFeedbackLoading] = useState(false)
  const carouselApiRef = useRef<any>(null)
  const [product, setProduct] = useState<{
    id: string
    name: string
    price: number
    description: string
    images: string[]
    sizes: string[]
    colors: string[]
    features: string[]
    category?: string
    variants: { variantId: string; price: number; stock: number; optionValues: Record<string, string> }[]
  } | null>(null)

  // Check if selected color has templates available
  const hasTemplatesForSelectedColor = useMemo(() => {
    if (!selectedColor || templates.length === 0) return false
    return templates.some(template => 
      template.productOptionName?.toLowerCase() === 'color' && 
      template.productOptionValue?.toLowerCase() === selectedColor.toLowerCase()
    )
  }, [templates, selectedColor])

  // Filter templates by selected color
  const filteredTemplates = useMemo(() => {
    if (!selectedColor || templates.length === 0) return []
    return templates.filter(template => 
      template.productOptionName?.toLowerCase() === 'color' && 
      template.productOptionValue?.toLowerCase() === selectedColor.toLowerCase()
    )
  }, [templates, selectedColor])

  useEffect(() => {
    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const res = await getProductById(id)
        const d = res.data
        if (!d) throw new Error("No product")
        // Map API detail to UI shape
        const allSizes = d.options
          .find((o) => o.name.toLowerCase() === "size")?.values.map((v) => v.value) ?? []
        const allColors = d.options
          .find((o) => o.name.toLowerCase() === "color")?.values.map((v) => v.value) ?? []
        const primaryImage = d.imageUrl
        const variantImages = d.options.flatMap((o) => o.values.flatMap((v) => v.images))
        setProduct({
          id: d.productId,
          name: d.name,
          price: d.basePrice,
          description: d.description,
          images: [primaryImage, ...variantImages].filter(Boolean),
          sizes: allSizes,
          colors: allColors,
          features: [],
          category: d.category?.name,
          variants: d.variants.map(v => ({
            variantId: v.variantId,
            price: v.price,
            stock: v.stock,
            optionValues: v.optionValues,
          })),
        })

        // Fetch available templates for this product
        try {
          const templatesRes = await getTemplatesByProduct(d.productId)
          const list = Array.isArray(templatesRes?.data) ? templatesRes.data : []
          setTemplates(list)
          setTemplateCount(list.length)
        } catch {
          setTemplates([])
          setTemplateCount(0)
        }

        // Auto-select first color from product (not from templates)
        if (allColors.length > 0) {
          setSelectedColor(allColors[0])
        }
        // Auto-select first size from product
        if (allSizes.length > 0) {
          setSelectedSize(allSizes[0])
        }

        // Fetch product feedbacks
        setFeedbackLoading(true)
        try {
          const feedbackRes = await getProductFeedbacks(d.productId)
          if (feedbackRes.success && feedbackRes.data) {
            setFeedback(feedbackRes.data.feedbacks || [])
            setAverageRating(feedbackRes.data.averageRating || 0)
          }
        } catch {
          setFeedback([])
          setAverageRating(0)
        } finally {
          setFeedbackLoading(false)
        }
      } catch (e) {
        setError("Không thể tải thông tin sản phẩm.")
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [id])

  // Auto-transition effect for carousel
  useEffect(() => {
    if (!product || product.images.length <= 1) return

    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => {
        const newIndex = (prev + 1) % product.images.length
        // Also scroll carousel to the new index
        if (carouselApiRef.current) {
          carouselApiRef.current.scrollTo(newIndex)
        }
        return newIndex
      })
    }, 4000) // Change image every 4 seconds

    return () => clearInterval(interval)
  }, [product])

  // Listen to carousel changes and sync currentImageIndex
  useEffect(() => {
    if (!carouselApiRef.current) return

    const onSelect = () => {
      if (carouselApiRef.current) {
        setCurrentImageIndex(carouselApiRef.current.selectedScrollSnap())
      }
    }

    carouselApiRef.current.on('select', onSelect)

    return () => {
      if (carouselApiRef.current) {
        carouselApiRef.current.off('select', onSelect)
      }
    }
  }, [carouselApiRef.current])

  // Handle thumbnail click
  const handleThumbnailClick = (index: number) => {
    setCurrentImageIndex(index)
    if (carouselApiRef.current) {
      carouselApiRef.current.scrollTo(index)
    }
  }


  // Share functionality
  const handleShare = useCallback(async () => {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      toast.success("Đã sao chép liên kết sản phẩm!")
    } catch (err) {
      toast.error("Không thể sao chép liên kết")
    }
  }, [])

  // Format timestamp for display
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: 'numeric'
    })
  }

  /** Trả về id dòng trong giỏ, hoặc null nếu không thêm được. */
  const addSelectedToCart = async () => {
    if (!selectedVariant) {
      toast.error("Vui lòng chọn đúng phân loại có sẵn")
      return null
    }
    const result = await dispatch(addItemAsync({ productVariantId: selectedVariant.variantId, productDesignId: null, quantity }))
    if (addItemAsync.fulfilled.match(result)) return result.payload
    toast.error(result.error.message ?? "Không thể thêm sản phẩm vào giỏ hàng")
    return null
  }

  const handleAddToCart = async () => {
    if (!addDisabled && (await addSelectedToCart())) toast.success("Đã thêm sản phẩm vào giỏ hàng!")
  }

  const handleBuyNow = async () => {
    if (addDisabled) return
    const cartItemId = await addSelectedToCart()
    if (cartItemId) router.push(`/checkout?items=${cartItemId}`)
  }

  const selectedVariant = useMemo(() => {
    if (!product || !selectedSize || !selectedColor) return undefined
    return product.variants.find(
      (v) => v.optionValues["SIZE"] === selectedSize && v.optionValues["COLOR"] === selectedColor
    )
  }, [product, selectedSize, selectedColor])

  // Reset quantity to 0 when product is out of stock
  useEffect(() => {
    if (selectedVariant && selectedVariant.stock <= 0) {
      setQuantity(0)
    } else if (selectedVariant && quantity === 0 && selectedVariant.stock > 0) {
      setQuantity(1) // Reset to 1 when stock becomes available
    }
  }, [selectedVariant, quantity])

  const addDisabled = useMemo(() => {
    if (!selectedSize || !selectedColor || quantity <= 0) return true
    if (!selectedVariant) return true
    if (!selectedVariant.stock || selectedVariant.stock <= 0) return true
    return quantity > selectedVariant.stock
  }, [selectedSize, selectedColor, quantity, selectedVariant])

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="h-8 w-64 bg-muted rounded mb-2 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="aspect-square rounded-lg bg-muted animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 w-72 bg-muted rounded animate-pulse" />
            <div className="h-4 w-full bg-muted rounded animate-pulse" />
            <div className="h-4 w-2/3 bg-muted rounded animate-pulse" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Link href="/products" className="text-primary hover:underline">
          ← Quay lại sản phẩm
        </Link>
        <div className="mt-6 text-sm text-destructive">{error ?? "Không tìm thấy sản phẩm."}</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/products" className="text-primary hover:underline">
            ← Quay lại sản phẩm
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Product Images */}
          <div className="space-y-4">
            <Carousel
              className="w-full"
              opts={{
                align: "start",
                loop: true,
                skipSnaps: false,
                dragFree: true,
              }}
              setApi={(api) => {
                carouselApiRef.current = api
              }}
            >
              <CarouselContent>
                {product.images.map((image, index) => (
                  <CarouselItem key={index}>
                    <Dialog>
                      <DialogTrigger asChild>
                        <div className="aspect-square rounded-lg overflow-hidden relative group cursor-pointer">
                          <img
                            src={image || "/placeholder.svg"}
                            alt={`${product.name} ${index + 1}`}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 flex items-center justify-center">
                            <ZoomIn className="h-8 w-8 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                          </div>
                        </div>
                      </DialogTrigger>
                      <DialogContent className="max-w-4xl max-h-[90vh] p-0">
                        <DialogTitle className="sr-only">
                          {product.name} - Ảnh {index + 1}
                        </DialogTitle>
                        <img
                          src={image || "/placeholder.svg"}
                          alt={`${product.name} ${index + 1}`}
                          className="w-full h-full object-contain rounded-lg"
                        />
                      </DialogContent>
                    </Dialog>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>
            
            {/* Thumbnail Navigation */}
            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {product.images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => handleThumbnailClick(index)}
                    className={`aspect-square rounded-lg overflow-hidden cursor-pointer transition-all duration-200 ${
                      currentImageIndex === index
                        ? "ring-2 ring-primary ring-offset-2"
                        : "hover:opacity-80 hover:ring-1 hover:ring-primary/50"
                    }`}
                  >
                    <img
                      src={image || "/placeholder.svg"}
                      alt={`${product.name} thumbnail ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              {product.category && <Badge className="mb-2">{product.category}</Badge>}
              <h1 className="text-3xl font-bold text-foreground mb-2">{product.name}</h1>
              <div className="flex items-center gap-2 mb-4">
                <span className="text-3xl font-bold text-primary">{formatCurrency(selectedVariant?.price ?? product.price, 'VND', 'vi-VN')}</span>
              </div>

              {/* Template availability - Only show when color has templates */}
              {selectedColor && hasTemplatesForSelectedColor && filteredTemplates.length > 0 && (
                <div className="mt-2 flex flex-col gap-3 rounded-md border p-3 bg-card">
                  <div className="text-sm text-muted-foreground">
                    <span>
                      Mẫu này nhận in hình theo yêu cầu.
                    </span>
                  </div>
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-muted-foreground">
                      Tải hình của bạn lên, canh vị trí trên áo màu {selectedColor} rồi đặt in từ 1 chiếc.
                    </p>
                    <Link href={`/design?productId=${encodeURIComponent(id)}&productOptionValueId=${encodeURIComponent(filteredTemplates[0].productOptionValueId)}`}>
                      <Button variant="default" className="w-full">
                        Tự thiết kế hình in
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <p className="text-muted-foreground">{product.description}</p>

            {/* Size Selection */}
            <div>
              <label className="text-sm font-medium mb-2 block">Kích thước</label>
              <Select value={selectedSize} onValueChange={setSelectedSize}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn kích thước" />
                </SelectTrigger>
                <SelectContent>
                  {product.sizes.map((size) => (
                    <SelectItem key={size} value={size}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Color Selection - Show all colors from product */}
            <div>
              <label className="text-sm font-medium mb-2 block">Màu sắc</label>
              <Select value={selectedColor} onValueChange={setSelectedColor}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn màu sắc" />
                </SelectTrigger>
                <SelectContent>
                  {product.colors.map((color) => (
                    <SelectItem key={color} value={color}>
                      {color}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedColor && hasTemplatesForSelectedColor && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Màu này nhận in theo yêu cầu
                </p>
              )}
            </div>

            {/* Quantity */}
            <div>
              <label className="text-sm font-medium mb-2 block">Số lượng</label>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => {
                    const minQty = selectedVariant && selectedVariant.stock <= 0 ? 0 : 1
                    setQuantity(Math.max(minQty, quantity - 1))
                  }}
                  disabled={quantity <= 0 || (selectedVariant && selectedVariant.stock <= 0 && quantity === 0)}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center">{quantity}</span>
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => {
                    const matchedVariant = product.variants.find(
                      (v) => v.optionValues["SIZE"] === selectedSize && v.optionValues["COLOR"] === selectedColor
                    )
                    const maxQty = matchedVariant?.stock ?? 999 // Default max quantity when no variant is matched
                    if (maxQty > 0) {
                      setQuantity((prev) => Math.min(prev + 1, maxQty))
                    }
                  }}
                  disabled={!selectedVariant || selectedVariant.stock <= 0 || quantity >= (selectedVariant?.stock ?? 999)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {selectedSize && selectedColor && selectedVariant && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {selectedVariant.stock > 0 ? `Còn ${selectedVariant.stock} sản phẩm cho lựa chọn này` : "Hết hàng cho lựa chọn này"}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <LoginRequiredPopover 
                action="thêm sản phẩm vào giỏ hàng"
                onAction={handleAddToCart}
              >
                <Button
                  className="flex-1"
                  disabled={addDisabled}
                >
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  Thêm vào giỏ hàng
                </Button>
              </LoginRequiredPopover>
              <LoginRequiredPopover 
                action="tiến hành thanh toán"
                onAction={handleBuyNow}
              >
                <Button
                  className="flex-1"
                  variant="secondary"
                  disabled={addDisabled}
                >
                  Mua ngay
                </Button>
              </LoginRequiredPopover>
              <Button variant="outline" size="icon" onClick={handleShare}>
                <Share className="h-4 w-4" />
              </Button>
            </div>

            {/* Features */}
            {product.features.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Tính năng sản phẩm</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {product.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-primary rounded-full" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Product Description */}
        <div className="mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Mô tả sản phẩm</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none">
                <p className="text-muted-foreground leading-relaxed">
                  {product.description || "Khám phá sự kết hợp hoàn hảo giữa phong cách và sự thoải mái với bộ sưu tập quần áo cao cấp của chúng tôi. Mỗi sản phẩm đều được chế tác cẩn thận bằng chất liệu chất lượng cao và nguyên tắc thiết kế hiện đại để đảm bảo cả độ bền và sự hấp dẫn thời trang. Dù bạn đang tìm kiếm những món đồ thiết yếu hàng ngày hay những món đồ nổi bật, bộ sưu tập của chúng tôi mang đến những lựa chọn đa dạng cho mọi dịp."}
                </p>
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <h4 className="font-semibold mb-2">Chất liệu & Bảo quản</h4>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>• Sử dụng chất liệu chọn lọc, mang lại cảm giác thoải mái khi sử dụng</li>
                      <li>• Dễ bảo quản</li>
                      <li>• Được xử lý để giữ form và màu sắc bền lâu</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Kích thước & Vừa vặn</h4>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>• Thiết kế theo form chuẩn, phù hợp với nhiều dáng người</li>
                      <li>• Dáng thoải mái, dễ vận động</li>
                      <li>• Hoàn thiện tỉ mỉ, đảm bảo độ bền và tính thẩm mỹ cao</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Customer Feedback */}
        <div className="mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5 text-yellow-500" />
                Đánh giá khách hàng
                {averageRating > 0 && (
                  <span className="text-sm font-normal text-muted-foreground">
                    ({averageRating.toFixed(1)} / 5 - {feedback.length} đánh giá)
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {feedbackLoading ? (
                  <p className="text-center text-muted-foreground">Đang tải đánh giá...</p>
                ) : feedback.length === 0 ? (
                  <p className="text-center text-muted-foreground">Chưa có đánh giá nào cho sản phẩm này.</p>
                ) : (
                  feedback.map((review) => (
                    <div key={review.id} className="border-b border-border pb-4 last:border-b-0">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                            <User className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">
                              {review.createdBy?.name || review.userName || 'Người dùng'}
                            </p>
                            <div className="flex items-center gap-1">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-3 w-3 ${
                                    i < review.rating
                                      ? "text-yellow-500 fill-current"
                                      : "text-gray-300"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {formatTimestamp(review.createdAt)}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {review.feedback}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
