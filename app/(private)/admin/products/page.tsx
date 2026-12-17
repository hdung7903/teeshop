"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Palette, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { AdminPage, Pager } from "@/components/admin/admin-page"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { errorText } from "@/lib/api"
import { deleteProductById, searchProducts } from "@/services/productService"
import { getTemplatesByProduct } from "@/services/templateServices"
import type { ProductSummaryItem } from "@/types/product"
import { formatVND } from "@/utils/format"

type Data = { items: ProductSummaryItem[]; total: number; totalPages: number; templateIds: Record<string, string | undefined> }

export default function ProductsPage() {
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [data, setData] = useState<Data | null>(null)
  const [deleting, setDeleting] = useState<ProductSummaryItem | null>(null)

  const load = useCallback(async (): Promise<Data> => {
    const res = await searchProducts({ SearchTerm: query.trim() || undefined, SortBy: "CREATED_ON", SortDescending: true, PageNumber: page, PageSize: 10 })
    if (!res.success) toast.error(errorText(res))
    const items = res.data?.items ?? []
    const templates = await Promise.all(items.map((p) => getTemplatesByProduct(p.productId)))
    return {
      items, total: res.data?.totalCount ?? 0, totalPages: res.data?.totalPages ?? 1,
      templateIds: Object.fromEntries(items.map((p, i) => [p.productId, templates[i].data?.[0]?.id])),
    }
  }, [query, page])

  // Đợi ngừng gõ rồi mới tìm, và bỏ kết quả cũ về muộn.
  useEffect(() => {
    let active = true
    const timer = setTimeout(() => load().then((next) => active && setData(next)), 250)
    return () => { active = false; clearTimeout(timer) }
  }, [load, reload])

  const remove = async (product: ProductSummaryItem) => {
    const res = await deleteProductById(product.productId)
    if (!res.success) return toast.error(errorText(res))
    toast.success(`Đã xoá ${product.name}`)
    if (data?.items.length === 1 && page > 1) setPage(page - 1)
    else setReload((n) => n + 1)
  }

  return (
    <AdminPage title="Sản phẩm" actions={<Button asChild><Link href="/admin/products/new"><Plus className="h-4 w-4" />Thêm sản phẩm</Link></Button>}>
      <Input
        className="max-w-sm" placeholder="Tìm theo tên" aria-label="Tìm sản phẩm" value={query}
        onChange={(e) => { setQuery(e.target.value); setPage(1) }}
      />
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sản phẩm</TableHead><TableHead>Giá</TableHead><TableHead>Tồn kho</TableHead><TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(!data || data.items.length === 0) && (
              <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">{data ? "Không có sản phẩm nào" : "Đang tải..."}</TableCell></TableRow>
            )}
            {data?.items.map((p) => (
              <TableRow key={p.productId}>
                <TableCell className="min-w-56 whitespace-normal">
                  <Link href={`/admin/products/${p.productId}`} className="flex items-center gap-3 font-medium hover:underline">
                    <img src={p.imageUrl} alt="" className="h-10 w-10 shrink-0 rounded object-cover" loading="lazy" />
                    {p.name}
                  </Link>
                </TableCell>
                <TableCell>{formatVND(p.minPrice)}{p.maxPrice !== p.minPrice && ` - ${formatVND(p.maxPrice)}`}</TableCell>
                <TableCell className={p.stock > 0 ? "" : "text-destructive"}>{p.stock > 0 ? p.stock : "Hết hàng"}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={data.templateIds[p.productId] ? `/admin/templates/${data.templateIds[p.productId]}/edit` : `/admin/templates/new?productId=${p.productId}`}>
                        <Palette className="h-4 w-4" />{data.templateIds[p.productId] ? "Sửa mẫu in" : "Thêm mẫu in"}
                      </Link>
                    </Button>
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/admin/products/${p.productId}/edit`} aria-label={`Sửa ${p.name}`}><Pencil className="h-4 w-4" /></Link>
                    </Button>
                    <Button variant="ghost" size="icon" aria-label={`Xoá ${p.name}`} onClick={() => setDeleting(p)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {data && <Pager page={page} totalPages={data.totalPages} total={data.total} unit="sản phẩm" onChange={setPage} />}

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Sản phẩm sẽ biến mất khỏi cửa hàng và giỏ hàng của khách. Đơn đã đặt vẫn giữ nguyên.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Giữ lại</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && remove(deleting)}>Xoá</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminPage>
  )
}
