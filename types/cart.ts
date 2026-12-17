export interface AddCartItemRequest {
  productVariantId: string
  productDesignId: string | null
  quantity: number
}

export interface CartItemResponse {
  cartId: string
  productId: string
  productName: string
  productImageUrl: string
  productVariantId: string
  productVariantSku: string
  unitPrice: number
  stock: number
  quantity: number
  totalPrice: number
  productDesignId: string | null
  variantOptions: { optionName: string; optionValue: string }[]
  createdAt: string
}
