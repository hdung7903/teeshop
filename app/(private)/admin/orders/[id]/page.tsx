"use client"

import { use, useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { AdminPage } from "@/components/admin/admin-page"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { errorText } from "@/lib/api"
import {
  getNextPaymentStatus, getNextStatuses, getOrderStatusColor, getOrderStatusLabel, getPaymentStatusColor, getPaymentStatusLabel,
} from "@/lib/order-status-utils"
import { adminGetOrderById, adminUpdateOrderStatus, adminUpdatePaymentStatus } from "@/services/orderServices"
import { OrderStatus, PaymentStatus, type OrderResponse } from "@/types/order"
import { formatDate, formatVND } from "@/utils/format"

type NextStatus = ReturnType<typeof getNextStatuses>[number]

const ACTION_LABELS: Partial<Record<NextStatus, string>> = {
  ACCEPTED: "Xác nhận đơn",
  PROCESSING: "Bắt đầu chuẩn bị hàng",
  SHIPPED: "Giao cho vận chuyển",
  CONFIRM_RECEIVED: "Khách đã nhận hàng",
  REJECTED: "Từ chối đơn",
  RETURNED: "Khách trả hàng",
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <div>{children}</div>
    </div>
  )
}

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [order, setOrder] = useState<OrderResponse | null>(null)
  const [error, setError] = useState("")
  const [target, setTarget] = useState<NextStatus | null>(null)
  const [restock, setRestock] = useState(true)
  const [notes, setNotes] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    adminGetOrderById(id).then((res) => {
      if (!active) return
      setOrder(res.data ?? null)
      setError(res.success ? "" : errorText(res))
    })
    return () => { active = false }
  }, [id])

  const save = async (request: ReturnType<typeof adminUpdateOrderStatus>) => {
    setSaving(true)
    const res = await request
    setSaving(false)
    setTarget(null)
    if (!res.success || !res.data) {
      toast.error(errorText(res))
      return
    }
    setOrder(res.data)
    setNotes("")
    toast.success("Đã cập nhật đơn hàng")
  }

  const parents = [{ label: "Đơn hàng", href: "/admin/orders" }]
  if (!order) {
    return (
      <AdminPage title="Chi tiết đơn hàng" parents={parents}>
        {error
          ? <p className="p-8 text-center text-destructive">{error}</p>
          : <div className="flex justify-center p-8"><Spinner className="h-8 w-8" /></div>}
      </AdminPage>
    )
  }

  const nextPayment = getNextPaymentStatus(order.paymentStatus)
  const stops = target === "REJECTED" || target === "RETURNED"

  return (
    <AdminPage
      title={`Đơn ${order.paymentCode}`}
      description={`Đặt lúc ${formatDate(order.orderDate, "custom")} bởi ${order.createdBy.name}`}
      parents={parents}
      actions={<Button variant="outline" asChild><Link href="/admin/orders">Quay lại</Link></Button>}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Xử lý đơn</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Info label="Trạng thái">
                <Badge variant="outline" className={getOrderStatusColor(order.status)}>{getOrderStatusLabel(order.status)}</Badge>
              </Info>
              <Info label="Thanh toán">
                <Badge variant="outline" className={getPaymentStatusColor(order.paymentStatus)}>{getPaymentStatusLabel(order.paymentStatus)}</Badge>
              </Info>
            </div>
            <Separator />
            <div className="flex flex-wrap gap-2">
              {getNextStatuses(order.status).map((status) => (
                <Button
                  key={status}
                  variant={status === "REJECTED" || status === "RETURNED" ? "destructive" : "default"}
                  disabled={saving || (status === "ACCEPTED" && order.paymentStatus === "ONLINE_PAYMENT_AWAITING")}
                  onClick={() => setTarget(status)}
                >
                  {ACTION_LABELS[status]}
                </Button>
              ))}
              {nextPayment && (
                <Button
                  variant="outline"
                  disabled={saving}
                  onClick={() => save(adminUpdatePaymentStatus(id, { paymentStatus: PaymentStatus[nextPayment] }))}
                >
                  Chuyển sang “{getPaymentStatusLabel(nextPayment)}”
                </Button>
              )}
            </div>
            {order.paymentStatus === "ONLINE_PAYMENT_AWAITING" && (
              <p className="text-sm text-muted-foreground">Đơn chuyển khoản chỉ xác nhận được sau khi khách thanh toán.</p>
            )}
            {getNextStatuses(order.status).length === 0 && <p className="text-sm text-muted-foreground">Đơn đã kết thúc.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Giao hàng</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Info label="Người nhận">{order.recipientName}</Info>
            <Info label="Số điện thoại">{order.recipientPhone}</Info>
            <div className="col-span-2"><Info label="Địa chỉ">{order.recipientAddress}</Info></div>
            {order.userFeedback && (
              <div className="col-span-2"><Info label={`Đánh giá của khách (${order.rating}/5)`}>{order.userFeedback}</Info></div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Sản phẩm</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>Đơn giá</TableHead>
                <TableHead>Số lượng</TableHead>
                <TableHead>Giảm giá</TableHead>
                <TableHead className="text-right">Thành tiền</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img src={item.imageUrl || "/placeholder.svg"} alt="" className="h-12 w-12 rounded-md object-cover" />
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-muted-foreground">SKU: {item.variantSku}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{formatVND(item.unitPrice)}</TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>{item.discountAmount > 0 ? `-${formatVND(item.discountAmount)} (${item.voucherCode})` : "Không"}</TableCell>
                  <TableCell className="text-right font-medium">{formatVND(item.totalAmount)}</TableCell>
                  <TableCell className="text-right">
                    {item.productDesignId && (
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/admin/orders/${order.orderId}/design/${item.productDesignId}`}>Xem file in</Link>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <dl className="ml-auto mt-4 w-full max-w-xs space-y-1 text-sm">
            <div className="flex justify-between"><dt>Tạm tính</dt><dd>{formatVND(order.subTotal)}</dd></div>
            <div className="flex justify-between"><dt>Giảm giá</dt><dd>-{formatVND(order.discountAmount)}</dd></div>
            <div className="flex justify-between text-base font-semibold"><dt>Tổng cộng</dt><dd>{formatVND(order.totalAmount)}</dd></div>
          </dl>
        </CardContent>
      </Card>

      <AlertDialog open={!!target} onOpenChange={(open) => !open && setTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{target && ACTION_LABELS[target]}?</AlertDialogTitle>
            <AlertDialogDescription>
              Đơn sẽ chuyển sang “{target && getOrderStatusLabel(target)}” và không quay lại bước trước được.
              {stops && order.paymentStatus === "ONLINE_PAYMENT_PAID" && " Khách đã chuyển khoản nên đơn sẽ cần hoàn tiền."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {stops && (
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <Checkbox checked={restock} onCheckedChange={(v) => setRestock(v === true)} /> Cộng hàng lại vào kho
              </Label>
              <Textarea
                placeholder="Ghi chú nội bộ (không bắt buộc)"
                value={notes}
                maxLength={1000}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Đóng</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => target && save(adminUpdateOrderStatus(id, {
                status: OrderStatus[target],
                restock: stops ? restock : undefined,
                notes: (stops && notes.trim()) || undefined,
              }))}
            >
              Đồng ý
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminPage>
  )
}
