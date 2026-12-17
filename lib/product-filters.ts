export const PRICE_RANGES: { value: string; label: string; min?: number; max?: number }[] = [
  { value: "duoi-200", label: "Dưới 200.000₫", max: 200_000 },
  { value: "200-400", label: "200.000₫ - 400.000₫", min: 200_000, max: 400_000 },
  { value: "400-600", label: "400.000₫ - 600.000₫", min: 400_000, max: 600_000 },
  { value: "tren-600", label: "Trên 600.000₫", min: 600_000 },
]

export const SORTS = [
  { value: "moi-nhat", label: "Mới nhất", by: "CREATED_ON", desc: true },
  { value: "gia-tang", label: "Giá thấp đến cao", by: "PRICE", desc: false },
  { value: "gia-giam", label: "Giá cao đến thấp", by: "PRICE", desc: true },
  { value: "ten", label: "Tên A-Z", by: "NAME", desc: false },
]
