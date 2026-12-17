import { api, apiOrThrow } from "@/lib/api"
import type { AddCartItemRequest, CartItemResponse } from "@/types/cart"

export const getCartItems = () => api<CartItemResponse[]>("cart")
/** Trả về id của dòng trong giỏ. */
export const addItem = (body: AddCartItemRequest) => apiOrThrow<string>("cart", { method: "POST", body })
export const updateQuantity = (cartItemId: string, quantity: number) => apiOrThrow<string>("cart", { method: "PATCH", body: { cartItemId, quantity } })
export const deleteItems = (cartItemIds: string[]) => apiOrThrow<boolean>("cart", { method: "DELETE", body: { cartItemIds } })
