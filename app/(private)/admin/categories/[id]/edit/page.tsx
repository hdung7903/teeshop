import { CategoryForm } from "@/components/admin/category-form"

export default async function EditCategoryPage({ params }: PageProps<"/admin/categories/[id]/edit">) {
  return <CategoryForm id={(await params).id} />
}
