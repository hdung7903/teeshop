"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { Category } from "@/types/category"

/** Trải cây danh mục thành danh sách phẳng kèm độ sâu để thụt lề. `skipId` bỏ một nhánh. */
export const flattenCategories = (nodes: Category[], skipId?: string, depth = 0): { category: Category; depth: number }[] =>
  nodes.filter((c) => c.id !== skipId)
    .flatMap((category) => [{ category, depth }, ...flattenCategories(category.subCategories ?? [], skipId, depth + 1)])

const ROOT = "root" // Select không nhận giá trị rỗng

type Props = {
  id?: string
  categories: Category[]
  value: string
  onChange: (id: string) => void
  /** Có nhãn này thì được chọn "không có danh mục" (giá trị rỗng). */
  emptyLabel?: string
  skipId?: string
}

export function CategorySelect({ id, categories, value, onChange, emptyLabel, skipId }: Props) {
  const options = flattenCategories(categories, skipId)
  return (
    // Đổi key khi danh sách về để Select hiện đúng tên của giá trị có sẵn.
    <Select key={options.length} value={value || (emptyLabel ? ROOT : "")} onValueChange={(v) => onChange(v === ROOT ? "" : v)}>
      <SelectTrigger id={id} className="w-full"><SelectValue placeholder="Chọn danh mục" /></SelectTrigger>
      <SelectContent>
        {emptyLabel && <SelectItem value={ROOT}>{emptyLabel}</SelectItem>}
        {options.map(({ category, depth }) => (
          <SelectItem key={category.id} value={category.id} style={{ paddingLeft: 8 + depth * 20 }}>{category.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
