import { AuthGuard } from '@/components/auth/auth-guard'
import { SidebarProvider } from '@/components/ui/sidebar'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGuard admin>
      <SidebarProvider>
        {children}
      </SidebarProvider>
    </AuthGuard>
  )
}
