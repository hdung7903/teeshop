"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PRICE_RANGES, SORTS } from "@/lib/product-filters"

type Filters = { q: string; category: string; price: string; sort: string }
type Category = { id: string; name: string; subCategories: Category[] }

const flatten = (nodes: Category[], depth = 0): { id: string; label: string }[] =>
  nodes.flatMap((c) => [{ id: c.id, label: `${"   ".repeat(depth)}${c.name}` }, ...flatten(c.subCategories, depth + 1)])

const selectClass = "h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm sm:w-auto"

export function ProductFilters({ filters, categories }: { filters: Filters; categories: Category[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const apply = (change: Partial<Filters>) => {
    const params = new URLSearchParams(Object.entries({ ...filters, ...change }).filter(([, v]) => v))
    startTransition(() => router.push(`/products${params.size ? `?${params}` : ""}`, { scroll: false }))
  }

  return (
    <div className={`mb-8 flex flex-col gap-3 transition-opacity lg:flex-row lg:items-center ${pending ? "opacity-60" : ""}`}>
      <form
        className="flex flex-1 gap-2" role="search"
        onSubmit={(e) => { e.preventDefault(); apply({ q: String(new FormData(e.currentTarget).get("q")).trim() }) }}
      >
        <Input name="q" type="search" defaultValue={filters.q} maxLength={100} placeholder="Tìm áo thun, quần jeans..." aria-label="Tìm sản phẩm" />
        <Button type="submit" size="icon" variant="outline" aria-label="Tìm"><Search className="h-4 w-4" /></Button>
      </form>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <select aria-label="Danh mục" className={selectClass} value={filters.category} onChange={(e) => apply({ category: e.target.value })}>
          <option value="">Mọi danh mục</option>
          {flatten(categories).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <select aria-label="Mức giá" className={selectClass} value={filters.price} onChange={(e) => apply({ price: e.target.value })}>
          <option value="">Mọi mức giá</option>
          {PRICE_RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <select aria-label="Sắp xếp" className={selectClass} value={filters.sort || SORTS[0].value} onChange={(e) => apply({ sort: e.target.value === SORTS[0].value ? "" : e.target.value })}>
          {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        {(filters.q || filters.category || filters.price) && (
          <Button variant="ghost" size="sm" onClick={() => apply({ q: "", category: "", price: "" })}>Xoá bộ lọc</Button>
        )}
      </div>
    </div>
  )
}
