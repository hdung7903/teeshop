"use client"

import { useEffect } from "react"
import { Provider } from "react-redux"
import { store } from "@/redux"
import { fetchUserProfile } from "@/redux/authSlice"
import { clearCart, fetchCartItems } from "@/redux/cartSlice"

const initialState = store.getState()

export function ReduxProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Giỏ hàng đi theo người dùng: tải khi đăng nhập, xoá khi đăng xuất.
    let userId: string | undefined
    const unsubscribe = store.subscribe(() => {
      const next = store.getState().auth.user?.id
      if (next === userId) return
      userId = next
      store.dispatch(next ? fetchCartItems() : clearCart())
    })
    store.dispatch(fetchUserProfile())
    return unsubscribe
  }, [])

  // serverState: lúc hydrate dùng đúng state mà máy chủ đã render, dù hồ sơ người dùng về sớm hơn.
  return <Provider store={store} serverState={initialState}>{children}</Provider>
}
