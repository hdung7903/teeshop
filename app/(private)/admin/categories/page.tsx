"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { AdminPage } from "@/components/admin/admin-page"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { errorText } from "@/lib/api"
import { deleteById, getAll } from "@/services/cartegoryServices"
import type { Category } from "@/types/category"

const flatten = (nodes: Category[], depth = 0): { category: Category; depth: number }[] =>
  nodes.flatMap((category) => [{ category, depth }, ...flatten(category.subCategories ?? [], depth + 1)])

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)

  const load = useCallback(async () => {
    const res = await getAll()
    if (!res.success) toast.error(errorText(res))
    setCategories(res.data ?? [])
  }, [])
  useEffect(() => { load() }, [load])

  const remove = async (category: Category) => {
    const res = await deleteById(category.id)
    if (!res.success) return toast.error(errorText(res))
    toast.success(`Đã xoá danh mục ${category.name}`)
    load()
  }

  return (
    <AdminPage title="Danh mục" actions={<Button asChild><Link href="/admin/categories/new"><Plus className="h-4 w-4" />Thêm danh mục</Link></Button>}>
      <ul className="divide-y rounded-lg border">
        {categories === null && <li className="p-4 text-muted-foreground">Đang tải...</li>}
        {categories?.length === 0 && <li className="p-4 text-muted-foreground">Chưa có danh mục nào.</li>}
        {flatten(categories ?? []).map(({ category, depth }) => (
          <li key={category.id} className="flex items-center justify-between gap-2 py-2 pr-2" style={{ paddingLeft: 16 + depth * 24 }}>
            <Link href={`/admin/categories/${category.id}`} className={`hover:underline ${depth ? "" : "font-medium"}`}>{category.name}</Link>
            <div className="flex shrink-0 gap-1">
              <Button variant="ghost" size="icon" asChild>
                <Link href={`/admin/categories/${category.id}/edit`} aria-label={`Sửa ${category.name}`}><Pencil className="h-4 w-4" /></Link>
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Xoá ${category.name}`} onClick={() => setDeleting(category)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
          </li>
        ))}
      </ul>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá danh mục {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Chỉ xoá được khi danh mục không còn sản phẩm và danh mục con.</AlertDialogDescription>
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
