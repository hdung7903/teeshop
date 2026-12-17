import assert from "node:assert/strict"
import { test } from "node:test"
import { discountLines } from "../server/pricing"

const lines = [
  { productId: "a", unitPrice: 100_000, quantity: 1 },
  { productId: "b", unitPrice: 33_000, quantity: 2 },
  { productId: "c", unitPrice: 50_000, quantity: 1 },
]
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

test("không có voucher thì không giảm", () => {
  assert.deepEqual(discountLines(lines, null), [0, 0, 0])
})

test("voucher phần trăm chỉ giảm sản phẩm được áp dụng", () => {
  assert.deepEqual(discountLines(lines, { discountType: "PERCENT", discountValue: 10, productIds: ["b"] }), [0, 6_600, 0])
})

test("voucher tiền mặt chia hết, không lệch đồng nào", () => {
  const discounts = discountLines(lines, { discountType: "FIXED_AMOUNT", discountValue: 50_000, productIds: [] })
  assert.equal(sum(discounts), 50_000)
})

test("không giảm quá giá trị đơn", () => {
  assert.equal(sum(discountLines(lines, { discountType: "FIXED_AMOUNT", discountValue: 9_000_000, productIds: ["c"] })), 50_000)
  assert.equal(sum(discountLines(lines, { discountType: "PERCENT", discountValue: 250, productIds: [] })), 216_000)
})
