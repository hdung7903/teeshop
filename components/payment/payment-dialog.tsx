"use client"

import { useEffect, useRef, useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { errorText } from "@/lib/api"
import { cancelOrder, getOrderById, simulatePayment } from "@/services/orderServices"
import type { OrderResponse } from "@/types/order"
import { formatCurrency } from "@/utils/format"

const clock = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000))
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`
}

interface Props {
  order: OrderResponse & { payment: NonNullable<OrderResponse["payment"]> }
  /** Người dùng đóng hộp thoại, đơn vẫn chờ thanh toán. */
  onClose: () => void
  /** Đơn không còn chờ thanh toán nữa: đã trả tiền, đã huỷ hoặc hết hạn. */
  onSettled: () => void
}

export function PaymentDialog({ order, onClose, onSettled }: Props) {
  const { orderId, payment } = order
  const [remaining, setRemaining] = useState(() => +new Date(payment.expiresAt) - Date.now())
  const [busy, setBusy] = useState(false)
  const settled = useRef(false)

  const settle = (next: OrderResponse) => {
    if (settled.current || next.payment) return
    settled.current = true
    if (next.paymentStatus === "ONLINE_PAYMENT_PAID") toast.success("Đã nhận thanh toán. Cảm ơn bạn!")
    else if (next.status === "CANCELLED") toast.success("Đã huỷ đơn hàng")
    else toast.error("Đơn hàng đã hết hạn thanh toán")
    onSettled()
  }

  useEffect(() => {
    const tick = setInterval(() => setRemaining(+new Date(payment.expiresAt) - Date.now()), 1000)
    // Ngân hàng báo về server qua webhook, nên ở đây chỉ cần hỏi server xem đơn đã được trả tiền chưa.
    const poll = setInterval(async () => {
      const res = await getOrderById(orderId)
      if (res.data) settle(res.data)
    }, 3000)
    return () => {
      clearInterval(tick)
      clearInterval(poll)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId])

  const run = async (action: (id: string) => ReturnType<typeof cancelOrder>) => {
    setBusy(true)
    const res = await action(orderId)
    setBusy(false)
    if (res.success && res.data) settle(res.data)
    else toast.error(errorText(res))
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Thanh toán chuyển khoản</DialogTitle>
          <DialogDescription>Đơn hàng được giữ trong {clock(remaining)}, sau đó sẽ tự huỷ.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4">
          {payment.qrUrl && (
            <img src={payment.qrUrl} alt="Mã QR chuyển khoản" className="w-64 rounded-md border bg-white object-contain" />
          )}
          <dl className="grid w-full grid-cols-2 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Số tiền</dt>
            <dd className="text-right font-semibold">{formatCurrency(payment.amount, "VND", "vi-VN")}</dd>
            <dt className="text-muted-foreground">Nội dung chuyển khoản</dt>
            <dd className="text-right font-mono font-semibold">{payment.code}</dd>
          </dl>
          {payment.simulated ? (
            <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
              Bản demo chưa nối tài khoản ngân hàng thật. Bấm nút bên dưới để giả lập khách đã chuyển khoản.
            </p>
          ) : (
            <p className="text-center text-sm text-muted-foreground">
              Giữ nguyên nội dung chuyển khoản. Đơn hàng sẽ tự cập nhật sau khi nhận được tiền.
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="destructive" disabled={busy} onClick={() => run(cancelOrder)}>
            Huỷ đơn hàng
          </Button>
          {payment.simulated && (
            <Button disabled={busy} onClick={() => run(simulatePayment)}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Giả lập đã chuyển khoản
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
