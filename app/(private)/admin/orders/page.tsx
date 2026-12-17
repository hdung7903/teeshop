"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { AdminPage, Pager } from "@/components/admin/admin-page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { errorText } from "@/lib/api"
import {
  getOrderStatusColor, getOrderStatusLabel, getPaymentStatusColor, getPaymentStatusLabel, ORDER_STATUS_NAMES, PAYMENT_STATUS_NAMES,
} from "@/lib/order-status-utils"
import { adminGetAllOrders } from "@/services/orderServices"
import type { OrderResponse } from "@/types/order"
import type { PagedResult } from "@/types/product"
import { formatDate, formatVND } from "@/utils/format"

export default function OrdersPage() {
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState({ pageNumber: 1, pageSize: 10, status: "", paymentStatus: "", customerName: "" })
  const [data, setData] = useState<PagedResult<OrderResponse> | null>(null)
  const [error, setError] = useState("")

  // Chờ người dùng gõ xong mới tìm.
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((f) => (f.customerName === search.trim() ? f : { ...f, customerName: search.trim(), pageNumber: 1 }))
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let active = true
    adminGetAllOrders(filters).then((res) => {
      if (!active) return
      setData(res.data ?? null)
      setError(res.success ? "" : errorText(res))
    })
    return () => { active = false }
  }, [filters])

  const pick = (key: "status" | "paymentStatus") => (value: string) =>
    setFilters((f) => ({ ...f, [key]: value === "all" ? "" : value, pageNumber: 1 }))

  return (
    <AdminPage title="Đơn hàng">
      <div className="flex flex-wrap gap-2">
        <Input
          placeholder="Tên khách hoặc mã đơn"
          aria-label="Tìm đơn hàng"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-64"
        />
        <Select value={filters.status || "all"} onValueChange={pick("status")}>
          <SelectTrigger className="w-[190px]" aria-label="Trạng thái đơn"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            {ORDER_STATUS_NAMES.map((s) => <SelectItem key={s} value={s}>{getOrderStatusLabel(s)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filters.paymentStatus || "all"} onValueChange={pick("paymentStatus")}>
          <SelectTrigger className="w-[190px]" aria-label="Trạng thái thanh toán"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả thanh toán</SelectItem>
            {PAYMENT_STATUS_NAMES.map((s) => <SelectItem key={s} value={s}>{getPaymentStatusLabel(s)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border bg-background">
        {error ? (
          <p className="p-8 text-center text-destructive">{error}</p>
        ) : !data ? (
          <div className="flex justify-center p-8"><Spinner className="h-8 w-8" /></div>
        ) : data.items.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">Không có đơn hàng nào phù hợp.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã đơn</TableHead>
                <TableHead>Khách hàng</TableHead>
                <TableHead>Ngày đặt</TableHead>
                <TableHead>Tổng tiền</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Thanh toán</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((order) => (
                <TableRow key={order.orderId}>
                  <TableCell className="font-mono text-sm">{order.paymentCode}</TableCell>
                  <TableCell>
                    <div className="font-medium">{order.recipientName}</div>
                    <div className="text-sm text-muted-foreground">{order.recipientPhone}</div>
                  </TableCell>
                  <TableCell>{formatDate(order.orderDate, "custom")}</TableCell>
                  <TableCell>{formatVND(order.totalAmount)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={getOrderStatusColor(order.status)}>{getOrderStatusLabel(order.status)}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={getPaymentStatusColor(order.paymentStatus)}>{getPaymentStatusLabel(order.paymentStatus)}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" asChild><Link href={`/admin/orders/${order.orderId}`}>Xử lý</Link></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
      {data && (
        <Pager
          page={filters.pageNumber}
          totalPages={data.totalPages}
          total={data.totalCount}
          unit="đơn hàng"
          onChange={(pageNumber) => setFilters((f) => ({ ...f, pageNumber }))}
        />
      )}
    </AdminPage>
  )
}
