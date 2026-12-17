import { Fragment, type ReactNode } from "react"
import Link from "next/link"
import { AdminSidebar } from "@/components/admin/admin-sidebar"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"

type Props = {
  title: string
  description?: ReactNode
  parents?: { label: string; href: string }[]
  actions?: ReactNode
  children: ReactNode
}

/** Khung chung của trang quản trị: menu bên trái, breadcrumb, tiêu đề. */
export function AdminPage({ title, description, parents = [], actions, children }: Props) {
  return (
    <>
      <AdminSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              {[{ label: "Quản trị", href: "/admin/dashboard" }, ...parents].map((p) => (
                <Fragment key={p.href}>
                  <BreadcrumbItem className="hidden md:block">
                    <BreadcrumbLink asChild><Link href={p.href}>{p.label}</Link></BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden md:block" />
                </Fragment>
              ))}
              <BreadcrumbItem><BreadcrumbPage>{title}</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 pt-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-semibold">{title}</h1>
              {description && <p className="text-sm text-muted-foreground">{description}</p>}
            </div>
            {actions && <div className="flex gap-2">{actions}</div>}
          </div>
          {children}
        </div>
      </SidebarInset>
    </>
  )
}

export function Pager({ page, totalPages, total, unit, onChange }: {
  page: number; totalPages: number; total: number; unit: string; onChange: (page: number) => void
}) {
  return (
    <div className="flex items-center justify-between text-sm text-muted-foreground">
      <span>Tổng {total} {unit}</span>
      {totalPages > 1 && (
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Trước</Button>
          <span>Trang {page}/{totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Sau</Button>
        </div>
      )}
    </div>
  )
}
