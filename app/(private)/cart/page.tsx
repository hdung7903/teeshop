"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import { Minus, Plus, Trash2, ShoppingBag, Loader2, Eye } from "lucide-react"
import Link from "next/link"
import { useMemo, useEffect, useState, useCallback, useRef } from "react"
import { useAppDispatch, useAppSelector } from "@/redux/hooks"
import type { RootState } from "@/redux"
import { fetchCartItems, deleteItemsAsync, updateItemQuantityAsync, updateItemQuantity } from "@/redux/cartSlice"
import { formatCurrency } from "../../../utils/format"
import { LoginRequiredPopover } from "@/components/ui/login-required-popover"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

export default function CartPage() {
  const dispatch = useAppDispatch()
  const router = useRouter()
  const { items: cartItems, loading, error } = useAppSelector((s: RootState) => s.cart)
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())
  const updateTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  // Fetch cart items on component mount
  useEffect(() => {
    dispatch(fetchCartItems())
  }, [dispatch])

  // Sản phẩm mới thấy lần đầu được chọn sẵn; món khách đã bỏ chọn thì giữ nguyên.
  const seenItems = useRef(new Set<string>())
  useEffect(() => {
    const fresh = cartItems.filter((i) => !seenItems.current.has(i.id) && i.stock > 0 && i.quantity > 0).map((i) => i.id)
    cartItems.forEach((i) => seenItems.current.add(i.id))
    setSelectedItems((prev) => new Set([...prev, ...fresh].filter((id) => cartItems.some((i) => i.id === id))))
  }, [cartItems])

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      // Only select items with stock > 0 and quantity > 0
      const validItems = cartItems
        .filter(item => item.stock > 0 && item.quantity > 0)
        .map(item => item.id)
      setSelectedItems(new Set(validItems))
    } else {
      setSelectedItems(new Set())
    }
  }

  const handleSelectItem = (itemId: string, checked: boolean) => {
    // Check if item has valid stock before allowing selection
    const item = cartItems.find(i => i.id === itemId)
    if (checked && item && (item.stock === 0 || item.quantity === 0)) {
      toast.warning('Không thể chọn sản phẩm hết hàng')
      return
    }
    
    const newSelected = new Set(selectedItems)
    if (checked) {
      newSelected.add(itemId)
    } else {
      newSelected.delete(itemId)
    }
    setSelectedItems(newSelected)
  }

  // Only consider items with stock > 0 for "select all" logic
  const validItemsCount = cartItems.filter(item => item.stock > 0 && item.quantity > 0).length
  const isAllSelected = validItemsCount > 0 && selectedItems.size === validItemsCount

  const handleRemoveItem = (cartItemId: string) => {
    dispatch(deleteItemsAsync([cartItemId]))
    // Remove from selected items if it was selected
    const newSelected = new Set(selectedItems)
    newSelected.delete(cartItemId)
    setSelectedItems(newSelected)
  }

  const handleUpdateQuantity = useCallback((cartItemId: string, newQuantity: number) => {
    if (newQuantity < 1) return
    
    // Find the item to get productVariantId and productDesignId
    const item = cartItems.find(item => item.id === cartItemId)
    if (!item) return
    
    // Validate stock limits before attempting update
    if (newQuantity > item.stock) {
      // Don't update if trying to exceed stock
      toast.error(`Chỉ còn ${item.stock} sản phẩm có sẵn!`)
      return
    }
    
    // Clear any pending timeout
    clearTimeout(updateTimers.current.get(cartItemId))
    
    // Optimistic update for immediate UI feedback
    dispatch(updateItemQuantity({ cartItemId, quantity: newQuantity }))
    
    // Debounced server update to prevent rapid API calls
    updateTimers.current.set(cartItemId, setTimeout(async () => {
      const result = await dispatch(updateItemQuantityAsync({ cartItemId, quantity: newQuantity }))
      if (updateItemQuantityAsync.rejected.match(result)) toast.error(result.error.message ?? "Không thể cập nhật số lượng")
    }, 500))
  }, [cartItems, dispatch])

  const subtotal = useMemo(() => {
    return cartItems
      .filter(item => selectedItems.has(item.id))
      .reduce((sum: number, item) => sum + item.price * item.quantity, 0)
  }, [cartItems, selectedItems])
  
  const total = subtotal

  const selectedItemsCount = selectedItems.size
  
  // Calculate total quantity of all items in cart
  const totalQuantity = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + item.quantity, 0)
  }, [cartItems])
  
  // Calculate total quantity of selected items
  const selectedQuantity = useMemo(() => {
    return cartItems
      .filter(item => selectedItems.has(item.id))
      .reduce((sum, item) => sum + item.quantity, 0)
  }, [cartItems, selectedItems])

  const handleCheckout = () => {
    if (selectedItems.size === 0) return
    
    // Filter out items with stock = 0 or quantity = 0
    const validSelectedItems = Array.from(selectedItems).filter(itemId => {
      const item = cartItems.find(i => i.id === itemId)
      return item && item.stock > 0 && item.quantity > 0
    })
    
    if (validSelectedItems.length === 0) {
      toast.error('Không có sản phẩm hợp lệ để thanh toán. Vui lòng kiểm tra lại giỏ hàng.')
      return
    }
    
    // Show warning if some items were filtered out
    if (validSelectedItems.length < selectedItems.size) {
      toast.warning('Một số sản phẩm hết hàng đã được loại bỏ khỏi đơn hàng.')
    }
    
    // Convert valid selected item IDs to query params
    const selectedIds = validSelectedItems.join(',')
    router.push(`/checkout?items=${selectedIds}`)
  } 

  return (
    <div className="bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">Giỏ hàng</h1>
            <p className="text-muted-foreground">
              {totalQuantity} sản phẩm trong giỏ hàng của bạn
              {cartItems.length > 1 && (
                <span className="text-xs text-muted-foreground/70 ml-1">
                  ({cartItems.length} loại sản phẩm)
                </span>
              )}
            </p>
          </div>

          {loading && cartItems.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <Loader2 className="h-16 w-16 mx-auto text-muted-foreground mb-4 animate-spin" />
                <h2 className="text-xl font-semibold mb-2">Đang tải giỏ hàng...</h2>
              </CardContent>
            </Card>
          ) : error && cartItems.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h2 className="text-xl font-semibold mb-2">Lỗi tải giỏ hàng</h2>
                <p className="text-muted-foreground mb-4">{error}</p>
                <Button onClick={() => dispatch(fetchCartItems())}>
                  Thử lại
                </Button>
              </CardContent>
            </Card>
          ) : cartItems.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h2 className="text-xl font-semibold mb-2">Giỏ hàng của bạn đang trống</h2>
                <p className="text-muted-foreground mb-4">Thêm một số sản phẩm để bắt đầu</p>
                <Link href="/products">
                  <Button>Tiếp tục mua sắm</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Cart Items */}
              <div className="lg:col-span-2 space-y-4">
                {/* Select All Card */}
                <Card className="bg-muted/50 py-0">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        id="select-all"
                        checked={isAllSelected}
                        onCheckedChange={handleSelectAll}
                      />
                      <label
                        htmlFor="select-all"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                      >
                        Chọn tất cả ({totalQuantity} sản phẩm)
                      </label>
                      {selectedItemsCount > 0 && selectedItemsCount < cartItems.length && (
                        <span className="text-xs text-muted-foreground ml-auto">
                          Đã chọn {selectedQuantity}/{totalQuantity}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {cartItems.map((item) => {
                  const isOutOfStock = item.stock === 0 || item.quantity === 0
                  return (
                  <Card 
                    key={item.id} 
                    className={`py-0 ${selectedItems.has(item.id) ? 'border-primary' : ''} ${isOutOfStock ? 'opacity-60' : ''}`}
                  >
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex gap-3 sm:gap-4">
                        <Checkbox
                          id={`item-${item.id}`}
                          checked={selectedItems.has(item.id)}
                          onCheckedChange={(checked) => handleSelectItem(item.id, checked as boolean)}
                          className="mt-1"
                          disabled={isOutOfStock}
                        />
                        <img
                          src={item.image || "/placeholder.svg"}
                          alt={item.name}
                          className="h-20 w-20 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-semibold text-lg">{item.name}</h3>
                            {item.productDesignId && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 gap-1"
                                onClick={() => router.push(`/account/designs/${item.productDesignId}`)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span className="text-xs">Xem thiết kế</span>
                              </Button>
                            )}
                          </div>
                          <p className="text-muted-foreground text-sm">
                            Kích thước: {item.size} • Màu sắc: {item.color}
                          </p>
                          {isOutOfStock ? (
                            <p className="text-xs text-red-500 font-semibold mt-1">
                              Sản phẩm này đã hết hàng
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground mt-1">
                              Còn lại: {item.stock} sản phẩm
                            </p>
                          )}
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                aria-label="Bớt một"
                                disabled={loading || item.quantity <= 1}
                                onClick={()=>handleUpdateQuantity(item.id, item.quantity - 1)}
                              >
                                <Minus className="h-4 w-4" />
                              </Button>
                              <span className="w-8 text-center font-medium">{item.quantity}</span>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                aria-label="Thêm một"
                                disabled={loading || item.quantity >= item.stock}
                                onClick={()=>handleUpdateQuantity(item.id, item.quantity + 1)}
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="flex items-center gap-2 sm:gap-4">
                              <span className="text-lg font-bold text-primary">
                                {formatCurrency(item.price * item.quantity, 'VND', 'vi-VN')}
                              </span>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                aria-label={`Xoá ${item.name} khỏi giỏ`}
                                onClick={() => handleRemoveItem(item.id)}
                                disabled={loading}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  )
                })}
              </div>

              {/* Order Summary */}
              <div>
                <Card className="sticky top-4">
                  <CardHeader>
                    <CardTitle>Tóm tắt đơn hàng</CardTitle>
                    <p className="text-sm text-muted-foreground mt-2">
                      {selectedItemsCount > 0 ? (
                        <span className="text-green-600 font-medium">
                          {selectedQuantity} sản phẩm đã chọn
                        </span>
                      ) : (
                        <span className="text-orange-600">
                          Chưa chọn sản phẩm nào
                        </span>
                      )}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between">
                      <span>Tạm tính ({selectedQuantity} sản phẩm)</span>
                      <span>{formatCurrency(subtotal, 'VND', 'vi-VN')}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Tổng cộng</span>
                      <span className="text-primary">{formatCurrency(total, 'VND', 'vi-VN')}</span>
                    </div>
                    <p className="text-xs text-muted-foreground text-center">
                      Miễn phí vận chuyển toàn quốc
                    </p>
                    <LoginRequiredPopover action="tiến hành thanh toán">
                      <Button 
                        className="w-full" 
                        onClick={handleCheckout}
                        disabled={selectedItemsCount === 0}
                      >
                        {selectedItemsCount === 0 
                          ? 'Vui lòng chọn sản phẩm' 
                          : `Thanh toán (${selectedQuantity})`
                        }
                      </Button>
                    </LoginRequiredPopover>
                    {selectedItemsCount === 0 && (
                      <p className="text-xs text-orange-600 text-center">
                        Vui lòng chọn ít nhất một sản phẩm để thanh toán
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
