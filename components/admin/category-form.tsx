"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { AdminPage } from "@/components/admin/admin-page"
import { CategorySelect, flattenCategories } from "@/components/admin/category-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { errorText } from "@/lib/api"
import { createOrUpdate, getAll } from "@/services/cartegoryServices"
import type { Category } from "@/types/category"

/** Thêm danh mục mới, hoặc sửa danh mục có sẵn nếu truyền `id`. */
export function CategoryForm({ id }: { id?: string }) {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [name, setName] = useState("")
  const [parentId, setParentId] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    getAll().then((res) => {
      if (!active) return
      const tree = res.data ?? []
      setCategories(tree)
      if (!res.success) return setError(errorText(res))
      if (!id) return
      const current = flattenCategories(tree).find(({ category }) => category.id === id)?.category
      if (!current) return setError("Không tìm thấy danh mục")
      setName(current.name)
      setParentId(current.parentCategoryId ?? "")
    })
    return () => { active = false }
  }, [id])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError("")
    const res = await createOrUpdate({ id: id ?? null, name: name.trim(), parentCategoryId: parentId || null })
    setSaving(false)
    if (!res.success) return setError(errorText(res))
    toast.success("Đã lưu danh mục")
    router.push("/admin/categories")
  }

  return (
    <AdminPage title={id ? "Sửa danh mục" : "Thêm danh mục"} parents={[{ label: "Danh mục", href: "/admin/categories" }]}>
      <form onSubmit={submit} className="max-w-lg space-y-5 rounded-lg border p-4 sm:p-6">
        <div className="grid gap-2">
          <Label htmlFor="name">Tên danh mục</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="parent">Nằm trong</Label>
          <CategorySelect id="parent" categories={categories ?? []} value={parentId} onChange={setParentId} emptyLabel="Không, đây là danh mục gốc" skipId={id} />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-3">
          <Button type="submit" disabled={saving || !categories || !name.trim()}>{saving ? "Đang lưu..." : "Lưu"}</Button>
          <Button type="button" variant="outline" asChild><Link href="/admin/categories">Huỷ</Link></Button>
        </div>
      </form>
    </AdminPage>
  )
}
