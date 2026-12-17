export type PriceLine = { productId: string; unitPrice: number; quantity: number }
export type VoucherRule = {
  discountType: "PERCENT" | "FIXED_AMOUNT"
  discountValue: number
  productIds: string[] // rỗng = mọi sản phẩm
}

/**
 * Trả về số tiền giảm của từng dòng (VND, số nguyên).
 * Voucher tiền mặt được chia theo tỉ lệ giá trị từng dòng; dòng cuối nhận phần lẻ
 * để tổng luôn khớp đúng số tiền giảm.
 */
export function discountLines(lines: PriceLine[], voucher: VoucherRule | null): number[] {
  const totals = lines.map((l) => l.unitPrice * l.quantity)
  if (!voucher) return totals.map(() => 0)

  const eligible = lines.map((l) => voucher.productIds.length === 0 || voucher.productIds.includes(l.productId))
  if (voucher.discountType === "PERCENT") {
    const percent = Math.min(voucher.discountValue, 100)
    return totals.map((total, i) => (eligible[i] ? Math.floor((total * percent) / 100) : 0))
  }

  const eligibleTotal = totals.reduce((sum, total, i) => sum + (eligible[i] ? total : 0), 0)
  const budget = Math.min(voucher.discountValue, eligibleTotal)
  const last = eligible.lastIndexOf(true)
  let given = 0
  return totals.map((total, i) => {
    if (!eligible[i] || eligibleTotal === 0) return 0
    const share = i === last ? budget - given : Math.floor((budget * total) / eligibleTotal)
    given += share
    return share
  })
}

/** Bỏ dấu tiếng Việt để tìm kiếm. */
export function toSearchText(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().trim()
}
