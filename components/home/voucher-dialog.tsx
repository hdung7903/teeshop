"use client"

import { useEffect, useState } from "react"
import { Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { searchVouchers } from "@/services/voucherService"
import { formatVND } from "@/utils/format"

const HIDE_KEY = "voucher-dialog-hidden-until"
const SHOW_AFTER_MS = 3000
const HIDE_FOR_MS = 60 * 60 * 1000
const MAX_VOUCHERS = 3

type Offer = { id: string; code: string; description: string; discount: string; endDate: string }

const hiddenNow = () => {
  try {
    return Number(localStorage.getItem(HIDE_KEY) ?? 0) > Date.now()
  } catch {
    return false
  }
}

export function VoucherDialog() {
  const [offers, setOffers] = useState<Offer[]>([])
  const [open, setOpen] = useState(false)
  const [hideForAnHour, setHideForAnHour] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    if (hiddenNow()) return
    let timer: ReturnType<typeof setTimeout> | undefined
    searchVouchers({ IsActive: true, PageNumber: 1, PageSize: 20 }).then((res) => {
      const now = Date.now()
      const usable = (res.data?.items ?? [])
        .filter((v) => new Date(v.startDate).getTime() <= now && new Date(v.endDate).getTime() >= now)
        .slice(0, MAX_VOUCHERS)
        .map((v) => ({
          id: v.id,
          code: v.code,
          description: v.description || v.code,
          discount: v.discountType === "PERCENT" ? `Giảm ${v.discountValue}%` : `Giảm ${formatVND(v.discountValue ?? 0)}`,
          endDate: v.endDate,
        }))
      if (usable.length === 0) return
      setOffers(usable)
      timer = setTimeout(() => setOpen(true), SHOW_AFTER_MS)
    }).catch(() => {})
    return () => clearTimeout(timer)
  }, [])

  const onOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next && hideForAnHour) {
      try {
        localStorage.setItem(HIDE_KEY, String(Date.now() + HIDE_FOR_MS))
      } catch {}
    }
  }

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(code)
      setTimeout(() => setCopied(null), 2000)
    } catch {}
  }

  if (offers.length === 0) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mã giảm giá</DialogTitle>
          <DialogDescription>Nhập mã ở bước thanh toán để được giảm.</DialogDescription>
        </DialogHeader>

        <ul className="divide-y rounded-lg border">
          {offers.map((offer) => (
            <li key={offer.id} className="flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="font-medium">{offer.discount}</p>
                <p className="truncate text-sm text-muted-foreground">{offer.description}</p>
                <p className="text-xs text-muted-foreground">Hết hạn {new Date(offer.endDate).toLocaleDateString("vi-VN")}</p>
              </div>
              <Button variant="outline" size="sm" className="shrink-0 font-mono" onClick={() => copy(offer.code)}>
                {copied === offer.code ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied === offer.code ? "Đã chép" : offer.code}
              </Button>
            </li>
          ))}
        </ul>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <Checkbox checked={hideForAnHour} onCheckedChange={(v) => setHideForAnHour(v === true)} />
          Không hiện lại trong 1 giờ
        </label>
      </DialogContent>
    </Dialog>
  )
}
